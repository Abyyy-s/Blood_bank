"""
Life Link - IAM & Authentication Data Access Repository
Provides parameterized SQL data access for users, hospitals, and auth audit logs.
Repositories NEVER own transactions or call commit/rollback.
"""

from typing import Optional, Dict, Any
from backend.core.database import execute_query


class UserRepository:
    """Data access repository for User and Authentication entities."""

    def find_by_email(self, email: str, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve user by email address."""
        query = """
            SELECT id, name, email, password, role, hospital_id, contact_number, 
                   last_login, is_active, created_at
            FROM users 
            WHERE email = %s
        """
        return execute_query(query, (email.strip().lower(),), fetch="one", conn=conn)

    def find_by_id(self, user_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve user by primary ID."""
        query = """
            SELECT id, name, email, role, hospital_id, contact_number, 
                   last_login, is_active, created_at
            FROM users 
            WHERE id = %s
        """
        return execute_query(query, (user_id,), fetch="one", conn=conn)

    def find_by_id_with_password(self, user_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve user including password hash by ID."""
        query = """
            SELECT id, name, email, password, role, hospital_id, contact_number, 
                   last_login, is_active, created_at
            FROM users 
            WHERE id = %s
        """
        return execute_query(query, (user_id,), fetch="one", conn=conn)

    def update_last_login(self, user_id: int, conn=None) -> None:
        """Update last login timestamp to current UTC time."""
        query = """
            UPDATE users 
            SET last_login = NOW() 
            WHERE id = %s
        """
        execute_query(query, (user_id,), fetch="none", conn=conn)

    def update_password(self, user_id: int, hashed_password: str, conn=None) -> None:
        """Update user password hash."""
        query = """
            UPDATE users 
            SET password = %s 
            WHERE id = %s
        """
        execute_query(query, (hashed_password, user_id), fetch="none", conn=conn)

    def update_profile(self, user_id: int, name: str, contact_number: str, conn=None) -> None:
        """Update user contact number and name."""
        query = """
            UPDATE users 
            SET name = %s, contact_number = %s 
            WHERE id = %s
        """
        execute_query(query, (name.strip(), contact_number.strip() if contact_number else None, user_id), fetch="none", conn=conn)

    def create_user(self, name: str, email: str, hashed_password: str, role: str, 
                    hospital_id: Optional[int] = None, contact_number: Optional[str] = None, conn=None) -> int:
        """Insert a new user record and return the generated ID."""
        query = """
            INSERT INTO users (name, email, password, role, hospital_id, contact_number, is_active)
            VALUES (%s, %s, %s, %s, %s, %s, TRUE)
        """
        cursor = execute_query(query, (name.strip(), email.strip().lower(), hashed_password, role, hospital_id, contact_number), fetch="cursor", conn=conn)
        user_id = cursor.lastrowid
        cursor.close()
        return user_id

    def find_hospital_by_id(self, hospital_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve hospital facility details by ID."""
        query = """
            SELECT hospital_id, hospital_name, location, contact_phone, contact_email, is_active, created_at
            FROM hospitals 
            WHERE hospital_id = %s
        """
        return execute_query(query, (hospital_id,), fetch="one", conn=conn)


class AuthAuditRepository:
    """Data access repository for recording security and authentication audit events."""

    def record_audit(self, user_id: Optional[int], action: str, entity_type: str, 
                     entity_id: Optional[str] = None, ip_address: Optional[str] = None, 
                     user_agent: Optional[str] = None, before_state: Optional[str] = None, 
                     after_state: Optional[str] = None, conn=None) -> None:
        """Append an immutable audit log record and commit immediately."""
        from backend.core.database import get_db
        query = """
            INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address, user_agent, before_state, after_state)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """
        execute_query(query, (user_id, action, entity_type, entity_id, ip_address, user_agent, before_state, after_state), fetch="none", conn=conn)
        # Commit audit log immediately so failed authentication / error audits are preserved
        if conn is None:
            try:
                get_db().commit()
            except Exception:
                pass
