"""
Life Link - IAM & Authentication Domain Service
Coordinates user authentication, session state, password management, profile updates,
and security audit logging. Owns database transaction boundaries.
"""

import json
from typing import Dict, Any, Optional

from backend.core.database import transactional
from backend.core.errors import (
    AuthenticationError, AuthorizationError, ValidationError, NotFoundError
)
from backend.core.security import verify_password, hash_password
from backend.modules.auth.repositories import UserRepository, AuthAuditRepository


class AuthService:
    """Domain service for identity and access management."""

    def __init__(self, user_repo: Optional[UserRepository] = None, 
                 audit_repo: Optional[AuthAuditRepository] = None):
        self.user_repo = user_repo or UserRepository()
        self.audit_repo = audit_repo or AuthAuditRepository()

    @transactional
    def authenticate(self, email: str, password: str, requested_role: Optional[str] = None,
                     ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Dict[str, Any]:
        """
        Authenticate user credentials, verify role, update login timestamp,
        and write an immutable audit log record.
        """
        if not email or not password:
            raise ValidationError("Email and password are required.")

        normalized_email = email.strip().lower()
        user = self.user_repo.find_by_email(normalized_email)

        if not user:
            self.audit_repo.record_audit(
                user_id=None,
                action="LOGIN_FAILED",
                entity_type="users",
                entity_id=normalized_email,
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({"reason": "User not found", "attempted_email": normalized_email})
            )
            raise AuthenticationError("Invalid email or password.")

        if not user.get("is_active", True):
            self.audit_repo.record_audit(
                user_id=user["id"],
                action="LOGIN_FAILED",
                entity_type="users",
                entity_id=str(user["id"]),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({"reason": "Account is inactive"})
            )
            raise AuthenticationError("This account is inactive. Please contact an administrator.")

        # Verify password hash
        if not verify_password(password, user["password"]):
            self.audit_repo.record_audit(
                user_id=user["id"],
                action="LOGIN_FAILED",
                entity_type="users",
                entity_id=str(user["id"]),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({"reason": "Incorrect password"})
            )
            raise AuthenticationError("Invalid email or password.")

        # If role was explicitly specified in request (e.g. portal role dropdown)
        if requested_role and user.get("role") != requested_role:
            self.audit_repo.record_audit(
                user_id=user["id"],
                action="LOGIN_FAILED",
                entity_type="users",
                entity_id=str(user["id"]),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({"reason": "Role mismatch", "expected": requested_role, "actual": user.get("role")})
            )
            raise AuthorizationError(f"Account role '{user.get('role')}' does not match requested role '{requested_role}'.")

        # Update last login timestamp
        self.user_repo.update_last_login(user["id"])

        # Record successful login audit event
        self.audit_repo.record_audit(
            user_id=user["id"],
            action="LOGIN_SUCCESS",
            entity_type="users",
            entity_id=str(user["id"]),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({"role": user.get("role"), "hospital_id": user.get("hospital_id")})
        )

        return {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "hospital_id": user.get("hospital_id"),
            "contact_number": user.get("contact_number"),
            "last_login": user.get("last_login")
        }

    def get_profile(self, user_id: int) -> Dict[str, Any]:
        """Retrieve user profile, including joined hospital facility data if applicable."""
        user = self.user_repo.find_by_id(user_id)
        if not user:
            raise NotFoundError(f"User with ID {user_id} does not exist.")

        profile_data = {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "hospital_id": user.get("hospital_id"),
            "contact_number": user.get("contact_number"),
            "last_login": str(user["last_login"]) if user.get("last_login") else None,
            "is_active": bool(user.get("is_active", True))
        }

        # If hospital account, augment with hospital facility metadata
        if user.get("hospital_id"):
            hospital = self.user_repo.find_hospital_by_id(user["hospital_id"])
            if hospital:
                profile_data["hospital_name"] = hospital["hospital_name"]
                profile_data["location"] = hospital["location"]
                profile_data["hospital_contact_phone"] = hospital["contact_phone"]
                profile_data["hospital_contact_email"] = hospital["contact_email"]
            else:
                profile_data["hospital_name"] = "Unknown / Unlinked"

        return profile_data

    @transactional
    def update_profile(self, user_id: int, name: str, contact_number: Optional[str] = None,
                       ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Update user profile name and contact number with audit logging."""
        if not name or not name.strip():
            raise ValidationError("Full name is required.")

        user = self.user_repo.find_by_id(user_id)
        if not user:
            raise NotFoundError(f"User with ID {user_id} does not exist.")

        before_state = {
            "name": user["name"],
            "contact_number": user.get("contact_number")
        }
        after_state = {
            "name": name.strip(),
            "contact_number": contact_number.strip() if contact_number else None
        }

        self.user_repo.update_profile(user_id, name, contact_number)

        self.audit_repo.record_audit(
            user_id=user_id,
            action="PROFILE_UPDATED",
            entity_type="users",
            entity_id=str(user_id),
            ip_address=ip_address,
            user_agent=user_agent,
            before_state=json.dumps(before_state),
            after_state=json.dumps(after_state)
        )

        return self.get_profile(user_id)

    @transactional
    def change_password(self, user_id: int, current_password: str, new_password: str,
                        ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> None:
        """Verify current password and update with hashed new password."""
        if not current_password or not new_password:
            raise ValidationError("Current password and new password are required.")

        user = self.user_repo.find_by_id_with_password(user_id)
        if not user:
            raise NotFoundError(f"User with ID {user_id} does not exist.")

        if not verify_password(current_password, user["password"]):
            raise ValidationError("Current password is incorrect.")

        if len(new_password) < 6:
            raise ValidationError("New password must be at least 6 characters long.")

        if current_password == new_password:
            raise ValidationError("New password cannot be the same as the current password.")

        new_hash = hash_password(new_password)
        self.user_repo.update_password(user_id, new_hash)

        self.audit_repo.record_audit(
            user_id=user_id,
            action="PASSWORD_CHANGED",
            entity_type="users",
            entity_id=str(user_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({"status": "Password changed successfully"})
        )
