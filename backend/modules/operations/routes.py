"""
Life Link - Operations, Governance & Reporting REST API Blueprints
Defines canonical endpoints:
- /api/v1/audit/          (immutable append-only audit trail query endpoints)
- /api/v1/notifications/  (scoped user notifications & per-user read states)
- /api/v1/reports/        (operational reporting and KPI dashboards)
Controllers contain ZERO raw SQL and do not manage transactions.
"""

from flask import Blueprint, request, jsonify, g

from backend.core.decorators import require_roles
from backend.core.pagination import get_pagination_params, build_paginated_response
from backend.core.errors import ValidationError
from backend.modules.operations.services import (
    AuditService, NotificationService, ReportingService
)

audit_bp = Blueprint("audit_v1", __name__, url_prefix="/api/v1/audit")
notifications_bp = Blueprint("notifications_v1", __name__, url_prefix="/api/v1/notifications")
reports_bp = Blueprint("reports_v1", __name__, url_prefix="/api/v1/reports")

audit_service = AuditService()
notification_service = NotificationService()
reporting_service = ReportingService()


# -----------------------------------------------------------------------------
# 1. /api/v1/audit/ Endpoints
# -----------------------------------------------------------------------------

@audit_bp.route("/", methods=["GET"])
@require_roles("Admin", "Staff")
def list_audit_logs():
    """List immutable audit log events with multi-criteria filtering and pagination."""
    params = get_pagination_params()
    user_id = request.args.get("user_id", type=int)
    action = request.args.get("action")
    entity_type = request.args.get("entity_type")
    entity_id = request.args.get("entity_id")
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")

    items, total_count = audit_service.list_audit_logs(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        start_date=start_date,
        end_date=end_date,
        page=params.page,
        page_size=params.page_size
    )

    return jsonify(build_paginated_response(items, total_count, params)), 200


@audit_bp.route("/<int:log_id>", methods=["GET"])
@require_roles("Admin", "Staff")
def get_audit_log(log_id: int):
    """Retrieve single audit log event details."""
    log = audit_service.get_audit_log(log_id)
    return jsonify({"audit_log": log}), 200


# -----------------------------------------------------------------------------
# 2. /api/v1/notifications/ Endpoints
# -----------------------------------------------------------------------------

@notifications_bp.route("/", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def list_notifications():
    """List notifications scoped strictly to the current authenticated user."""
    params = get_pagination_params()
    is_read_raw = request.args.get("is_read")
    is_read = None
    if is_read_raw is not None:
        is_read = is_read_raw.lower() in ("true", "1", "yes")

    items, total_count = notification_service.list_user_notifications(
        user=g.current_user,
        is_read=is_read,
        page=params.page,
        page_size=params.page_size
    )

    return jsonify(build_paginated_response(items, total_count, params)), 200


@notifications_bp.route("/unread-count", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def get_unread_count():
    """Retrieve total count of unread scoped notifications for the authenticated user."""
    count = notification_service.get_unread_count(g.current_user)
    return jsonify({"unread_count": count}), 200


@notifications_bp.route("/<int:notification_id>/read", methods=["POST"])
@require_roles("Admin", "Staff", "Hospital")
def mark_notification_read(notification_id: int):
    """Mark a notification as read specifically for the current authenticated user."""
    result = notification_service.mark_as_read(notification_id, g.current_user)
    return jsonify({
        "message": "Notification marked as read",
        "result": result
    }), 200


@notifications_bp.route("/read-all", methods=["POST"])
@require_roles("Admin", "Staff", "Hospital")
def mark_all_notifications_read():
    """Bulk mark all visible scoped notifications as read for current user."""
    count = notification_service.mark_all_as_read(g.current_user)
    return jsonify({
        "message": f"Successfully marked {count} notification(s) as read",
        "marked_count": count
    }), 200


@notifications_bp.route("/", methods=["POST"])
@require_roles("Admin", "Staff")
def create_notification():
    """Broadcast or target a new scoped notification (Staff/Admin only)."""
    data = request.get_json(silent=True) or {}
    scope = data.get("scope", "Role")
    title = data.get("title")
    message = data.get("message")
    target_role = data.get("target_role")
    hospital_id = data.get("hospital_id")
    target_user_id = data.get("target_user_id")

    if hospital_id is not None:
        try:
            hospital_id = int(hospital_id)
        except (ValueError, TypeError):
            raise ValidationError("Invalid hospital_id.")

    if target_user_id is not None:
        try:
            target_user_id = int(target_user_id)
        except (ValueError, TypeError):
            raise ValidationError("Invalid target_user_id.")

    notif = notification_service.create_notification(
        scope=scope,
        title=title,
        message=message,
        target_role=target_role,
        hospital_id=hospital_id,
        target_user_id=target_user_id,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": "Notification created successfully",
        "notification": notif
    }), 201


# -----------------------------------------------------------------------------
# 3. /api/v1/reports/ Endpoints
# -----------------------------------------------------------------------------

@reports_bp.route("/inventory", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def get_inventory_report():
    """Retrieve aggregate inventory stock metrics, expiry risks, and discard summaries."""
    bank_id = request.args.get("bank_id", type=int)
    report = reporting_service.get_inventory_report(bank_id=bank_id)
    return jsonify({"inventory_report": report}), 200


@reports_bp.route("/donors", methods=["GET"])
@require_roles("Admin", "Staff")
def get_donor_report():
    """Retrieve donor registration metrics, active deferrals, and donation frequency."""
    report = reporting_service.get_donor_report()
    return jsonify({"donor_report": report}), 200


@reports_bp.route("/requisitions", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def get_requisition_report():
    """Retrieve requisition lifecycle breakdown and urgency distributions."""
    hospital_id = g.current_user.get("hospital_id") if g.current_user["role"] == "Hospital" else request.args.get("hospital_id", type=int)
    report = reporting_service.get_requisition_report(hospital_id=hospital_id)
    return jsonify({"requisition_report": report}), 200


@reports_bp.route("/dashboard", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def get_dashboard_summary():
    """Retrieve executive operational dashboard summary tailored by user role."""
    bank_id = request.args.get("bank_id", type=int)
    dashboard = reporting_service.get_dashboard_summary(requesting_user=g.current_user, bank_id=bank_id)
    return jsonify({"dashboard": dashboard}), 200
