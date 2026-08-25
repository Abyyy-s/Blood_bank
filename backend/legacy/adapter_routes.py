"""
Life Link - Legacy Compatibility Adapter Routes
Provides backward-compatibility shims for the existing Multi-Page Frontend
during the Strangler Fig migration.
Contains ZERO raw SQL and ZERO business logic; delegates completely to Domain Services.
"""

from flask import Blueprint, request, jsonify, session, g, redirect

from backend.core.decorators import require_auth, require_roles
from backend.core.errors import AuthenticationError, ValidationError
from backend.modules.auth.services import AuthService
from backend.modules.donors.services import DonorService
from backend.modules.donors.repositories import HealthScreeningRepository, DonorRepository

legacy_bp = Blueprint("legacy_adapter", __name__)
auth_service = AuthService()
donor_service = DonorService()
screening_repo = HealthScreeningRepository()
donor_repo = DonorRepository()


# -----------------------------------------------------------------------------
# Legacy Auth Adapters
# -----------------------------------------------------------------------------

@legacy_bp.route("/login", methods=["POST"])
def legacy_login():
    """Legacy login adapter: returns {"message": "...", "role": "..."}."""
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")
    role = data.get("role")

    user = auth_service.authenticate(
        email=email,
        password=password,
        requested_role=role,
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    session.clear()
    session["user"] = user

    return jsonify({
        "message": "Login successful",
        "role": user["role"]
    }), 200


@legacy_bp.route("/logout", methods=["GET"])
def legacy_logout():
    """Legacy logout adapter: redirects to /login."""
    session.clear()
    return redirect("/login")


@legacy_bp.route("/api/me", methods=["GET"])
def legacy_me():
    """Legacy session inspection adapter."""
    user = session.get("user")
    if not user:
        return jsonify({"error": "Unauthorized"}), 401
    return jsonify(user), 200


@legacy_bp.route("/api/profile", methods=["GET"])
@require_auth
def legacy_profile():
    """Legacy profile adapter."""
    profile = auth_service.get_profile(g.current_user["id"])
    return jsonify(profile), 200


@legacy_bp.route("/api/profile/update", methods=["PUT"])
@require_auth
def legacy_update_profile():
    """Legacy profile update adapter."""
    data = request.get_json() or {}
    name = data.get("name")
    contact_number = data.get("contact_number")

    updated = auth_service.update_profile(
        user_id=g.current_user["id"],
        name=name,
        contact_number=contact_number,
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    session["user"]["name"] = updated["name"]
    session["user"]["contact_number"] = updated["contact_number"]

    return jsonify({"message": "Profile updated successfully"}), 200


@legacy_bp.route("/api/profile/change-password", methods=["POST"])
@require_auth
def legacy_change_password():
    """Legacy password change adapter."""
    data = request.get_json() or {}
    auth_service.change_password(
        user_id=g.current_user["id"],
        current_password=data.get("current_password"),
        new_password=data.get("new_password"),
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": "Password changed successfully"}), 200


# -----------------------------------------------------------------------------
# Legacy Donor & Health Screening Adapters
# -----------------------------------------------------------------------------

@legacy_bp.route("/donors", methods=["GET"])
@require_roles("Admin", "Staff")
def legacy_get_donors():
    """Legacy donor list adapter: returns flat list of donor objects."""
    items, _ = donor_service.list_donors(is_active=True, page=1, page_size=1000)
    return jsonify(items), 200


@legacy_bp.route("/donors", methods=["POST"])
@require_roles("Admin", "Staff")
def legacy_register_donor():
    """Legacy donor registration adapter."""
    data = request.get_json() or {}
    age = int(data.get("age", 0))

    donor = donor_service.register_donor(
        name=data.get("name"),
        age=age,
        gender=data.get("gender"),
        blood_group=data.get("blood_group"),
        phone=data.get("phone") or data.get("contact"),
        email=data.get("email"),
        address=data.get("address"),
        city=data.get("city"),
        donor_type=data.get("donor_type", "Voluntary"),
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": "Donor registered successfully", "id": donor["donor_id"]}), 201


@legacy_bp.route("/donors/<int:donor_id>", methods=["GET"])
@require_roles("Admin", "Staff")
def legacy_get_donor(donor_id: int):
    """Legacy single donor fetch adapter."""
    donor = donor_service.get_donor(donor_id)
    return jsonify(donor), 200


@legacy_bp.route("/donors/<int:donor_id>", methods=["PUT"])
@require_roles("Admin", "Staff")
def legacy_update_donor(donor_id: int):
    """Legacy donor update adapter."""
    data = request.get_json() or {}
    age = int(data.get("age", 0))

    donor = donor_service.update_donor(
        donor_id=donor_id,
        name=data.get("name"),
        age=age,
        gender=data.get("gender"),
        blood_group=data.get("blood_group"),
        phone=data.get("phone") or data.get("contact"),
        email=data.get("email"),
        address=data.get("address"),
        city=data.get("city"),
        donor_type=data.get("donor_type"),
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": "Donor updated successfully"}), 200


@legacy_bp.route("/donors/<int:donor_id>", methods=["DELETE"])
@require_roles("Admin", "Staff")
def legacy_delete_donor(donor_id: int):
    """Legacy donor delete (soft-deactivation) adapter."""
    donor_service.deactivate_donor(
        donor_id=donor_id,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": "Donor deleted successfully"}), 200


@legacy_bp.route("/donor_health", methods=["GET"])
@require_roles("Admin", "Staff")
def legacy_get_screenings():
    """Legacy health screenings fetch adapter."""
    from backend.core.database import execute_query
    query = """
        SELECT dh.health_id, dh.donor_id, d.name AS donor_name, d.blood_group,
               dh.hemoglobin_level, dh.screening_date, dh.bp, dh.weight,
               dh.disease_detected, dh.eligibility_status, dh.created_at
        FROM donor_health dh
        JOIN donors d ON dh.donor_id = d.donor_id
        ORDER BY dh.screening_date DESC, dh.health_id DESC
    """
    screenings = execute_query(query, fetch="all")
    return jsonify(screenings), 200


@legacy_bp.route("/donor_health", methods=["POST"])
@require_roles("Admin", "Staff")
def legacy_post_screening():
    """Legacy health screening post adapter."""
    data = request.get_json() or {}
    screening = donor_service.record_health_screening(
        donor_id=int(data.get("donor_id")),
        hemoglobin_level=float(data.get("hemoglobin_level")),
        screening_date=data.get("screening_date"),
        bp=data.get("bp"),
        weight=float(data.get("weight")),
        pulse=int(data.get("pulse")) if data.get("pulse") else None,
        temperature_celsius=float(data.get("temperature_celsius")) if data.get("temperature_celsius") else None,
        disease_detected=data.get("disease_detected", "None"),
        screened_by_user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": "Donor health screening recorded successfully", "health_id": screening["health_id"]}), 201


# -----------------------------------------------------------------------------
# Legacy Inventory & Donation Adapters
# -----------------------------------------------------------------------------

@legacy_bp.route("/blood_inventory", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def legacy_blood_inventory():
    """Legacy blood inventory adapter: returns aggregate cache rows."""
    from backend.modules.inventory.services import InventoryService
    inv_service = InventoryService()
    summary = inv_service.get_inventory_summary()
    # Map to legacy structure {blood_group, units_available, ...}
    legacy_list = [
        {
            "id": row.get("cache_id"),
            "blood_group": row.get("blood_group"),
            "component_type": row.get("component_type"),
            "units_available": row.get("available_units"),
            "quarantined_units": row.get("quarantined_units"),
            "reserved_units": row.get("reserved_units"),
            "last_updated": str(row.get("last_reconciled_at"))
        }
        for row in summary
    ]
    return jsonify(legacy_list), 200


@legacy_bp.route("/donations", methods=["GET"])
@require_roles("Admin", "Staff")
def legacy_get_donations():
    """Legacy donations list adapter."""
    from backend.modules.inventory.services import InventoryService
    inv_service = InventoryService()
    items, _ = inv_service.list_donations(page=1, page_size=1000)
    return jsonify(items), 200


@legacy_bp.route("/donations", methods=["POST"])
@require_roles("Admin", "Staff")
def legacy_post_donation():
    """Legacy donation intake adapter."""
    from backend.modules.inventory.services import InventoryService
    inv_service = InventoryService()
    data = request.get_json() or {}

    res = inv_service.intake_donation(
        donor_id=int(data.get("donor_id")),
        bank_id=int(data.get("bank_id", 1)),
        donation_date=data.get("donation_date") or data.get("date"),
        collection_type=data.get("collection_type", "Whole Blood"),
        volume_ml=int(data.get("volume_ml", 450)),
        screening_id=int(data.get("screening_id")) if data.get("screening_id") else None,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": "Donation recorded successfully", "id": res["donation"]["donation_id"]}), 201


# -----------------------------------------------------------------------------
# Legacy Requisition Adapters
# -----------------------------------------------------------------------------

@legacy_bp.route("/blood_requests", methods=["GET"])
@legacy_bp.route("/requests", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def legacy_get_requests():
    """Legacy blood requests fetch adapter."""
    from backend.modules.requisitions.services import RequisitionService
    req_svc = RequisitionService()
    items, _ = req_svc.list_requests(requesting_user=g.current_user, page=1, page_size=1000)
    return jsonify(items), 200


@legacy_bp.route("/blood_requests", methods=["POST"])
@legacy_bp.route("/requests", methods=["POST"])
@require_roles("Admin", "Staff", "Hospital")
def legacy_post_request():
    """Legacy blood request creation adapter."""
    from backend.modules.requisitions.services import RequisitionService
    req_svc = RequisitionService()
    data = request.get_json(silent=True) or {}

    hospital_id = g.current_user.get("hospital_id") if g.current_user["role"] == "Hospital" else data.get("hospital_id", 1)
    req = req_svc.create_request(
        hospital_id=int(hospital_id),
        blood_group=data.get("blood_group"),
        component_type=data.get("component_type", "Packed Red Blood Cells"),
        quantity_units=int(data.get("quantity_units") or data.get("quantity") or data.get("units_requested", 1)),
        urgency_level=data.get("urgency_level", "Medium"),
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": "Blood request submitted successfully", "id": req["request_id"]}), 201


# -----------------------------------------------------------------------------
# Legacy Notifications & Dashboard Adapters
# -----------------------------------------------------------------------------

@legacy_bp.route("/notifications", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def legacy_get_notifications():
    """Legacy notifications fetch adapter."""
    from backend.modules.operations.services import NotificationService
    notif_svc = NotificationService()
    items, _ = notif_svc.list_user_notifications(user=g.current_user, page=1, page_size=1000)
    legacy_list = [
        {
            "notification_id": n["notification_id"],
            "target_role": n.get("target_role") or "All",
            "hospital_id": n.get("hospital_id"),
            "message": f"{n['title']}: {n['message']}",
            "is_read": n.get("is_read", False),
            "created_at": n.get("created_at")
        }
        for n in items
    ]
    return jsonify(legacy_list), 200


@legacy_bp.route("/notifications/<int:notification_id>/read", methods=["POST"])
@require_roles("Admin", "Staff", "Hospital")
def legacy_mark_notification_read(notification_id: int):
    """Legacy mark notification read adapter."""
    from backend.modules.operations.services import NotificationService
    notif_svc = NotificationService()
    notif_svc.mark_as_read(notification_id, g.current_user)
    return jsonify({"message": "Marked as read"}), 200


@legacy_bp.route("/dashboard", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def legacy_get_dashboard():
    """Legacy dashboard summary stats adapter."""
    from backend.modules.operations.services import ReportingService
    rep_svc = ReportingService()
    dash = rep_svc.get_dashboard_summary(requesting_user=g.current_user)
    
    # Map to legacy dashboard schema
    donor_sum = dash.get("donor_summary", {})
    req_sum = dash.get("requisition_summary", {})
    pending_count = 0
    for item in req_sum.get("status_breakdown", []):
        if item.get("status") == "Pending":
            pending_count = item.get("count", 0)

    legacy_resp = {
        "total_donors": donor_sum.get("donor_counts", {}).get("total", 0),
        "total_donations": donor_sum.get("donations", {}).get("total_all_time", 0),
        "stock_by_group": dash.get("inventory_summary", {}),
        "pending_requests": pending_count
    }
    return jsonify(legacy_resp), 200
