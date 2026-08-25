"""
Life Link - Phase 2 Comprehensive Test Suite: IAM & Donor Management
Tests:
1. Authentication (login, logout, active/inactive, password verification, audit)
2. Profile & Password Management
3. RBAC Gating & Hospital Isolation
4. Donor Registration, Validations & Uniqueness
5. Donor Update, Address Preservation & Soft Deactivation
6. Clinical Health Screening Vitals Validations (Hb, Weight, BP, Pulse, Temp)
7. Temporary & Permanent Deferral Engine
8. Whole-Blood (90d) and Platelet (14d) Cooldown Rules
9. Transaction Rollbacks & Audit Logging
10. Legacy Compatibility Adapters
"""

import unittest
import json
from datetime import date, timedelta
from flask import session

from backend.app import create_app
from backend.core.database import get_db, execute_query
from backend.core.security import hash_password


class TestPhase2IAMAndDonors(unittest.TestCase):

    def setUp(self):
        """Set up test Flask client and database test data."""
        self.app = create_app("development")
        self.app.config["TESTING"] = True
        self.app.config["CSRF_ENABLED"] = False
        self.client = self.app.test_client()

        with self.app.app_context():
            # Clean up test audit logs and child records before test donors
            execute_query("DELETE FROM audit_logs WHERE entity_type IN ('users', 'donors', 'donor_health', 'donor_deferrals')", fetch="none")
            execute_query("DELETE FROM donations WHERE donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s)", ("Test Donor%", "%@testdonor.com"), fetch="none")
            execute_query("DELETE FROM donor_deferrals WHERE reason LIKE %s OR donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s)", ("%TEST%", "Test Donor%", "%@testdonor.com"), fetch="none")
            execute_query("DELETE FROM donor_health WHERE disease_detected LIKE %s OR donor_id IN (SELECT donor_id FROM donors WHERE name LIKE %s OR email LIKE %s)", ("%TEST%", "Test Donor%", "%@testdonor.com"), fetch="none")
            execute_query("DELETE FROM donors WHERE name LIKE %s OR email LIKE %s", ("Test Donor%", "%@testdonor.com"), fetch="none")
            get_db().commit()

    # -------------------------------------------------------------------------
    # 1. IAM & Authentication Tests
    # -------------------------------------------------------------------------

    def test_auth_success_admin(self):
        res = self.client.post("/api/v1/auth/login", json={
            "email": "admin@lifelink.com",
            "password": "admin123",
            "role": "Admin"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["message"], "Login successful")
        self.assertEqual(data["user"]["role"], "Admin")
        self.assertIn("csrf_token", data)
        self.assertNotIn("password", data["user"])

        # Verify audit log recorded
        with self.app.app_context():
            log = execute_query(
                "SELECT * FROM audit_logs WHERE action = 'LOGIN_SUCCESS' AND user_id = %s ORDER BY log_id DESC LIMIT 1",
                (data["user"]["id"],),
                fetch="one"
            )
            self.assertIsNotNone(log)

    def test_auth_success_hospital(self):
        res = self.client.post("/api/v1/auth/login", json={
            "email": "hospital@lifelink.com",
            "password": "hospital123",
            "role": "Hospital"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["user"]["role"], "Hospital")
        self.assertEqual(data["user"]["hospital_id"], 1)

    def test_auth_failure_wrong_password(self):
        res = self.client.post("/api/v1/auth/login", json={
            "email": "admin@lifelink.com",
            "password": "WrongPassword123"
        })
        self.assertEqual(res.status_code, 401)
        data = res.get_json()
        self.assertEqual(data["code"], "UNAUTHORIZED")

        with self.app.app_context():
            log = execute_query(
                "SELECT * FROM audit_logs WHERE action = 'LOGIN_FAILED' ORDER BY log_id DESC LIMIT 1",
                fetch="one"
            )
            self.assertIsNotNone(log)

    def test_auth_failure_inactive_user(self):
        with self.app.app_context():
            # Create inactive user
            pwd = hash_password("inactive123")
            execute_query(
                "INSERT INTO users (name, email, password, role, is_active) VALUES (%s, %s, %s, %s, FALSE) ON DUPLICATE KEY UPDATE is_active=FALSE",
                ("Inactive User", "inactive@lifelink.com", pwd, "Staff"),
                fetch="none"
            )
            get_db().commit()

        res = self.client.post("/api/v1/auth/login", json={
            "email": "inactive@lifelink.com",
            "password": "inactive123"
        })
        self.assertEqual(res.status_code, 401)
        self.assertIn("inactive", res.get_json()["error"].lower())

    def test_profile_lifecycle(self):
        # 1. Login as hospital user
        self.client.post("/api/v1/auth/login", json={
            "email": "hospital@lifelink.com",
            "password": "hospital123"
        })

        # 2. Get profile (joins hospital details)
        res_prof = self.client.get("/api/v1/auth/profile")
        self.assertEqual(res_prof.status_code, 200)
        prof = res_prof.get_json()["profile"]
        self.assertEqual(prof["role"], "Hospital")
        self.assertEqual(prof["hospital_id"], 1)
        self.assertEqual(prof["hospital_name"], "City General Hospital")

        # 3. Update profile
        res_upd = self.client.put("/api/v1/auth/profile", json={
            "name": "Updated Hospital Rep",
            "contact_number": "555-9988"
        })
        self.assertEqual(res_upd.status_code, 200)
        self.assertEqual(res_upd.get_json()["profile"]["name"], "Updated Hospital Rep")

    def test_change_password_flow(self):
        # Create temp user for password change test
        with self.app.app_context():
            pwd = hash_password("OldPassword123")
            execute_query(
                "INSERT INTO users (id, name, email, password, role, is_active) VALUES (99, 'Pwd User', 'pwd@test.com', %s, 'Staff', TRUE) ON DUPLICATE KEY UPDATE password=%s",
                (pwd, pwd),
                fetch="none"
            )
            get_db().commit()

        with self.client.session_transaction() as sess:
            sess["user"] = {"id": 99, "name": "Pwd User", "role": "Staff"}

        # Attempt with wrong current password -> 400
        r_wrong = self.client.post("/api/v1/auth/change-password", json={
            "current_password": "IncorrectPassword",
            "new_password": "NewSecurePassword456"
        })
        self.assertEqual(r_wrong.status_code, 400)

        # Successful change
        r_ok = self.client.post("/api/v1/auth/change-password", json={
            "current_password": "OldPassword123",
            "new_password": "NewSecurePassword456"
        })
        self.assertEqual(r_ok.status_code, 200)

        # Test login with new password
        r_login = self.client.post("/api/v1/auth/login", json={
            "email": "pwd@test.com",
            "password": "NewSecurePassword456"
        })
        self.assertEqual(r_login.status_code, 200)

        # Clean up temp user
        with self.app.app_context():
            execute_query("DELETE FROM users WHERE id = 99", fetch="none")
            get_db().commit()

    # -------------------------------------------------------------------------
    # 2. RBAC & Hospital Isolation Tests
    # -------------------------------------------------------------------------

    def test_rbac_hospital_forbidden_on_donors(self):
        # Login as Hospital
        self.client.post("/api/v1/auth/login", json={
            "email": "hospital@lifelink.com",
            "password": "hospital123"
        })

        # Hospital attempts donor list -> 403
        r_list = self.client.get("/api/v1/donors/")
        self.assertEqual(r_list.status_code, 403)

        # Hospital attempts donor registration -> 403
        r_reg = self.client.post("/api/v1/donors/", json={"name": "Forbidden Donor"})
        self.assertEqual(r_reg.status_code, 403)

    # -------------------------------------------------------------------------
    # 3. Donor Registration, Updates & Soft Deactivation
    # -------------------------------------------------------------------------

    def test_donor_registration_and_validations(self):
        # Login as Staff
        self.client.post("/api/v1/auth/login", json={
            "email": "staff@lifelink.com",
            "password": "staff123"
        })

        # 1. Successful registration
        payload = {
            "name": "Test Donor Alpha",
            "age": 28,
            "gender": "Male",
            "blood_group": "O+",
            "phone": "555-7701",
            "email": "alpha@testdonor.com",
            "address": "123 Main Street, Suite 4",
            "city": "Metropolis",
            "donor_type": "Voluntary"
        }
        res = self.client.post("/api/v1/donors/", json=payload)
        self.assertEqual(res.status_code, 201)
        donor_id = res.get_json()["donor"]["donor_id"]

        # 2. Duplicate phone check -> 409
        res_dup_phone = self.client.post("/api/v1/donors/", json={**payload, "email": "other@testdonor.com"})
        self.assertEqual(res_dup_phone.status_code, 409)

        # 3. Duplicate email check -> 409
        res_dup_email = self.client.post("/api/v1/donors/", json={**payload, "phone": "555-7702"})
        self.assertEqual(res_dup_email.status_code, 409)

        # 4. Age boundary validation (<18 or >65) -> 400
        res_young = self.client.post("/api/v1/donors/", json={**payload, "phone": "555-7703", "email": "y@test.com", "age": 16})
        self.assertEqual(res_young.status_code, 400)

        # 5. Invalid blood group -> 400
        res_bg = self.client.post("/api/v1/donors/", json={**payload, "phone": "555-7704", "email": "bg@test.com", "blood_group": "Z+"})
        self.assertEqual(res_bg.status_code, 400)

        # 6. Update donor including address
        upd_payload = {**payload, "name": "Test Donor Alpha Updated", "address": "999 Oak Avenue"}
        res_upd = self.client.put(f"/api/v1/donors/{donor_id}", json=upd_payload)
        self.assertEqual(res_upd.status_code, 200)
        self.assertEqual(res_upd.get_json()["donor"]["address"], "999 Oak Avenue")

        # 7. Soft deactivation
        res_del = self.client.delete(f"/api/v1/donors/{donor_id}")
        self.assertEqual(res_del.status_code, 200)

        with self.app.app_context():
            row = execute_query("SELECT is_active FROM donors WHERE donor_id = %s", (donor_id,), fetch="one")
            self.assertFalse(row["is_active"])

    # -------------------------------------------------------------------------
    # 4. Clinical Health Screening Vitals Validations
    # -------------------------------------------------------------------------

    def test_health_screening_vitals_evaluation(self):
        # Login as Staff
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})

        # Create active donor
        donor_res = self.client.post("/api/v1/donors/", json={
            "name": "Test Donor Vitals", "age": 30, "gender": "Female",
            "blood_group": "A+", "phone": "555-8801", "email": "vitals@testdonor.com"
        })
        donor_id = donor_res.get_json()["donor"]["donor_id"]

        # 1. Fully Eligible screening within 100-140 / 60-90 window (120/80)
        res_eligible = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.5,
            "screening_date": date.today().isoformat(),
            "bp": "120/80",
            "weight": 58.5,
            "pulse": 72,
            "temperature_celsius": 36.6,
            "disease_detected": "None"
        })
        self.assertEqual(res_eligible.status_code, 201)
        self.assertEqual(res_eligible.get_json()["screening"]["eligibility_status"], "Eligible")

        # 2. Exact Boundary Eligibility: 100/60 (lower bounds) -> Eligible
        res_bound_low = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 12.5, "screening_date": date.today().isoformat(),
            "bp": "100/60", "weight": 45.0
        })
        self.assertEqual(res_bound_low.status_code, 201)
        self.assertEqual(res_bound_low.get_json()["screening"]["eligibility_status"], "Eligible")

        # 3. Exact Boundary Eligibility: 140/90 (upper bounds) -> Eligible
        res_bound_high = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 15.0, "screening_date": date.today().isoformat(),
            "bp": "140/90", "weight": 70.0
        })
        self.assertEqual(res_bound_high.status_code, 201)
        self.assertEqual(res_bound_high.get_json()["screening"]["eligibility_status"], "Eligible")

        # 4. Systolic outside window (95/70 < 100) -> Temporarily Ineligible
        res_sys_low = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.0, "screening_date": date.today().isoformat(),
            "bp": "95/70", "weight": 50.0
        })
        self.assertEqual(res_sys_low.status_code, 201)
        self.assertEqual(res_sys_low.get_json()["screening"]["eligibility_status"], "Temporarily Ineligible")
        self.assertIn("Systolic BP 95 mmHg", res_sys_low.get_json()["screening"]["reasons"][0])

        # 5. Systolic outside window (145/80 > 140) -> Temporarily Ineligible
        res_sys_high = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.0, "screening_date": date.today().isoformat(),
            "bp": "145/80", "weight": 50.0
        })
        self.assertEqual(res_sys_high.status_code, 201)
        self.assertEqual(res_sys_high.get_json()["screening"]["eligibility_status"], "Temporarily Ineligible")
        self.assertIn("Systolic BP 145 mmHg", res_sys_high.get_json()["screening"]["reasons"][0])

        # 6. Diastolic outside window (120/55 < 60) -> Temporarily Ineligible
        res_dia_low = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.0, "screening_date": date.today().isoformat(),
            "bp": "120/55", "weight": 50.0
        })
        self.assertEqual(res_dia_low.status_code, 201)
        self.assertEqual(res_dia_low.get_json()["screening"]["eligibility_status"], "Temporarily Ineligible")
        self.assertIn("Diastolic BP 55 mmHg", res_dia_low.get_json()["screening"]["reasons"][0])

        # 7. Diastolic outside window (120/95 > 90) -> Temporarily Ineligible
        res_dia_high = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.0, "screening_date": date.today().isoformat(),
            "bp": "120/95", "weight": 50.0
        })
        self.assertEqual(res_dia_high.status_code, 201)
        self.assertEqual(res_dia_high.get_json()["screening"]["eligibility_status"], "Temporarily Ineligible")
        self.assertIn("Diastolic BP 95 mmHg", res_dia_high.get_json()["screening"]["reasons"][0])

        # 8. Low Hemoglobin screening (<12.5) -> Temporarily Ineligible + auto-creates deferral
        res_low_hb = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 11.2,
            "screening_date": date.today().isoformat(),
            "bp": "120/80",
            "weight": 58.5,
            "disease_detected": "None"
        })
        self.assertEqual(res_low_hb.status_code, 201)
        self.assertEqual(res_low_hb.get_json()["screening"]["eligibility_status"], "Temporarily Ineligible")

        # 9. Low Weight (<45kg) -> Temporarily Ineligible
        res_low_wt = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.0,
            "screening_date": date.today().isoformat(),
            "bp": "120/80",
            "weight": 42.0
        })
        self.assertEqual(res_low_wt.status_code, 201)
        self.assertEqual(res_low_wt.get_json()["screening"]["eligibility_status"], "Temporarily Ineligible")

        # 10. Malformed BP format -> 400
        res_bad_bp = self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.0,
            "screening_date": date.today().isoformat(),
            "bp": "High",
            "weight": 60.0
        })
        self.assertEqual(res_bad_bp.status_code, 400)

    # -------------------------------------------------------------------------
    # 5. Longitudinal Deferrals & Cooldown Rules
    # -------------------------------------------------------------------------

    def test_deferrals_and_cooldown_engine(self):
        # Login as Staff
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})

        donor_res = self.client.post("/api/v1/donors/", json={
            "name": "Test Donor Cooldown", "age": 40, "gender": "Male",
            "blood_group": "B+", "phone": "555-8802", "email": "cooldown@testdonor.com"
        })
        donor_id = donor_res.get_json()["donor"]["donor_id"]

        # Initial check -> Eligible
        res_init = self.client.get(f"/api/v1/donors/{donor_id}/eligibility")
        self.assertTrue(res_init.get_json()["eligibility"]["is_eligible"])

        # 1. Record explicit permanent deferral
        self.client.post(f"/api/v1/donors/{donor_id}/deferrals", json={
            "deferral_type": "Permanent",
            "reason": "TEST Confirmed chronic cardiovascular condition",
            "start_date": date.today().isoformat()
        })

        # Eligibility check -> Ineligible (Permanent)
        res_perm = self.client.get(f"/api/v1/donors/{donor_id}/eligibility")
        self.assertFalse(res_perm.get_json()["eligibility"]["is_eligible"])
        self.assertIn("Permanent Deferral", res_perm.get_json()["eligibility"]["reasons"][0])

        # 2. Test Whole Blood Cooldown (90-day interval)
        donor2_res = self.client.post("/api/v1/donors/", json={
            "name": "Test Donor Cooldown 2", "age": 25, "gender": "Female",
            "blood_group": "AB+", "phone": "555-8803", "email": "cd2@testdonor.com"
        })
        d2_id = donor2_res.get_json()["donor"]["donor_id"]

        # Insert past Whole Blood donation 30 days ago
        donation_30d = (date.today() - timedelta(days=30)).isoformat()
        with self.app.app_context():
            execute_query(
                "INSERT INTO donations (donor_id, blood_group, bank_id, donation_date, collection_type) VALUES (%s, 'AB+', 1, %s, 'Whole Blood')",
                (d2_id, donation_30d),
                fetch="none"
            )
            get_db().commit()

        # Check eligibility today -> Ineligible with 60 days cooldown remaining
        res_cd = self.client.get(f"/api/v1/donors/{d2_id}/eligibility")
        elig = res_cd.get_json()["eligibility"]
        self.assertFalse(elig["is_eligible"])
        self.assertIn("Donation Cooldown: 60 days remaining", elig["reasons"][0])

        # 3. Test Platelet Cooldown (7-day interval)
        donor3_res = self.client.post("/api/v1/donors/", json={
            "name": "Test Donor Platelets", "age": 29, "gender": "Male",
            "blood_group": "O+", "phone": "555-8804", "email": "plt@testdonor.com"
        })
        d3_id = donor3_res.get_json()["donor"]["donor_id"]

        # Platelet donation 5 days ago (< 7 days) -> Ineligible (2 days remaining)
        plt_5d = (date.today() - timedelta(days=5)).isoformat()
        with self.app.app_context():
            execute_query(
                "INSERT INTO donations (donor_id, blood_group, bank_id, donation_date, collection_type) VALUES (%s, 'O+', 1, %s, 'Platelets')",
                (d3_id, plt_5d),
                fetch="none"
            )
            get_db().commit()

        res_plt_5d = self.client.get(f"/api/v1/donors/{d3_id}/eligibility")
        self.assertFalse(res_plt_5d.get_json()["eligibility"]["is_eligible"])
        self.assertIn("Donation Cooldown: 2 days remaining after previous Platelets donation", res_plt_5d.get_json()["eligibility"]["reasons"][0])

        # Platelet donation 8 days ago (>= 7 days) -> Eligible
        plt_8d = (date.today() - timedelta(days=8)).isoformat()
        with self.app.app_context():
            execute_query(
                "UPDATE donations SET donation_date = %s WHERE donor_id = %s",
                (plt_8d, d3_id),
                fetch="none"
            )
            get_db().commit()

        res_plt_8d = self.client.get(f"/api/v1/donors/{d3_id}/eligibility")
        self.assertTrue(res_plt_8d.get_json()["eligibility"]["is_eligible"])

    # -------------------------------------------------------------------------
    # 6. Database Level ON DELETE RESTRICT & Clinical Protection
    # -------------------------------------------------------------------------

    def test_database_level_restrict_on_clinical_history(self):
        import MySQLdb
        # Login as Staff and create donor + screening
        self.client.post("/api/v1/auth/login", json={"email": "staff@lifelink.com", "password": "staff123"})
        donor_res = self.client.post("/api/v1/donors/", json={
            "name": "Test Donor Restrict", "age": 35, "gender": "Female",
            "blood_group": "B-", "phone": "555-8805", "email": "restrict@testdonor.com"
        })
        donor_id = donor_res.get_json()["donor"]["donor_id"]

        self.client.post(f"/api/v1/donors/{donor_id}/screenings", json={
            "hemoglobin_level": 13.0, "screening_date": date.today().isoformat(),
            "bp": "120/80", "weight": 60.0
        })

        # Attempt hard delete via raw SQL -> Must fail with Foreign Key RESTRICT error (1451)
        with self.app.app_context():
            with self.assertRaises(MySQLdb.IntegrityError) as cm:
                execute_query("DELETE FROM donors WHERE donor_id = %s", (donor_id,), fetch="none")
                get_db().commit()
            self.assertIn("1451", str(cm.exception))

        # Soft deactivation via API -> Must succeed (is_active = FALSE, clinical records preserved)
        res_deact = self.client.delete(f"/api/v1/donors/{donor_id}")
        self.assertEqual(res_deact.status_code, 200)

        with self.app.app_context():
            donor_row = execute_query("SELECT is_active FROM donors WHERE donor_id = %s", (donor_id,), fetch="one")
            self.assertFalse(donor_row["is_active"])
            screening_count = execute_query("SELECT COUNT(*) FROM donor_health WHERE donor_id = %s", (donor_id,), fetch="scalar")
            self.assertEqual(screening_count, 1)

    # -------------------------------------------------------------------------
    # 6. Legacy Compatibility Adapters Tests
    # -------------------------------------------------------------------------

    def test_legacy_adapters_flow(self):
        # 1. Legacy login
        r_login = self.client.post("/login", json={
            "email": "staff@lifelink.com",
            "password": "staff123",
            "role": "Staff"
        })
        self.assertEqual(r_login.status_code, 200)
        self.assertEqual(r_login.get_json()["role"], "Staff")

        # 2. Legacy /api/me
        r_me = self.client.get("/api/me")
        self.assertEqual(r_me.status_code, 200)
        self.assertEqual(r_me.get_json()["email"], "staff@lifelink.com")

        # 3. Legacy /donors GET (returns flat array)
        r_donors = self.client.get("/donors")
        self.assertEqual(r_donors.status_code, 200)
        self.assertIsInstance(r_donors.get_json(), list)

        # 4. Legacy /donors POST
        r_create = self.client.post("/donors", json={
            "name": "Test Donor Legacy", "age": 22, "gender": "Male",
            "blood_group": "O-", "contact": "555-9901", "email": "legacy@testdonor.com",
            "address": "456 Legacy Blvd", "city": "Oldtown"
        })
        self.assertEqual(r_create.status_code, 201)
        self.assertIn("id", r_create.get_json())


if __name__ == "__main__":
    unittest.main()
