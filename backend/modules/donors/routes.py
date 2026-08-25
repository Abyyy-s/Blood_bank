"""
Life Link - Donor Management REST API Blueprint
Defines canonical /api/v1/donors/ endpoints.
Enforces Admin and Staff RBAC boundaries on all routes.
Controllers contain ZERO raw SQL and do not manage transactions.
"""

from flask import Blueprint, request, jsonify, g

from backend.core.decorators import require_auth, require_roles
from backend.core.pagination import get_pagination_params, build_paginated_response
from backend.core.errors import ValidationError
from backend.modules.donors.services import DonorService

donors_bp = Blueprint("donors_v1", __name__, url_prefix="/api/v1/donors")
donor_service = DonorService()


@donors_bp.route("/", methods=["GET"])
@require_roles("Admin", "Staff")
def list_donors():
    """
    List registered donors with search, blood group filtering, and pagination.
    Query params: search, blood_group, is_active, page, page_size
    """
    params = get_pagination_params()
    search = request.args.get("search")
    blood_group = request.args.get("blood_group")
    if blood_group:
        blood_group = blood_group.replace(" ", "+").strip()
    is_active_raw = request.args.get("is_active")

    is_active = None
    if is_active_raw is not None:
        is_active = is_active_raw.lower() in ("true", "1", "yes")

    items, total_count = donor_service.list_donors(
        search=search,
        blood_group=blood_group,
        is_active=is_active,
        page=params.page,
        page_size=params.page_size
    )

    return jsonify(build_paginated_response(items, total_count, params)), 200


@donors_bp.route("/", methods=["POST"])
@require_roles("Admin", "Staff")
def register_donor():
    """
    Register a new blood donor.
    JSON payload: { "name", "age", "gender", "blood_group", "phone", "email", "address", "city", "donor_type" }
    """
    data = request.get_json() or {}
    name = data.get("name")
    age = data.get("age")
    gender = data.get("gender")
    blood_group = data.get("blood_group")
    phone = data.get("phone") or data.get("contact")  # Support both canonical and legacy key
    email = data.get("email")
    address = data.get("address")
    city = data.get("city")
    donor_type = data.get("donor_type", "Voluntary")

    try:
        age = int(age)
    except (ValueError, TypeError):
        raise ValidationError("Age must be a valid integer between 18 and 65.")

    donor = donor_service.register_donor(
        name=name, age=age, gender=gender, blood_group=blood_group,
        phone=phone, email=email, address=address, city=city, donor_type=donor_type,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": "Donor registered successfully",
        "donor": donor
    }), 201


@donors_bp.route("/<int:donor_id>", methods=["GET"])
@require_roles("Admin", "Staff")
def get_donor(donor_id: int):
    """Retrieve donor by ID with eligibility status."""
    donor = donor_service.get_donor(donor_id)
    return jsonify({"donor": donor}), 200


@donors_bp.route("/<int:donor_id>", methods=["PUT"])
@require_roles("Admin", "Staff")
def update_donor(donor_id: int):
    """Update donor demographics and contact details."""
    data = request.get_json() or {}
    name = data.get("name")
    age = data.get("age")
    gender = data.get("gender")
    blood_group = data.get("blood_group")
    phone = data.get("phone") or data.get("contact")
    email = data.get("email")
    address = data.get("address")
    city = data.get("city")
    donor_type = data.get("donor_type")

    try:
        age = int(age)
    except (ValueError, TypeError):
        raise ValidationError("Age must be a valid integer between 18 and 65.")

    updated_donor = donor_service.update_donor(
        donor_id=donor_id, name=name, age=age, gender=gender,
        blood_group=blood_group, phone=phone, email=email,
        address=address, city=city, donor_type=donor_type,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": "Donor updated successfully",
        "donor": updated_donor
    }), 200


@donors_bp.route("/<int:donor_id>", methods=["DELETE"])
@require_roles("Admin", "Staff")
def deactivate_donor(donor_id: int):
    """Soft-deactivate a donor (preserves all historical clinical records)."""
    donor_service.deactivate_donor(
        donor_id=donor_id,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )
    return jsonify({"message": f"Donor {donor_id} deactivated successfully"}), 200


@donors_bp.route("/<int:donor_id>/screenings", methods=["POST"])
@require_roles("Admin", "Staff")
def record_screening(donor_id: int):
    """
    Record a clinical health screening for a donor.
    JSON payload: { "hemoglobin_level", "screening_date", "bp", "weight", "pulse", "temperature_celsius", "disease_detected" }
    """
    data = request.get_json() or {}
    hemoglobin_level = data.get("hemoglobin_level")
    screening_date = data.get("screening_date") or data.get("date")
    bp = data.get("bp") or data.get("blood_pressure")
    weight = data.get("weight")
    pulse = data.get("pulse")
    temperature_celsius = data.get("temperature_celsius") or data.get("temp")
    disease_detected = data.get("disease_detected", "None")

    if hemoglobin_level is None or not screening_date or not bp or weight is None:
        raise ValidationError("Hemoglobin level, screening date, blood pressure, and weight are required.")

    try:
        hemoglobin_level = float(hemoglobin_level)
        weight = float(weight)
        pulse = int(pulse) if pulse is not None else None
        temperature_celsius = float(temperature_celsius) if temperature_celsius is not None else None
    except (ValueError, TypeError):
        raise ValidationError("Invalid numeric values for vitals.")

    screening = donor_service.record_health_screening(
        donor_id=donor_id,
        hemoglobin_level=hemoglobin_level,
        screening_date=screening_date,
        bp=bp,
        weight=weight,
        pulse=pulse,
        temperature_celsius=temperature_celsius,
        disease_detected=disease_detected,
        screened_by_user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": "Health screening recorded successfully",
        "screening": screening
    }), 201


@donors_bp.route("/<int:donor_id>/screenings", methods=["GET"])
@require_roles("Admin", "Staff")
def list_screenings(donor_id: int):
    """List historical health screenings for a donor."""
    screenings = donor_service.list_screenings(donor_id)
    return jsonify({"screenings": screenings}), 200


@donors_bp.route("/<int:donor_id>/deferrals", methods=["POST"])
@require_roles("Admin", "Staff")
def record_deferral(donor_id: int):
    """
    Record an explicit donor deferral.
    JSON payload: { "deferral_type", "reason", "start_date", "end_date" }
    """
    data = request.get_json() or {}
    deferral_type = data.get("deferral_type")
    reason = data.get("reason")
    start_date = data.get("start_date")
    end_date = data.get("end_date")

    if not deferral_type or not reason or not start_date:
        raise ValidationError("Deferral type, reason, and start date are required.")

    deferral = donor_service.record_deferral(
        donor_id=donor_id,
        deferral_type=deferral_type,
        reason=reason,
        start_date=start_date,
        end_date=end_date,
        created_by_user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": "Donor deferral recorded successfully",
        "deferral": deferral
    }), 201


@donors_bp.route("/<int:donor_id>/deferrals", methods=["GET"])
@require_roles("Admin", "Staff")
def list_deferrals(donor_id: int):
    """List historical deferral records for a donor."""
    deferrals = donor_service.list_deferrals(donor_id)
    return jsonify({"deferrals": deferrals}), 200


@donors_bp.route("/<int:donor_id>/eligibility", methods=["GET"])
@require_roles("Admin", "Staff")
def check_eligibility(donor_id: int):
    """Check multi-criteria donation eligibility for a donor on a target date."""
    target_date = request.args.get("target_date")
    collection_type = request.args.get("collection_type", "Whole Blood")

    eligibility = donor_service.check_eligibility(
        donor_id=donor_id,
        target_date=target_date,
        proposed_collection_type=collection_type
    )

    return jsonify({"eligibility": eligibility}), 200
