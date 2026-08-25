"""
Life Link - Operations & Governance Domain Services
Implements business logic for Immutable Audit Querying, Scoped Notifications, and Real-time KPI Reporting.
Owns database transaction boundaries where applicable.
"""

import json
from typing import Dict, Any, Optional, List, Tuple

from backend.core.database import transactional
from backend.core.errors import ValidationError, NotFoundError, AuthorizationError
from backend.modules.operations.repositories import (
    AuditLogRepository, ScopedNotificationRepository, ReportingRepository
)
from backend.modules.auth.repositories import AuthAuditRepository


class AuditService:
    """Domain service for querying and exporting the immutable append-only audit trail."""

    def __init__(self, audit_repo: Optional[AuditLogRepository] = None):
        self.audit_repo = audit_repo or AuditLogRepository()

    def list_audit_logs(self, user_id: Optional[int] = None,
                        action: Optional[str] = None,
                        entity_type: Optional[str] = None,
                        entity_id: Optional[str] = None,
                        start_date: Optional[str] = None,
                        end_date: Optional[str] = None,
                        page: int = 1,
                        page_size: int = 20) -> Tuple[List[Dict[str, Any]], int]:
        """List audit events with multi-criteria filtering and pagination."""
        return self.audit_repo.list_logs(
            user_id=user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            start_date=start_date,
            end_date=end_date,
            page=page,
            page_size=page_size
        )

    def get_audit_log(self, log_id: int) -> Dict[str, Any]:
        """Retrieve single audit log event by ID."""
        log = self.audit_repo.get_by_id(log_id)
        if not log:
            raise NotFoundError(f"Audit log event with ID {log_id} does not exist.")
        return log


class NotificationService:
    """Domain service for scoped notification delivery and per-user read states."""

    def __init__(self, notif_repo: Optional[ScopedNotificationRepository] = None,
                 audit_repo: Optional[AuthAuditRepository] = None):
        self.notif_repo = notif_repo or ScopedNotificationRepository()
        self.audit_repo = audit_repo or AuthAuditRepository()

    def list_user_notifications(self, user: Dict[str, Any],
                                is_read: Optional[bool] = None,
                                page: int = 1,
                                page_size: int = 20) -> Tuple[List[Dict[str, Any]], int]:
        """List notifications scoped strictly to the current authenticated user."""
        return self.notif_repo.list_for_user(
            user_id=user["id"],
            role=user["role"],
            hospital_id=user.get("hospital_id"),
            is_read=is_read,
            page=page,
            page_size=page_size
        )

    def get_unread_count(self, user: Dict[str, Any]) -> int:
        """Get count of unread scoped notifications for user."""
        return self.notif_repo.count_unread_for_user(
            user_id=user["id"],
            role=user["role"],
            hospital_id=user.get("hospital_id")
        )

    @transactional
    def mark_as_read(self, notification_id: int, user: Dict[str, Any]) -> Dict[str, Any]:
        """
        Mark a notification as read specifically for the authenticated user.
        Enforces server-side recipient authorization checks.
        """
        notif = self.notif_repo.get_by_id(notification_id)
        if not notif:
            raise NotFoundError(f"Notification with ID {notification_id} does not exist.")

        # Recipient scope authorization verification
        user_role = user["role"]
        user_hosp = user.get("hospital_id")
        user_id = user["id"]

        is_authorized = False
        scope = notif["scope"]

        if scope == "System":
            is_authorized = True
        elif scope == "Role" and (notif["target_role"] in (user_role, "All")):
            is_authorized = True
        elif scope == "Hospital" and user_hosp and (notif["hospital_id"] == user_hosp):
            is_authorized = True
        elif scope == "User" and (notif["target_user_id"] == user_id):
            is_authorized = True

        if not is_authorized:
            raise AuthorizationError("Access forbidden: You are not an authorized recipient of this notification.")

        self.notif_repo.mark_as_read(notification_id, user_id)
        return {"notification_id": notification_id, "is_read": True}

    @transactional
    def mark_all_as_read(self, user: Dict[str, Any]) -> int:
        """Mark all unread scoped notifications as read for current user."""
        return self.notif_repo.mark_all_as_read(
            user_id=user["id"],
            role=user["role"],
            hospital_id=user.get("hospital_id")
        )

    @transactional
    def create_notification(self, scope: str, title: str, message: str,
                            target_role: Optional[str] = None,
                            hospital_id: Optional[int] = None,
                            target_user_id: Optional[int] = None,
                            user_id: Optional[int] = None,
                            ip_address: Optional[str] = None,
                            user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Create a new scoped notification (Staff/Admin only)."""
        valid_scopes = {"System", "Role", "Hospital", "User"}
        if scope not in valid_scopes:
            raise ValidationError(f"Invalid notification scope '{scope}'. Must be one of {valid_scopes}.")

        if not title or not title.strip():
            raise ValidationError("Notification title is required.")
        if not message or not message.strip():
            raise ValidationError("Notification message is required.")

        notif_id = self.notif_repo.create(
            scope=scope,
            title=title.strip(),
            message=message.strip(),
            target_role=target_role,
            hospital_id=hospital_id,
            target_user_id=target_user_id
        )

        self.audit_repo.record_audit(
            user_id=user_id,
            action="NOTIFICATION_CREATED",
            entity_type="notifications",
            entity_id=str(notif_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "notification_id": notif_id, "scope": scope,
                "target_role": target_role, "hospital_id": hospital_id,
                "target_user_id": target_user_id, "title": title.strip()
            })
        )

        return self.notif_repo.get_by_id(notif_id)


class ReportingService:
    """Domain service for read-only aggregation operational reports and KPI dashboards."""

    def __init__(self, reporting_repo: Optional[ReportingRepository] = None):
        self.reporting_repo = reporting_repo or ReportingRepository()

    def get_inventory_report(self, bank_id: Optional[int] = None) -> Dict[str, Any]:
        """Aggregate real-time physical inventory status and expiry risks."""
        return self.reporting_repo.get_inventory_kpis(bank_id=bank_id)

    def get_donor_report(self) -> Dict[str, Any]:
        """Aggregate donor demographic metrics, deferral distribution, and donation velocity."""
        return self.reporting_repo.get_donor_kpis()

    def get_requisition_report(self, hospital_id: Optional[int] = None) -> Dict[str, Any]:
        """Aggregate requisition volumes, urgency breakdowns, and fulfillment states."""
        return self.reporting_repo.get_requisition_kpis(hospital_id=hospital_id)

    def get_dashboard_summary(self, requesting_user: Dict[str, Any], bank_id: Optional[int] = None) -> Dict[str, Any]:
        """
        Generate role-aware operational executive dashboard summary:
        - Hospital role: Scoped to their hospital's requisition activity and read-only inventory overview.
        - Staff/Admin role: Comprehensive system-wide overview.
        """
        user_role = requesting_user["role"]
        hospital_id = requesting_user.get("hospital_id") if user_role == "Hospital" else None

        inventory = self.reporting_repo.get_inventory_kpis(bank_id=bank_id)
        requisitions = self.reporting_repo.get_requisition_kpis(hospital_id=hospital_id)

        response = {
            "inventory_summary": {
                "total_available": inventory["total_available"],
                "total_reserved": inventory["total_reserved"],
                "total_quarantined": inventory["total_quarantined"]
            },
            "requisition_summary": requisitions
        }

        # Donors metrics included for Staff and Admin only
        if user_role in ("Admin", "Staff"):
            response["donor_summary"] = self.reporting_repo.get_donor_kpis()
            response["expiring_soon_7d"] = inventory["expiring_soon_7d"]
            response["discard_reasons"] = inventory["discard_reasons"]

        return response
