"""
Life Link - Phase 1 Foundation Verification Test Suite
Built with standard library unittest.
"""

import unittest
from flask import session, g
from backend.app import create_app
from backend.config import get_config, DevelopmentConfig, ProductionConfig, TestingConfig
from backend.core.database import db, get_db, execute_query, transaction_context, transactional
from backend.core.errors import (
    DomainError, NotFoundError, ValidationError, AuthenticationError,
    AuthorizationError, ConflictError, InsufficientStockError
)
from backend.core.security import (
    hash_password, verify_password, generate_secure_token, generate_unit_number,
    generate_csrf_token, verify_csrf_token
)
from backend.core.decorators import require_auth, require_roles, require_hospital
from backend.core.pagination import PaginationParams, build_paginated_response


class TestFoundation(unittest.TestCase):

    def test_config_environments(self):
        dev_cfg = get_config("development")
        self.assertTrue(dev_cfg.DEBUG)
        self.assertTrue(dev_cfg.SESSION_COOKIE_HTTPONLY)
        self.assertEqual(dev_cfg.SESSION_COOKIE_SAMESITE, "Lax")

        prod_cfg = get_config("production")
        self.assertFalse(prod_cfg.DEBUG)
        self.assertTrue(prod_cfg.SESSION_COOKIE_SECURE)
        self.assertEqual(prod_cfg.SESSION_COOKIE_SAMESITE, "Strict")

        test_cfg = get_config("testing")
        self.assertTrue(test_cfg.TESTING)
        self.assertFalse(test_cfg.CSRF_ENABLED)

    def test_app_factory_creation(self):
        app = create_app("testing")
        self.assertIsNotNone(app)
        self.assertTrue(app.testing)

        with app.test_client() as client:
            res = client.get("/api/health")
            self.assertIn(res.status_code, (200, 503))
            data = res.get_json()
            self.assertIn("status", data)
            self.assertIn("version", data)
            self.assertTrue(data["version"].startswith("2.0.0"))

    def test_database_connection_and_queries(self):
        app = create_app("development")
        with app.app_context():
            conn = get_db()
            self.assertIsNotNone(conn)

            val = execute_query("SELECT 42 AS num", fetch="scalar")
            self.assertEqual(val, 42)

            row = execute_query("SELECT 1 AS a, 2 AS b", fetch="one")
            self.assertEqual(row["a"], 1)
            self.assertEqual(row["b"], 2)

    def test_transaction_commit_behavior(self):
        app = create_app("development")
        with app.app_context():
            @transactional
            def insert_audit():
                execute_query(
                    "INSERT INTO audit_logs (action, entity_type, entity_id) VALUES (%s, %s, %s)",
                    ("TEST_COMMIT", "test_entity", "123"),
                    fetch="none"
                )

            insert_audit()

            # Verify row persisted
            row = execute_query(
                "SELECT * FROM audit_logs WHERE action = %s AND entity_id = %s",
                ("TEST_COMMIT", "123"),
                fetch="one"
            )
            self.assertIsNotNone(row)
            self.assertEqual(row["entity_type"], "test_entity")

            # Clean up test row
            execute_query("DELETE FROM audit_logs WHERE action = %s", ("TEST_COMMIT",), fetch="none")
            get_db().commit()

    def test_transaction_rollback_behavior(self):
        app = create_app("development")
        with app.app_context():
            @transactional
            def failing_workflow():
                execute_query(
                    "INSERT INTO audit_logs (action, entity_type, entity_id) VALUES (%s, %s, %s)",
                    ("TEST_ROLLBACK", "test_entity", "999"),
                    fetch="none"
                )
                raise InsufficientStockError("Simulated failure to verify rollback")

            with self.assertRaises(InsufficientStockError):
                failing_workflow()

            # Verify row was NOT persisted
            row = execute_query(
                "SELECT * FROM audit_logs WHERE action = %s AND entity_id = %s",
                ("TEST_ROLLBACK", "999"),
                fetch="one"
            )
            self.assertIsNone(row)

    def test_domain_exceptions_and_error_envelopes(self):
        app = create_app("testing")

        @app.route("/test-not-found")
        def route_not_found():
            raise NotFoundError("Donor with ID 999 does not exist", details={"donor_id": 999})

        @app.route("/test-validation")
        def route_validation():
            raise ValidationError("Invalid blood group specified", details={"field": "blood_group"})

        @app.route("/test-insufficient-stock")
        def route_stock():
            raise InsufficientStockError("Only 2 units of O+ Whole Blood available (requested 5)")

        with app.test_client() as client:
            # Test 404
            r404 = client.get("/test-not-found")
            self.assertEqual(r404.status_code, 404)
            d404 = r404.get_json()
            self.assertEqual(d404["error"], "Donor with ID 999 does not exist")
            self.assertEqual(d404["code"], "NOT_FOUND")
            self.assertEqual(d404["details"]["donor_id"], 999)

            # Test 400
            r400 = client.get("/test-validation")
            self.assertEqual(r400.status_code, 400)
            d400 = r400.get_json()
            self.assertEqual(d400["code"], "VALIDATION_ERROR")

            # Test 409
            r409 = client.get("/test-insufficient-stock")
            self.assertEqual(r409.status_code, 409)
            d409 = r409.get_json()
            self.assertEqual(d409["code"], "INSUFFICIENT_STOCK")

    def test_password_hashing_and_verification(self):
        raw_pwd = "SecurePassword123!"
        hashed = hash_password(raw_pwd)

        self.assertTrue(hashed.startswith("scrypt:"))
        self.assertTrue(verify_password(raw_pwd, hashed))
        self.assertFalse(verify_password("WrongPassword", hashed))

        with self.assertRaises(ValidationError):
            hash_password("123")

    def test_token_and_unit_number_generation(self):
        token = generate_secure_token(16)
        self.assertGreaterEqual(len(token), 16)

        unit_num = generate_unit_number(bank_id=1, component_type="Whole Blood")
        self.assertTrue(unit_num.startswith("LL-1-"))
        self.assertEqual(len(unit_num.split("-")), 4)

    def test_csrf_token_lifecycle(self):
        app = create_app("development")
        with app.test_request_context():
            token = generate_csrf_token()
            self.assertIsNotNone(token)
            self.assertEqual(session.get("csrf_token"), token)
            self.assertTrue(verify_csrf_token(token))
            self.assertFalse(verify_csrf_token("invalid-token"))

    def test_rbac_decorators(self):
        app = create_app("testing")

        @app.route("/admin-only")
        @require_roles("Admin")
        def admin_endpoint():
            return {"status": "admin_granted"}

        @app.route("/staff-or-admin")
        @require_roles("Admin", "Staff")
        def staff_admin_endpoint():
            return {"status": "staff_granted"}

        @app.route("/hospital-only")
        @require_hospital
        def hospital_endpoint():
            return {"status": "hospital_granted", "hospital_id": g.current_user["hospital_id"]}

        with app.test_client() as client:
            # 1. Unauthenticated -> 401
            r_unauth = client.get("/admin-only")
            self.assertEqual(r_unauth.status_code, 401)

            # 2. Staff user accessing Admin-only -> 403
            with client.session_transaction() as sess:
                sess["user"] = {"id": 2, "name": "Staff User", "role": "Staff"}
            r_forbidden = client.get("/admin-only")
            self.assertEqual(r_forbidden.status_code, 403)

            # 3. Staff user accessing Staff-or-Admin -> 200
            r_staff = client.get("/staff-or-admin")
            self.assertEqual(r_staff.status_code, 200)

            # 4. Hospital user with valid hospital_id -> 200
            with client.session_transaction() as sess:
                sess["user"] = {"id": 3, "name": "Hospital User", "role": "Hospital", "hospital_id": 1}
            r_hosp = client.get("/hospital-only")
            self.assertEqual(r_hosp.status_code, 200)
            self.assertEqual(r_hosp.get_json()["hospital_id"], 1)

            # 5. Hospital user with missing hospital_id -> 403
            with client.session_transaction() as sess:
                sess["user"] = {"id": 4, "name": "Orphan User", "role": "Hospital", "hospital_id": None}
            r_hosp_orphan = client.get("/hospital-only")
            self.assertEqual(r_hosp_orphan.status_code, 403)

    def test_pagination_helpers(self):
        params = PaginationParams(page=2, page_size=10)
        self.assertEqual(params.offset, 10)

        items = [{"id": i} for i in range(10)]
        resp = build_paginated_response(items, total_count=35, params=params)

        self.assertEqual(resp["pagination"]["page"], 2)
        self.assertEqual(resp["pagination"]["page_size"], 10)
        self.assertEqual(resp["pagination"]["total_items"], 35)
        self.assertEqual(resp["pagination"]["total_pages"], 4)
        self.assertTrue(resp["pagination"]["has_next"])
        self.assertTrue(resp["pagination"]["has_prev"])

    def test_canonical_schema_tables_and_indexes(self):
        app = create_app("development")
        with app.app_context():
            # Verify schema_migrations table
            mig_row = execute_query(
                "SELECT * FROM schema_migrations WHERE version = %s",
                ("001_canonical_schema",),
                fetch="one"
            )
            self.assertIsNotNone(mig_row)

            # Verify key canonical tables exist
            required_tables = [
                "users", "hospitals", "blood_banks", "donors", "donor_health",
                "donor_deferrals", "donations", "lab_tests", "blood_units",
                "inventory_cache", "blood_requests", "blood_request_allocations",
                "return_records", "notifications", "notification_reads", "audit_logs"
            ]
            existing_rows = execute_query("SHOW TABLES", fetch="all")
            existing = [next(iter(r.values())) for r in existing_rows]
            for tbl in required_tables:
                self.assertIn(tbl, existing, f"Canonical table '{tbl}' is missing in database")

            # Verify blood_units composite index for FIFO locking exists
            indexes = execute_query("SHOW INDEX FROM blood_units WHERE Key_name = %s", ("idx_units_fifo",), fetch="all")
            self.assertGreater(len(indexes), 0)

            # Verify inventory_cache unique key exists
            cache_uq = execute_query("SHOW INDEX FROM inventory_cache WHERE Key_name = %s", ("uq_inventory_cache",), fetch="all")
            self.assertGreater(len(cache_uq), 0)

            # Verify default hospital user has linked hospital_id = 1
            hosp_user = execute_query(
                "SELECT * FROM users WHERE email = %s",
                ("hospital@lifelink.com",),
                fetch="one"
            )
            self.assertIsNotNone(hosp_user)
            self.assertEqual(hosp_user["hospital_id"], 1)


if __name__ == "__main__":
    unittest.main()
