"""
Life Link - Phase 4 Comprehensive Test Suite: Requisitions, FIFO Allocation, Dispatch & Cold-Chain
Tests:
1. Hospital Requisition Lifecycle (creation, triage, approval, rejection, cancellation)
2. Strict Server-Side Hospital Data Isolation (Cross-hospital 403 blocks)
3. Deterministic FIFO Allocation Locking & Expiry Ordering (earlier expiry allocated first)
4. Insufficient Stock Rollback (atomic rollback, 409 Conflict)
5. Dispatch Workflow (Reserved -> Issued, inventory cache reserved count decrement)
6. Cold-Chain Hospital Return Evaluation (Restocked vs Discarded on breach)
7. Mandatory Multithreaded Concurrency & Deadlock-Free Allocation Test (1 unit, 2 requests)
8. RBAC and Cross-Hospital Security
9. Legacy Requisition Compatibility
"""

import unittest
import threading
import json
from datetime import date, timedelta

from backend.app import create_app
from backend.core.database import get_db, execute_query
from backend.core.errors import InsufficientStockError


class TestPhase4RequisitionsAndFIFO(unittest.TestCase):

    def setUp(self):
        """Set up test client and clean Phase 4 test data."""
        self.app = create_app("development")
        self.app.config["TESTING"] = True
        self.app.config["CSRF_ENABLED"] = False
        self.client = self.app.test_client()

        with self.app.app_context():
            # Clean test return records, allocations, requests, blood units, donations, audit logs
            execute_query("DELETE FROM return_records WHERE request_id IN (SELECT request_id FROM blood_requests WHERE urgency_level IN ('Critical', 'High', 'Medium', 'Low'))", fetch="none")
            execute_query("DELETE FROM blood_request_allocations WHERE request_id IN (SELECT request_id FROM blood_requests WHERE urgency_level IN ('Critical', 'High', 'Medium', 'Low'))", fetch="none")
            execute_query("DELETE FROM blood_requests WHERE request_id > 0", fetch="none")
            execute_query("DELETE FROM blood_units WHERE unit_number LIKE %s", ("LL-TEST-P4-%",), fetch="none")
            execute_query("DELETE FROM audit_logs WHERE entity_type IN ('blood_requests', 'blood_request_allocations', 'return_records')", fetch="none")
            
            # Recalculate cache to baseline
            from backend.modules.inventory.repositories import InventoryCacheRepository
            InventoryCacheRepository().reconcile_cache()
            get_db().commit()

    def _seed_available_unit(self, bank_id=1, blood_group="O+", component_type="Packed Red Blood Cells",
                             days_to_expiry=30, custom_suffix=""):
        """Helper to seed an Available physical blood unit directly into database."""
        with self.app.app_context():
            # Ensure donor & donation exist
            execute_query(
                "INSERT INTO donors (donor_id, name, age, gender, blood_group, phone, is_active) VALUES (900, 'Phase 4 Seed Donor', 30, 'Male', %s, '555-4400', TRUE) ON DUPLICATE KEY UPDATE name=name",
                (blood_group,),
                fetch="none"
            )
            execute_query(
                "INSERT INTO donations (donation_id, donor_id, blood_group, bank_id, donation_date, collection_type) VALUES (900, 900, %s, %s, CURDATE(), 'Whole Blood') ON DUPLICATE KEY UPDATE donation_date=CURDATE()",
                (blood_group, bank_id),
                fetch="none"
            )
            expiry = (date.today() + timedelta(days=days_to_expiry)).isoformat()
            unit_num = f"LL-TEST-P4-{blood_group.replace('+', 'P').replace('-', 'M')}-{days_to_expiry}D-{custom_suffix}"
            cur = execute_query(
                """INSERT INTO blood_units (unit_number, donation_id, bank_id, blood_group, 
                                           component_type, volume_ml, collection_date, expiry_date, status, is_active)
                   VALUES (%s, 900, %s, %s, %s, 300, CURDATE(), %s, 'Available', TRUE)""",
                (unit_num, bank_id, blood_group, component_type, expiry),
                fetch="cursor"
            )
            unit_id = cur.lastrowid
            cur.close()

            # Update cache
            from backend.modules.inventory.repositories import InventoryCacheRepository
            InventoryCacheRepository().reconcile_cache(bank_id=bank_id)
            get_db().commit()
            return unit_id, unit_num

    # -------------------------------------------------------------------------
    # 1. Hospital Requisition Lifecycle & Isolation
    # -------------------------------------------------------------------------

    def test_create_and_triage_request_lifecycle(self):
        # 1. Hospital 1 creates request
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res_create = self.client.post("/api/v1/requests/", json={
            "blood_group": "A+",
            "component_type": "Packed Red Blood Cells",
            "quantity_units": 2,
            "urgency_level": "High"
        })
        self.assertEqual(res_create.status_code, 201)
        req_id = res_create.get_json()["request"]["request_id"]
        self.assertEqual(res_create.get_json()["request"]["status"], "Pending")
        self.assertEqual(res_create.get_json()["request"]["hospital_id"], 1)

        # 2. Staff approves request (Pending -> Approved)
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        res_triage = self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "approve"})
        self.assertEqual(res_triage.status_code, 200)
        self.assertEqual(res_triage.get_json()["request"]["status"], "Approved")

    def test_hospital_data_isolation_blocks_cross_hospital_access(self):
        # Create request for Hospital 1
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res_create = self.client.post("/api/v1/requests/", json={
            "blood_group": "B+", "component_type": "Whole Blood", "quantity_units": 1
        })
        req1_id = res_create.get_json()["request"]["request_id"]

        # Create Temp Hospital 2 User
        with self.app.app_context():
            from backend.core.security import hash_password
            execute_query(
                "INSERT INTO hospitals (hospital_id, hospital_name, location, contact_phone) VALUES (2, 'Mercy Hospital', 'East Wing', '555-2222') ON DUPLICATE KEY UPDATE hospital_name=hospital_name",
                fetch="none"
            )
            execute_query(
                "INSERT INTO users (id, name, email, password, role, hospital_id, is_active) VALUES (888, 'Mercy Rep', 'mercy@test.com', %s, 'Hospital', 2, TRUE) ON DUPLICATE KEY UPDATE hospital_id=2",
                (hash_password("mercy123"),),
                fetch="none"
            )
            get_db().commit()

        # Login as Hospital 2
        self.client.post("/api/v1/auth/login", json={"email": "mercy@test.com", "password": "mercy123"})

        # Hospital 2 attempts to fetch Hospital 1's request -> 403 Forbidden
        res_forbidden = self.client.get(f"/api/v1/requests/{req1_id}")
        self.assertEqual(res_forbidden.status_code, 403)

        # Hospital 2 list requests -> only sees Hospital 2 requests (empty list)
        res_list = self.client.get("/api/v1/requests/")
        self.assertEqual(res_list.status_code, 200)
        self.assertEqual(len(res_list.get_json()["items"]), 0)

    def test_cancel_pending_and_approved_requests(self):
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res = self.client.post("/api/v1/requests/", json={
            "blood_group": "O-", "component_type": "Platelets", "quantity_units": 1
        })
        req_id = res.get_json()["request"]["request_id"]

        # Cancel request
        res_cancel = self.client.post(f"/api/v1/requests/{req_id}/cancel")
        self.assertEqual(res_cancel.status_code, 200)
        self.assertEqual(res_cancel.get_json()["request"]["status"], "Cancelled")

    # -------------------------------------------------------------------------
    # 2. Deterministic FIFO Allocation & Expiry Ordering
    # -------------------------------------------------------------------------

    def test_deterministic_fifo_expiry_ordering(self):
        # 1. Seed two units: Unit Far (expires in 30 days), Unit Near (expires in 10 days)
        u_far_id, u_far_num = self._seed_available_unit(blood_group="B+", days_to_expiry=30, custom_suffix="FAR")
        u_near_id, u_near_num = self._seed_available_unit(blood_group="B+", days_to_expiry=10, custom_suffix="NEAR")

        # 2. Create and Approve request for 1 unit of B+ PRBC
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res_req = self.client.post("/api/v1/requests/", json={
            "blood_group": "B+", "component_type": "Packed Red Blood Cells", "quantity_units": 1
        })
        req_id = res_req.get_json()["request"]["request_id"]

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "approve"})

        # 3. Trigger FIFO allocation
        res_alloc = self.client.post(f"/api/v1/allocations/requests/{req_id}/allocate")
        self.assertEqual(res_alloc.status_code, 200)
        allocations = res_alloc.get_json()["result"]["allocations"]
        self.assertEqual(len(allocations), 1)

        # FIFO verification: Unit Near (10D) MUST be allocated before Unit Far (30D)
        allocated_unit_id = allocations[0]["unit_id"]
        self.assertEqual(allocated_unit_id, u_near_id)

        # Verify physical unit status is Reserved
        res_unit = self.client.get(f"/api/v1/units/{u_near_id}")
        self.assertEqual(res_unit.get_json()["unit"]["status"], "Reserved")

    def test_allocation_insufficient_stock_rollback(self):
        # Seed only 1 unit of AB- PRBC
        u_id, _ = self._seed_available_unit(blood_group="AB-", days_to_expiry=20)

        # Create and approve request for 3 units
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res_req = self.client.post("/api/v1/requests/", json={
            "blood_group": "AB-", "component_type": "Packed Red Blood Cells", "quantity_units": 3
        })
        req_id = res_req.get_json()["request"]["request_id"]

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "approve"})

        # Attempt allocation -> 409 Insufficient Stock
        res_alloc = self.client.post(f"/api/v1/allocations/requests/{req_id}/allocate")
        self.assertEqual(res_alloc.status_code, 409)
        self.assertEqual(res_alloc.get_json()["code"], "INSUFFICIENT_STOCK")

        # Verify zero allocation rows and unit remains Available
        with self.app.app_context():
            alloc_count = execute_query("SELECT COUNT(*) FROM blood_request_allocations WHERE request_id = %s", (req_id,), fetch="scalar")
            self.assertEqual(alloc_count, 0)
            u_row = execute_query("SELECT status FROM blood_units WHERE unit_id = %s", (u_id,), fetch="one")
            self.assertEqual(u_row["status"], "Available")

    # -------------------------------------------------------------------------
    # 3. Dispatch & Cold-Chain Return Evaluation
    # -------------------------------------------------------------------------

    def test_dispatch_and_cold_chain_return_restocked(self):
        # 1. Seed unit & allocate
        u_id, _ = self._seed_available_unit(blood_group="O-", days_to_expiry=25)
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res_req = self.client.post("/api/v1/requests/", json={"blood_group": "O-", "component_type": "Packed Red Blood Cells", "quantity_units": 1})
        req_id = res_req.get_json()["request"]["request_id"]

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "approve"})
        self.client.post(f"/api/v1/allocations/requests/{req_id}/allocate")

        # 2. Dispatch request
        res_disp = self.client.post(f"/api/v1/allocations/requests/{req_id}/dispatch", json={
            "courier_name": "MediExpress", "tracking_number": "TRK-9900"
        })
        self.assertEqual(res_disp.status_code, 200)
        self.assertEqual(res_disp.get_json()["result"]["status"], "Dispatched")

        # Unit status is now Issued
        res_unit = self.client.get(f"/api/v1/units/{u_id}")
        self.assertEqual(res_unit.get_json()["unit"]["status"], "Issued")

        # 3. Cold-chain return within 20 mins, temp 4.0C, seal intact -> Restocked
        res_ret = self.client.post("/api/v1/allocations/returns/evaluate", json={
            "unit_id": u_id,
            "request_id": req_id,
            "minutes_since_issue": 20,
            "seal_intact": True,
            "packaging_unopened": True,
            "temperature_celsius": 4.0,
            "evaluation_notes": "Prompt hospital return; cold-chain verified."
        })
        self.assertEqual(res_ret.status_code, 200)
        self.assertEqual(res_ret.get_json()["result"]["decision"], "Restocked")
        self.assertEqual(res_ret.get_json()["result"]["unit_status"], "Available")

    def test_cold_chain_return_breach_discarded(self):
        # 1. Seed unit, allocate, dispatch
        u_id, _ = self._seed_available_unit(blood_group="A-", days_to_expiry=25)
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res_req = self.client.post("/api/v1/requests/", json={"blood_group": "A-", "component_type": "Packed Red Blood Cells", "quantity_units": 1})
        req_id = res_req.get_json()["request"]["request_id"]

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "approve"})
        self.client.post(f"/api/v1/allocations/requests/{req_id}/allocate")
        self.client.post(f"/api/v1/allocations/requests/{req_id}/dispatch", json={"courier_name": "Standard"})

        # 2. Return with temperature breach (9.5C > 6.0C) -> Discarded
        res_ret = self.client.post("/api/v1/allocations/returns/evaluate", json={
            "unit_id": u_id,
            "request_id": req_id,
            "minutes_since_issue": 45,
            "seal_intact": True,
            "packaging_unopened": True,
            "temperature_celsius": 9.5,
            "evaluation_notes": "Exceeded safe transport temp."
        })
        self.assertEqual(res_ret.status_code, 200)
        self.assertEqual(res_ret.get_json()["result"]["decision"], "Discarded")
        self.assertEqual(res_ret.get_json()["result"]["unit_status"], "Discarded")

        # Verify unit marked Discarded with Cold Chain Breach
        res_unit = self.client.get(f"/api/v1/units/{u_id}")
        self.assertEqual(res_unit.get_json()["unit"]["status"], "Discarded")
        self.assertIn("Cold Chain Breach", res_unit.get_json()["unit"]["quarantine_reason"])

    # -------------------------------------------------------------------------
    # 4. Mandatory Multithreaded Concurrency & Deadlock-Free Test
    # -------------------------------------------------------------------------

    def test_concurrent_fifo_allocation_exactly_one_succeeds(self):
        """
        Seed exactly 1 Available unit of O- PRBC.
        Create Request A (1 unit) and Request B (1 unit), approve both.
        Execute concurrent allocations in 2 separate threads/transactions.
        Assert:
        - Exactly 1 thread succeeds (200).
        - Exactly 1 thread receives 409 InsufficientStockError.
        - Physical unit is Reserved exactly once.
        - Exactly 1 allocation record exists.
        - No deadlocks.
        """
        # 1. Seed exactly 1 Available O- PRBC unit
        u_id, u_num = self._seed_available_unit(blood_group="O-", days_to_expiry=20, custom_suffix="RACE")

        # 2. Create & approve Request A & Request B
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        r_a = self.client.post("/api/v1/requests/", json={"blood_group": "O-", "component_type": "Packed Red Blood Cells", "quantity_units": 1})
        req_a_id = r_a.get_json()["request"]["request_id"]

        r_b = self.client.post("/api/v1/requests/", json={"blood_group": "O-", "component_type": "Packed Red Blood Cells", "quantity_units": 1})
        req_b_id = r_b.get_json()["request"]["request_id"]

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        self.client.post(f"/api/v1/requests/{req_a_id}/triage", json={"action": "approve"})
        self.client.post(f"/api/v1/requests/{req_b_id}/triage", json={"action": "approve"})

        results = []
        errors = []

        def worker(req_id):
            app = create_app("development")
            with app.app_context():
                from backend.modules.requisitions.services import AllocationService
                alloc_svc = AllocationService()
                try:
                    res = alloc_svc.allocate_request(request_id=req_id, bank_id=1, user_id=1)
                    results.append({"status": "SUCCESS", "request_id": req_id, "res": res})
                except InsufficientStockError as e:
                    errors.append({"status": "INSUFFICIENT_STOCK", "request_id": req_id, "error": str(e)})
                except Exception as e:
                    errors.append({"status": "UNEXPECTED_ERROR", "request_id": req_id, "error": str(e)})

        # Launch concurrent threads
        t1 = threading.Thread(target=worker, args=(req_a_id,))
        t2 = threading.Thread(target=worker, args=(req_b_id,))

        t1.start()
        t2.start()
        t1.join()
        t2.join()

        # Exactly 1 success, exactly 1 InsufficientStockError
        self.assertEqual(len(results), 1, f"Expected exactly 1 success, got: {results}")
        self.assertEqual(len(errors), 1, f"Expected exactly 1 failure, got: {errors}")
        self.assertEqual(errors[0]["status"], "INSUFFICIENT_STOCK")

        # Verify physical unit and cache in DB
        with self.app.app_context():
            u_row = execute_query("SELECT status FROM blood_units WHERE unit_id = %s", (u_id,), fetch="one")
            self.assertEqual(u_row["status"], "Reserved")

            alloc_count = execute_query("SELECT COUNT(*) FROM blood_request_allocations WHERE unit_id = %s", (u_id,), fetch="scalar")
            self.assertEqual(alloc_count, 1)

            cache_row = execute_query(
                "SELECT available_units, reserved_units FROM inventory_cache WHERE bank_id = 1 AND blood_group = 'O-' AND component_type = 'Packed Red Blood Cells'",
                fetch="one"
            )
            self.assertEqual(cache_row["available_units"], 0)
            self.assertEqual(cache_row["reserved_units"], 1)

    # -------------------------------------------------------------------------
    # 5. Deadlock Prevention & Concurrency Hardening
    # -------------------------------------------------------------------------

    def test_deadlock_prevention_multiple_concurrent_allocations(self):
        """
        Seed 4 Available units of A+ PRBC.
        Create 4 concurrent requests (1 unit each) and allocate concurrently.
        Verify all 4 succeed cleanly without deadlock.
        """
        for i in range(4):
            self._seed_available_unit(blood_group="A+", days_to_expiry=15 + i, custom_suffix=f"DL-{i}")

        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        req_ids = []
        for i in range(4):
            res = self.client.post("/api/v1/requests/", json={
                "blood_group": "A+", "component_type": "Packed Red Blood Cells", "quantity_units": 1
            })
            req_ids.append(res.get_json()["request"]["request_id"])

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        for rid in req_ids:
            self.client.post(f"/api/v1/requests/{rid}/triage", json={"action": "approve"})

        threads = []
        successes = []
        failures = []

        def alloc_worker(rid):
            app = create_app("development")
            with app.app_context():
                from backend.modules.requisitions.services import AllocationService
                alloc_svc = AllocationService()
                try:
                    res = alloc_svc.allocate_request(request_id=rid, bank_id=1, user_id=1)
                    successes.append(rid)
                except Exception as e:
                    failures.append({"request_id": rid, "error": str(e)})

        for rid in req_ids:
            t = threading.Thread(target=alloc_worker, args=(rid,))
            threads.append(t)
            t.start()

        for t in threads:
            t.join()

        self.assertEqual(len(successes), 4, f"Expected 4 allocations, got failures: {failures}")
        self.assertEqual(len(failures), 0)

    # -------------------------------------------------------------------------
    # 6. RBAC & Validation Errors
    # -------------------------------------------------------------------------

    def test_rbac_hospital_cannot_allocate_dispatch_or_evaluate_returns(self):
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})

        # Hospital blocked from allocate -> 403
        res_alloc = self.client.post("/api/v1/allocations/requests/1/allocate")
        self.assertEqual(res_alloc.status_code, 403)

        # Hospital blocked from dispatch -> 403
        res_disp = self.client.post("/api/v1/allocations/requests/1/dispatch")
        self.assertEqual(res_disp.status_code, 403)

        # Hospital blocked from evaluate return -> 403
        res_ret = self.client.post("/api/v1/allocations/returns/evaluate", json={"unit_id": 1, "request_id": 1})
        self.assertEqual(res_ret.status_code, 403)

    def test_rejection_requires_valid_reason(self):
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})
        res = self.client.post("/api/v1/requests/", json={"blood_group": "O+", "component_type": "Whole Blood", "quantity_units": 1})
        req_id = res.get_json()["request"]["request_id"]

        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})

        # Reject without reason -> 400
        res_no_reason = self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "reject"})
        self.assertEqual(res_no_reason.status_code, 400)
        self.assertIn("reason is required", res_no_reason.get_json()["error"].lower())

        # Reject with reason -> 200
        res_ok = self.client.post(f"/api/v1/requests/{req_id}/triage", json={"action": "reject", "rejection_reason": "Insufficient stock in district"})
        self.assertEqual(res_ok.status_code, 200)
        self.assertEqual(res_ok.get_json()["request"]["status"], "Rejected")
        self.assertEqual(res_ok.get_json()["request"]["rejection_reason"], "Insufficient stock in district")

    def test_cannot_evaluate_return_on_non_issued_unit(self):
        u_id, _ = self._seed_available_unit(blood_group="AB+", days_to_expiry=15)
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})

        # Unit is Available (not Issued) -> 400
        res = self.client.post("/api/v1/allocations/returns/evaluate", json={
            "unit_id": u_id,
            "request_id": 999,
            "minutes_since_issue": 10,
            "seal_intact": True,
            "packaging_unopened": True,
            "temperature_celsius": 4.0
        })
        self.assertEqual(res.status_code, 400)
        self.assertIn("must be 'issued'", res.get_json()["error"].lower())

    # -------------------------------------------------------------------------
    # 7. Legacy Adapter Compatibility
    # -------------------------------------------------------------------------

    def test_legacy_blood_requests_flow(self):
        self.client.post("/login", json={"email": "hospital@lifelink.com", "password": "hospital123", "role": "Hospital"})

        # Legacy POST /blood_requests
        res_post = self.client.post("/blood_requests", json={
            "blood_group": "AB+", "component_type": "Whole Blood", "quantity_units": 1
        })
        self.assertEqual(res_post.status_code, 201)
        self.assertIn("id", res_post.get_json())

        # Legacy GET /blood_requests
        res_get = self.client.get("/blood_requests")
        self.assertEqual(res_get.status_code, 200)
        self.assertIsInstance(res_get.get_json(), list)


if __name__ == "__main__":
    unittest.main()
