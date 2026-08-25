"""
Life Link - Phase 5 Comprehensive Test Suite: Operations, Governance, Audit Trail, Scoped Notifications & Reporting
Tests:
1. Immutable Append-Only Audit Trail (creation, querying, before/after state, RBAC restrictions)
2. Atomic Rollback of Audit Logs on Transaction Failure (no orphaned logs)
3. Scoped Notification Delivery (System, Role, Hospital, User scopes)
4. Per-User Read State Isolation (User A reading does NOT affect User B)
5. Idempotent Read Updates & Unauthorized Notification Access 403 Blocks
6. Bulk Read-All Notifications
7. Real-Time Operational KPI & Analytical Reporting (Inventory, Donors, Requisitions, Dashboard)
8. Role-Based Scoping on Reports & Hospital Isolation
"""

import unittest
import json
from datetime import date, timedelta

from backend.app import create_app
from backend.core.database import get_db, execute_query
from backend.core.security import hash_password


class TestPhase5OperationsAndGovernance(unittest.TestCase):

    def setUp(self):
        """Set up test application, clients, and clean test fixtures."""
        self.app = create_app("development")
        self.app.config["TESTING"] = True
        self.app.config["CSRF_ENABLED"] = False
        self.client = self.app.test_client()

        with self.app.app_context():
            # Clean notifications, reads, test users, and test audit logs
            execute_query("DELETE FROM notification_reads WHERE read_id > 0", fetch="none")
            execute_query("DELETE FROM notifications WHERE notification_id > 0", fetch="none")
            execute_query("DELETE FROM audit_logs WHERE entity_type = 'test_phase5'", fetch="none")

            # Ensure test Hospital 2 and Users exist for cross-scoping tests
            execute_query(
                "INSERT INTO hospitals (hospital_id, hospital_name, location, contact_phone) VALUES (2, 'North Care Hospital', 'North Wing', '555-8888') ON DUPLICATE KEY UPDATE hospital_name=hospital_name",
                fetch="none"
            )
            execute_query(
                "INSERT INTO users (id, name, email, password, role, hospital_id, is_active) VALUES (951, 'Hosp1 User', 'hosp1@test.com', %s, 'Hospital', 1, TRUE) ON DUPLICATE KEY UPDATE role='Hospital', hospital_id=1",
                (hash_password("pass123"),),
                fetch="none"
            )
            execute_query(
                "INSERT INTO users (id, name, email, password, role, hospital_id, is_active) VALUES (952, 'Hosp2 User', 'hosp2@test.com', %s, 'Hospital', 2, TRUE) ON DUPLICATE KEY UPDATE role='Hospital', hospital_id=2",
                (hash_password("pass123"),),
                fetch="none"
            )
            get_db().commit()

    # -------------------------------------------------------------------------
    # 1. Immutable Append-Only Audit Trail
    # -------------------------------------------------------------------------

    def test_audit_log_querying_and_rbac(self):
        # 1. Generate an audit log via staff login
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})

        # Staff can query audit trail -> 200
        res_staff = self.client.get("/api/v1/audit/")
        self.assertEqual(res_staff.status_code, 200)
        items = res_staff.get_json()["items"]
        self.assertIsInstance(items, list)
        self.assertGreater(len(items), 0)

        # Verify audit log fields
        log = items[0]
        self.assertIn("log_id", log)
        self.assertIn("action", log)
        self.assertIn("entity_type", log)
        self.assertIn("created_at", log)

        # Single log retrieval
        log_id = log["log_id"]
        res_single = self.client.get(f"/api/v1/audit/{log_id}")
        self.assertEqual(res_single.status_code, 200)
        self.assertEqual(res_single.get_json()["audit_log"]["log_id"], log_id)

        # 2. Hospital role is blocked from audit trail -> 403 Forbidden
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_hosp = self.client.get("/api/v1/audit/")
        self.assertEqual(res_hosp.status_code, 403)

    def test_transaction_rollback_does_not_leave_orphaned_audit_log(self):
        """
        When a transactional service operation fails and rolls back (e.g. 409 Insufficient Stock),
        its audit log must NOT persist in the database.
        """
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_req = self.client.post("/api/v1/requests/", json={
            "blood_group": "AB-", "component_type": "Fresh Frozen Plasma", "quantity_units": 999
        })
        req_id = res_req.get_json()["request"]["request_id"]

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "approve"})

        # Attempt allocation with insufficient stock -> 409
        res_alloc = self.client.post(f"/api/v1/allocations/requests/{req_id}/allocate")
        self.assertEqual(res_alloc.status_code, 409)

        # Verify no REQUISITION_ALLOCATED audit log exists for this request
        with self.app.app_context():
            audit_entry = execute_query(
                "SELECT * FROM audit_logs WHERE action = 'REQUISITION_ALLOCATED' AND entity_id = %s",
                (str(req_id),),
                fetch="one"
            )
            self.assertIsNone(audit_entry)

    # -------------------------------------------------------------------------
    # 2. Scoped Notifications & Per-User Read States
    # -------------------------------------------------------------------------

    def test_scoped_notification_routing(self):
        # Admin creates 4 notifications with different scopes
        self.client.post("/api/v1/auth/login", json={"email": "admin@lifelink.com", "password": "admin123"})

        # Scope 1: System
        self.client.post("/api/v1/notifications/", json={"scope": "System", "title": "System Notice", "message": "System-wide maintenance tonight."})
        # Scope 2: Role (Staff only)
        self.client.post("/api/v1/notifications/", json={"scope": "Role", "target_role": "Staff", "title": "Staff Notice", "message": "Shift schedule posted."})
        # Scope 3: Hospital (Hospital 1 only)
        self.client.post("/api/v1/notifications/", json={"scope": "Hospital", "hospital_id": 1, "title": "Hosp 1 Notice", "message": "Emergency intake open."})
        # Scope 4: User (User 952 only)
        self.client.post("/api/v1/notifications/", json={"scope": "User", "target_user_id": 952, "title": "User 952 Notice", "message": "Direct message to 952."})

        # 1. Check Hospital 1 User (id 951): Sees System + Hospital 1 notices (2 notices). Does NOT see Staff or User 952 notice.
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_h1 = self.client.get("/api/v1/notifications/")
        titles_h1 = [n["title"] for n in res_h1.get_json()["items"]]
        self.assertIn("System Notice", titles_h1)
        self.assertIn("Hosp 1 Notice", titles_h1)
        self.assertNotIn("Staff Notice", titles_h1)
        self.assertNotIn("User 952 Notice", titles_h1)

        # 2. Check Hospital 2 User (id 952): Sees System + User 952 notices. Does NOT see Hosp 1 or Staff notices.
        self.client.post("/api/v1/auth/login", json={"email": "hosp2@test.com", "password": "pass123"})
        res_h2 = self.client.get("/api/v1/notifications/")
        titles_h2 = [n["title"] for n in res_h2.get_json()["items"]]
        self.assertIn("System Notice", titles_h2)
        self.assertIn("User 952 Notice", titles_h2)
        self.assertNotIn("Hosp 1 Notice", titles_h2)
        self.assertNotIn("Staff Notice", titles_h2)

        # 3. Check Staff User: Sees System + Staff notices. Does NOT see Hosp 1 or User 952 notices.
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        res_staff = self.client.get("/api/v1/notifications/")
        titles_staff = [n["title"] for n in res_staff.get_json()["items"]]
        self.assertIn("System Notice", titles_staff)
        self.assertIn("Staff Notice", titles_staff)
        self.assertNotIn("Hosp 1 Notice", titles_staff)
        self.assertNotIn("User 952 Notice", titles_staff)

    def test_per_user_read_state_isolation_and_idempotency(self):
        """
        Verify that User A reading a notification does NOT mark it as read for User B.
        """
        # Create a System notification
        self.client.post("/api/v1/auth/login", json={"email": "admin@lifelink.com", "password": "admin123"})
        res_create = self.client.post("/api/v1/notifications/", json={
            "scope": "System", "title": "Read Test Notice", "message": "Verify read state."
        })
        notif_id = res_create.get_json()["notification"]["notification_id"]

        # Check Hosp 1 User initial unread count
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_unread1 = self.client.get("/api/v1/notifications/unread-count")
        count_h1_initial = res_unread1.get_json()["unread_count"]
        self.assertGreater(count_h1_initial, 0)

        # Hosp 1 User marks notification as read
        res_read = self.client.post(f"/api/v1/notifications/{notif_id}/read")
        self.assertEqual(res_read.status_code, 200)

        # Hosp 1 User unread count decreased by 1
        res_unread1_after = self.client.get("/api/v1/notifications/unread-count")
        self.assertEqual(res_unread1_after.get_json()["unread_count"], count_h1_initial - 1)

        # Verify notification item has is_read = True for Hosp 1 User
        res_list_h1 = self.client.get("/api/v1/notifications/")
        notif_h1 = [n for n in res_list_h1.get_json()["items"] if n["notification_id"] == notif_id][0]
        self.assertTrue(notif_h1["is_read"])

        # Check Hosp 2 User: Notification must STILL be unread (is_read = False)!
        self.client.post("/api/v1/auth/login", json={"email": "hosp2@test.com", "password": "pass123"})
        res_list_h2 = self.client.get("/api/v1/notifications/")
        notif_h2 = [n for n in res_list_h2.get_json()["items"] if n["notification_id"] == notif_id][0]
        self.assertFalse(notif_h2["is_read"])

        # Marking read again for Hosp 1 is idempotent -> 200
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_read_again = self.client.post(f"/api/v1/notifications/{notif_id}/read")
        self.assertEqual(res_read_again.status_code, 200)

    def test_unauthorized_notification_read_blocked(self):
        """User 951 cannot mark User 952's private notification as read."""
        self.client.post("/api/v1/auth/login", json={"email": "admin@lifelink.com", "password": "admin123"})
        res_create = self.client.post("/api/v1/notifications/", json={
            "scope": "User", "target_user_id": 952, "title": "Private Notice", "message": "Secret for 952."
        })
        notif_id = res_create.get_json()["notification"]["notification_id"]

        # Hosp 1 (User 951) attempts to mark as read -> 403 Forbidden
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_read = self.client.post(f"/api/v1/notifications/{notif_id}/read")
        self.assertEqual(res_read.status_code, 403)

    def test_bulk_read_all_notifications(self):
        # Create 2 System notifications
        self.client.post("/api/v1/auth/login", json={"email": "admin@lifelink.com", "password": "admin123"})
        self.client.post("/api/v1/notifications/", json={"scope": "System", "title": "Bulk 1", "message": "Notice 1"})
        self.client.post("/api/v1/notifications/", json={"scope": "System", "title": "Bulk 2", "message": "Notice 2"})

        # Hosp 1 marks all as read
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_read_all = self.client.post("/api/v1/notifications/read-all")
        self.assertEqual(res_read_all.status_code, 200)

        # Unread count is now 0
        res_unread = self.client.get("/api/v1/notifications/unread-count")
        self.assertEqual(res_unread.get_json()["unread_count"], 0)

    # -------------------------------------------------------------------------
    # 3. Operational & KPI Reporting
    # -------------------------------------------------------------------------

    def test_inventory_and_donors_reports(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})

        # Inventory Report
        res_inv = self.client.get("/api/v1/reports/inventory")
        self.assertEqual(res_inv.status_code, 200)
        inv_data = res_inv.get_json()["inventory_report"]
        self.assertIn("total_available", inv_data)
        self.assertIn("total_reserved", inv_data)
        self.assertIn("total_quarantined", inv_data)
        self.assertIn("breakdown", inv_data)
        self.assertIn("expiring_soon_7d", inv_data)

        # Donors Report (Staff/Admin allowed)
        res_donors = self.client.get("/api/v1/reports/donors")
        self.assertEqual(res_donors.status_code, 200)
        donor_data = res_donors.get_json()["donor_report"]
        self.assertIn("donor_counts", donor_data)
        self.assertIn("donations", donor_data)

        # Hospital blocked from donor report -> 403
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_hosp_donor = self.client.get("/api/v1/reports/donors")
        self.assertEqual(res_hosp_donor.status_code, 403)

    def test_requisitions_report_and_dashboard_summary(self):
        # 1. Staff dashboard summary (comprehensive)
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        res_dash = self.client.get("/api/v1/reports/dashboard")
        self.assertEqual(res_dash.status_code, 200)
        dash = res_dash.get_json()["dashboard"]
        self.assertIn("inventory_summary", dash)
        self.assertIn("requisition_summary", dash)
        self.assertIn("donor_summary", dash)

        # 2. Hospital dashboard summary (scoped, no donor demographics)
        self.client.post("/api/v1/auth/login", json={"email": "hosp1@test.com", "password": "pass123"})
        res_hosp_dash = self.client.get("/api/v1/reports/dashboard")
        self.assertEqual(res_hosp_dash.status_code, 200)
        hosp_dash = res_hosp_dash.get_json()["dashboard"]
        self.assertIn("inventory_summary", hosp_dash)
        self.assertIn("requisition_summary", hosp_dash)
        self.assertNotIn("donor_summary", hosp_dash)

    # -------------------------------------------------------------------------
    # 4. Legacy Notifications & Dashboard Adapters
    # -------------------------------------------------------------------------

    def test_legacy_notifications_and_dashboard_adapters(self):
        # 1. Login as Staff
        self.client.post("/login", json={"email": "staff@lifelink.com", "password": "staff123", "role": "Staff"})

        # Legacy GET /dashboard
        res_dash = self.client.get("/dashboard")
        self.assertEqual(res_dash.status_code, 200)
        dash = res_dash.get_json()
        self.assertIn("total_donors", dash)
        self.assertIn("total_donations", dash)
        self.assertIn("stock_by_group", dash)
        self.assertIn("pending_requests", dash)

        # Legacy GET /notifications
        res_notif = self.client.get("/notifications")
        self.assertEqual(res_notif.status_code, 200)
        self.assertIsInstance(res_notif.get_json(), list)


if __name__ == "__main__":
    unittest.main()
