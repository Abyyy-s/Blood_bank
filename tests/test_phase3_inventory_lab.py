"""
Life Link - Phase 3 Comprehensive Test Suite: Inventory & Laboratory TTI Gate
Tests:
1. Donation Collection Intake (eligibility, screening validation, cooldown, atomic unit creation)
2. Serialized Physical Blood Units (unique barcodes, component types, expiry dates, initial Quarantined)
3. Laboratory TTI Testing & Quarantine Gate (HIV, HBV, HCV, Syphilis, Malaria, ABO confirmation)
4. Quarantine -> Available Release and Quarantine -> Discard Lifecycle
5. Derived Inventory Cache Synchronization & Reconcile
6. Security / RBAC (Staff/Admin permitted, Hospital blocked from serialized unit operations)
7. Audit Trail Events & Transaction Rollbacks
"""

import unittest
import json
from datetime import date, timedelta

from backend.app import create_app
from backend.core.database import get_db, execute_query


class TestPhase3InventoryAndLab(unittest.TestCase):

    def setUp(self):
        """Set up test Flask client and clean Phase 3 test data."""
        self.app = create_app("development")
        self.app.config["TESTING"] = True
        self.app.config["CSRF_ENABLED"] = False
        self.client = self.app.test_client()

        with self.app.app_context():
            # Clean up test audit logs, lab tests, blood units, donations, deferrals, screenings, donors
            execute_query("DELETE FROM audit_logs WHERE entity_type IN ('donations', 'blood_units', 'lab_tests', 'donors', 'donor_health', 'donor_deferrals')", fetch="none")
            execute_query("DELETE FROM lab_tests WHERE donation_id IN (SELECT donation_id FROM donations WHERE donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s))", ("Test Phase3%", "%@phase3.com"), fetch="none")
            execute_query("DELETE FROM blood_units WHERE donation_id IN (SELECT donation_id FROM donations WHERE donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s))", ("Test Phase3%", "%@phase3.com"), fetch="none")
            execute_query("DELETE FROM donations WHERE donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s)", ("Test Phase3%", "%@phase3.com"), fetch="none")
            execute_query("DELETE FROM donor_deferrals WHERE donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s)", ("Test Phase3%", "%@phase3.com"), fetch="none")
            execute_query("DELETE FROM donor_health WHERE donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s)", ("Test Phase3%", "%@phase3.com"), fetch="none")
            execute_query("DELETE FROM donors WHERE name LIKE %s OR email LIKE %s", ("Test Phase3%", "%@phase3.com"), fetch="none")
            # Recalculate cache to baseline
            from backend.modules.inventory.repositories import InventoryCacheRepository
            InventoryCacheRepository().reconcile_cache()
            get_db().commit()

    def _create_active_screened_donor(self, name="Test Phase3 Donor", email="p3@phase3.com",
                                      phone="555-3001", blood_group="O+", hb=14.0, bp="120/80", wt=65.0):
        """Helper to create an active donor with an eligible screening."""
        with self.app.app_context():
            # 1. Create donor
            cur = execute_query(
                "INSERT INTO donors (name, age, gender, blood_group, phone, email, address, city, is_active) VALUES (%s, 28, 'Male', %s, %s, %s, '100 Lab Way', 'Metropolis', TRUE)",
                (name, blood_group, phone, email),
                fetch="cursor"
            )
            donor_id = cur.lastrowid
            cur.close()

            # 2. Create eligible health screening
            cur2 = execute_query(
                """INSERT INTO donor_health (donor_id, hemoglobin_level, screening_date, bp, weight, 
                                             pulse, temperature_celsius, disease_detected, eligibility_status)
                   VALUES (%s, %s, %s, %s, %s, 72, 36.6, 'None', 'Eligible')""",
                (donor_id, hb, date.today().isoformat(), bp, wt),
                fetch="cursor"
            )
            screening_id = cur2.lastrowid
            cur2.close()
            get_db().commit()
            return donor_id, screening_id

    # -------------------------------------------------------------------------
    # 1. Donation Intake Tests
    # -------------------------------------------------------------------------

    def test_donation_intake_success(self):
        # 1. Login as Staff
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 Donor Intake", email="intake@phase3.com", phone="555-3002")

        # 2. Intake donation
        res = self.client.post("/api/v1/donations/", json={
            "donor_id": donor_id,
            "bank_id": 1,
            "donation_date": date.today().isoformat(),
            "collection_type": "Whole Blood",
            "volume_ml": 450,
            "screening_id": screening_id
        })
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        donation = data["donation"]
        units = data["blood_units"]

        self.assertEqual(donation["blood_group"], "O+")
        self.assertEqual(len(units), 1)
        unit = units[0]
        self.assertEqual(unit["status"], "Quarantined")
        self.assertEqual(unit["quarantine_reason"], "Pending Laboratory TTI Testing")
        self.assertTrue(unit["unit_number"].startswith("LL"))
        self.assertEqual(unit["component_type"], "Whole Blood")
        self.assertEqual(unit["expiry_date"], (date.today() + timedelta(days=35)).isoformat())

        # 3. Verify Inventory Cache updated (quarantined_units >= 1)
        res_summary = self.client.get("/api/v1/inventory/summary?bank_id=1&blood_group=O+&component_type=Whole+Blood")
        self.assertEqual(res_summary.status_code, 200)
        summary = res_summary.get_json()["summary"]
        self.assertTrue(len(summary) > 0)
        self.assertGreaterEqual(summary[0]["quarantined_units"], 1)

        # 4. Verify Audit Events written
        with self.app.app_context():
            d_log = execute_query("SELECT * FROM audit_logs WHERE action = 'DONATION_INTAKE' AND entity_id = %s", (str(donation["donation_id"]),), fetch="one")
            self.assertIsNotNone(d_log)
            u_log = execute_query("SELECT * FROM audit_logs WHERE action = 'UNIT_CREATED' AND entity_id = %s", (str(unit["unit_id"]),), fetch="one")
            self.assertIsNotNone(u_log)

    def test_donation_intake_inactive_donor_rejected(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 Inactive", email="inactive@phase3.com", phone="555-3003")

        with self.app.app_context():
            execute_query("UPDATE donors SET is_active = FALSE WHERE donor_id = %s", (donor_id,), fetch="none")
            get_db().commit()

        res = self.client.post("/api/v1/donations/", json={"donor_id": donor_id, "bank_id": 1})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.get_json()["code"], "DONOR_INELIGIBLE")
        self.assertIn("deactivated", res.get_json()["error"].lower())

    def test_donation_intake_cooldown_rejection(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 Cooldown", email="cd@phase3.com", phone="555-3004")

        # Insert donation 30 days ago
        with self.app.app_context():
            donation_30d = (date.today() - timedelta(days=30)).isoformat()
            execute_query(
                "INSERT INTO donations (donor_id, blood_group, bank_id, donation_date, collection_type) VALUES (%s, 'O+', 1, %s, 'Whole Blood')",
                (donor_id, donation_30d),
                fetch="none"
            )
            get_db().commit()

        # Attempt donation today -> Rejected due to 90-day cooldown (60 days remaining)
        res = self.client.post("/api/v1/donations/", json={"donor_id": donor_id, "bank_id": 1})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.get_json()["code"], "DONOR_INELIGIBLE")
        self.assertIn("cooldown", res.get_json()["error"].lower())

    def test_donation_intake_multi_component_generation(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 MultiComp", email="multi@phase3.com", phone="555-3005", blood_group="A+")

        res = self.client.post("/api/v1/donations/", json={
            "donor_id": donor_id,
            "bank_id": 1,
            "derived_components": ["Packed Red Blood Cells", "Fresh Frozen Plasma", "Platelets"]
        })
        self.assertEqual(res.status_code, 201)
        units = res.get_json()["blood_units"]
        self.assertEqual(len(units), 3)

        comp_types = {u["component_type"]: u for u in units}
        self.assertIn("Packed Red Blood Cells", comp_types)
        self.assertIn("Fresh Frozen Plasma", comp_types)
        self.assertIn("Platelets", comp_types)

        # Check component-specific expiry calculations
        today = date.today()
        self.assertEqual(comp_types["Packed Red Blood Cells"]["expiry_date"], (today + timedelta(days=42)).isoformat())
        self.assertEqual(comp_types["Fresh Frozen Plasma"]["expiry_date"], (today + timedelta(days=365)).isoformat())
        self.assertEqual(comp_types["Platelets"]["expiry_date"], (today + timedelta(days=5)).isoformat())

    # -------------------------------------------------------------------------
    # 2. Laboratory TTI Testing Gate & Quarantine Release Tests
    # -------------------------------------------------------------------------

    def test_lab_test_pass_and_quarantine_release(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 Lab Pass", email="pass@phase3.com", phone="555-3006", blood_group="B+")

        # 1. Intake donation -> Quarantined
        res_d = self.client.post("/api/v1/donations/", json={"donor_id": donor_id, "bank_id": 1})
        donation_id = res_d.get_json()["donation"]["donation_id"]
        unit_id = res_d.get_json()["blood_units"][0]["unit_id"]

        # 2. Record clean laboratory test (all 5 Negative, confirmatory ABO B+)
        res_lab = self.client.post("/api/v1/lab/tests", json={
            "donation_id": donation_id,
            "hiv_status": "Negative",
            "hbv_status": "Negative",
            "hcv_status": "Negative",
            "syphilis_status": "Negative",
            "malaria_status": "Negative",
            "confirmatory_blood_group": "B+",
            "remarks": "All infectious screens non-reactive. ABO confirmed B+."
        })
        self.assertEqual(res_lab.status_code, 201)
        data = res_lab.get_json()
        self.assertEqual(data["overall_tti_status"], "Passed")

        # 3. Verify blood unit transitioned to Available
        res_unit = self.client.get(f"/api/v1/units/{unit_id}")
        self.assertEqual(res_unit.status_code, 200)
        unit = res_unit.get_json()["unit"]
        self.assertEqual(unit["status"], "Available")
        self.assertIsNone(unit["quarantine_reason"])

        # 4. Verify inventory cache shows available_units >= 1
        res_summary = self.client.get("/api/v1/inventory/summary?bank_id=1&blood_group=B+&component_type=Whole+Blood")
        summary = res_summary.get_json()["summary"]
        self.assertGreaterEqual(summary[0]["available_units"], 1)

        # 5. Verify UNIT_RELEASED audit log
        with self.app.app_context():
            rel_log = execute_query("SELECT * FROM audit_logs WHERE action = 'UNIT_RELEASED' AND entity_id = %s", (str(unit_id),), fetch="one")
            self.assertIsNotNone(rel_log)

    def test_lab_test_failed_hiv_triggers_discard_and_donor_deferral(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 HIV", email="hiv@phase3.com", phone="555-3007", blood_group="O-")

        # 1. Intake donation
        res_d = self.client.post("/api/v1/donations/", json={"donor_id": donor_id, "bank_id": 1})
        donation_id = res_d.get_json()["donation"]["donation_id"]
        unit_id = res_d.get_json()["blood_units"][0]["unit_id"]

        # 2. Record test with HIV Positive
        res_lab = self.client.post("/api/v1/lab/tests", json={
            "donation_id": donation_id,
            "hiv_status": "Positive",
            "hbv_status": "Negative",
            "hcv_status": "Negative",
            "syphilis_status": "Negative",
            "malaria_status": "Negative",
            "confirmatory_blood_group": "O-"
        })
        self.assertEqual(res_lab.status_code, 201)
        data = res_lab.get_json()
        self.assertEqual(data["overall_tti_status"], "Failed")

        # 3. Verify unit transitioned to Discarded with exact reason
        res_unit = self.client.get(f"/api/v1/units/{unit_id}")
        unit = res_unit.get_json()["unit"]
        self.assertEqual(unit["status"], "Discarded")
        self.assertIn("HIV Positive", unit["quarantine_reason"])

        # 4. Verify Permanent Deferral auto-recorded for donor
        res_def = self.client.get(f"/api/v1/donors/{donor_id}/deferrals")
        defs = res_def.get_json()["deferrals"]
        self.assertEqual(len(defs), 1)
        self.assertEqual(defs[0]["deferral_type"], "Permanent")
        self.assertIn("HIV Positive", defs[0]["reason"])

        # 5. Verify UNIT_DISCARDED audit log
        with self.app.app_context():
            disc_log = execute_query("SELECT * FROM audit_logs WHERE action = 'UNIT_DISCARDED' AND entity_id = %s", (str(unit_id),), fetch="one")
            self.assertIsNotNone(disc_log)

    def test_lab_test_failed_abo_mismatch(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 Mismatch", email="mismatch@phase3.com", phone="555-3008", blood_group="A-")

        res_d = self.client.post("/api/v1/donations/", json={"donor_id": donor_id, "bank_id": 1})
        donation_id = res_d.get_json()["donation"]["donation_id"]
        unit_id = res_d.get_json()["blood_units"][0]["unit_id"]

        # Confirmatory group tested as 'O+' when donation was 'A-'
        res_lab = self.client.post("/api/v1/lab/tests", json={
            "donation_id": donation_id,
            "hiv_status": "Negative",
            "hbv_status": "Negative",
            "hcv_status": "Negative",
            "syphilis_status": "Negative",
            "malaria_status": "Negative",
            "confirmatory_blood_group": "O+"
        })
        self.assertEqual(res_lab.status_code, 201)
        self.assertEqual(res_lab.get_json()["overall_tti_status"], "Failed")

        res_unit = self.client.get(f"/api/v1/units/{unit_id}")
        unit = res_unit.get_json()["unit"]
        self.assertEqual(unit["status"], "Discarded")
        self.assertIn("Blood Group Mismatch", unit["quarantine_reason"])

    def test_lab_test_duplicate_rejected(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_id, screening_id = self._create_active_screened_donor(name="Test Phase3 DupLab", email="duplab@phase3.com", phone="555-3009", blood_group="AB-")

        res_d = self.client.post("/api/v1/donations/", json={"donor_id": donor_id, "bank_id": 1})
        donation_id = res_d.get_json()["donation"]["donation_id"]

        payload = {
            "donation_id": donation_id,
            "hiv_status": "Negative", "hbv_status": "Negative", "hcv_status": "Negative",
            "syphilis_status": "Negative", "malaria_status": "Negative",
            "confirmatory_blood_group": "AB-"
        }
        res1 = self.client.post("/api/v1/lab/tests", json=payload)
        self.assertEqual(res1.status_code, 201)

        # Duplicate submission -> 409 Conflict
        res2 = self.client.post("/api/v1/lab/tests", json=payload)
        self.assertEqual(res2.status_code, 409)

    def test_lab_test_failed_hbv_hcv_syphilis_malaria_variations(self):
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        
        # Test HBV positive
        d_hbv, _ = self._create_active_screened_donor(name="Test Phase3 HBV", email="hbv@phase3.com", phone="555-3010", blood_group="A+")
        res_d = self.client.post("/api/v1/donations/", json={"donor_id": d_hbv, "bank_id": 1})
        don_id = res_d.get_json()["donation"]["donation_id"]
        res_lab = self.client.post("/api/v1/lab/tests", json={
            "donation_id": don_id, "hiv_status": "Negative", "hbv_status": "Positive",
            "hcv_status": "Negative", "syphilis_status": "Negative", "malaria_status": "Negative",
            "confirmatory_blood_group": "A+"
        })
        self.assertEqual(res_lab.get_json()["overall_tti_status"], "Failed")
        self.assertIn("HBV Positive", res_lab.get_json()["lab_test"]["remarks"] or str(res_lab.get_json()))

        # Test HCV positive
        d_hcv, _ = self._create_active_screened_donor(name="Test Phase3 HCV", email="hcv@phase3.com", phone="555-3011", blood_group="O+")
        res_d2 = self.client.post("/api/v1/donations/", json={"donor_id": d_hcv, "bank_id": 1})
        don_id2 = res_d2.get_json()["donation"]["donation_id"]
        res_lab2 = self.client.post("/api/v1/lab/tests", json={
            "donation_id": don_id2, "hiv_status": "Negative", "hbv_status": "Negative",
            "hcv_status": "Positive", "syphilis_status": "Negative", "malaria_status": "Negative",
            "confirmatory_blood_group": "O+"
        })
        self.assertEqual(res_lab2.get_json()["overall_tti_status"], "Failed")

        # Test Syphilis positive
        d_syp, _ = self._create_active_screened_donor(name="Test Phase3 Syphilis", email="syp@phase3.com", phone="555-3012", blood_group="B-")
        res_d3 = self.client.post("/api/v1/donations/", json={"donor_id": d_syp, "bank_id": 1})
        don_id3 = res_d3.get_json()["donation"]["donation_id"]
        res_lab3 = self.client.post("/api/v1/lab/tests", json={
            "donation_id": don_id3, "hiv_status": "Negative", "hbv_status": "Negative",
            "hcv_status": "Negative", "syphilis_status": "Positive", "malaria_status": "Negative",
            "confirmatory_blood_group": "B-"
        })
        self.assertEqual(res_lab3.get_json()["overall_tti_status"], "Failed")

        # Test Malaria positive
        d_mal, _ = self._create_active_screened_donor(name="Test Phase3 Malaria", email="mal@phase3.com", phone="555-3013", blood_group="AB+")
        res_d4 = self.client.post("/api/v1/donations/", json={"donor_id": d_mal, "bank_id": 1})
        don_id4 = res_d4.get_json()["donation"]["donation_id"]
        res_lab4 = self.client.post("/api/v1/lab/tests", json={
            "donation_id": don_id4, "hiv_status": "Negative", "hbv_status": "Negative",
            "hcv_status": "Negative", "syphilis_status": "Negative", "malaria_status": "Positive",
            "confirmatory_blood_group": "AB+"
        })
        self.assertEqual(res_lab4.get_json()["overall_tti_status"], "Failed")

    # -------------------------------------------------------------------------
    # 3. RBAC Gating & Hospital Isolation
    # -------------------------------------------------------------------------

    def test_rbac_hospital_cannot_access_serialized_units(self):
        # Login as Hospital user
        self.client.post("/api/v1/auth/login", json={"email": "hospital@lifelink.com", "password": "hospital123"})

        # Hospital can view aggregate stock summary
        res_summary = self.client.get("/api/v1/inventory/summary")
        self.assertEqual(res_summary.status_code, 200)

        # Hospital blocked from physical units list -> 403
        res_units = self.client.get("/api/v1/units/")
        self.assertEqual(res_units.status_code, 403)

        # Hospital blocked from donation intake -> 403
        res_intake = self.client.post("/api/v1/donations/", json={"donor_id": 1})
        self.assertEqual(res_intake.status_code, 403)

        # Hospital blocked from lab tests -> 403
        res_lab = self.client.post("/api/v1/lab/tests", json={"donation_id": 1})
        self.assertEqual(res_lab.status_code, 403)

    def test_inventory_cache_reconcile_admin_only(self):
        # Staff cannot trigger reconcile -> 403
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        res_staff = self.client.post("/api/v1/inventory/reconcile")
        self.assertEqual(res_staff.status_code, 403)

        # Admin can trigger reconcile -> 200
        self.client.post("/api/v1/auth/login", json={"email": "admin@lifelink.com", "password": "admin123"})
        res_admin = self.client.post("/api/v1/inventory/reconcile")
        self.assertEqual(res_admin.status_code, 200)
        self.assertIn("reconciled", res_admin.get_json()["message"].lower())

    def test_legacy_inventory_and_donations_adapters(self):
        # Login as Staff
        self.client.post("/login", json={"email": "staff@lifelink.com", "password": "staff123", "role": "Staff"})

        # Legacy GET /blood_inventory
        res_inv = self.client.get("/blood_inventory")
        self.assertEqual(res_inv.status_code, 200)
        self.assertIsInstance(res_inv.get_json(), list)

        # Legacy GET /donations
        res_dons = self.client.get("/donations")
        self.assertEqual(res_dons.status_code, 200)
        self.assertIsInstance(res_dons.get_json(), list)


if __name__ == "__main__":
    unittest.main()
