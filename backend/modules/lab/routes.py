"""
Life Link - Laboratory & TTI Testing REST API Blueprint
Defines canonical /api/v1/lab/ endpoints.
Enforces Admin and Staff RBAC boundaries.
Controllers contain ZERO raw SQL and do not manage transactions.
"""

from flask import Blueprint, request, jsonify, g

from backend.core.decorators import require_roles
from backend.core.pagination import get_pagination_params, build_paginated_response
from backend.core.errors import ValidationError
from backend.modules.lab.services import LabTestingService

lab_bp = Blueprint("lab_v1", __name__, url_prefix="/api/v1/lab")
lab_service = LabTestingService()


@lab_bp.route("/tests", methods=["POST"])
@require_roles("Admin", "Staff")
def record_lab_test():
    """
    Record laboratory infectious disease test outcomes and trigger Quarantine Gate transition.
    JSON payload: {
        "donation_id": 1,
        "hiv_status": "Negative" | "Positive" | "Indeterminate",
        "hbv_status": "Negative" | "Positive" | "Indeterminate",
        "hcv_status": "Negative" | "Positive" | "Indeterminate",
        "syphilis_status": "Negative" | "Positive" | "Indeterminate",
        "malaria_status": "Negative" | "Positive" | "Indeterminate",
        "confirmatory_blood_group": "A+",
        "test_date": "YYYY-MM-DD HH:MM:SS" (optional),
        "remarks": "..." (optional)
    }
    """
    data = request.get_json() or {}
    donation_id = data.get("donation_id")
    hiv_status = data.get("hiv_status", "Negative")
    hbv_status = data.get("hbv_status", "Negative")
    hcv_status = data.get("hcv_status", "Negative")
    syphilis_status = data.get("syphilis_status", "Negative")
    malaria_status = data.get("malaria_status", "Negative")
    confirmatory_blood_group = data.get("confirmatory_blood_group")
    test_date = data.get("test_date")
    remarks = data.get("remarks")

    if not donation_id or not confirmatory_blood_group:
        raise ValidationError("Donation ID and confirmatory blood group are required.")

    try:
        donation_id = int(donation_id)
    except (ValueError, TypeError):
        raise ValidationError("Donation ID must be a valid integer.")

    result = lab_service.record_lab_test(
        donation_id=donation_id,
        hiv_status=hiv_status,
        hbv_status=hbv_status,
        hcv_status=hcv_status,
        syphilis_status=syphilis_status,
        malaria_status=malaria_status,
        confirmatory_blood_group=confirmatory_blood_group,
        test_date=test_date,
        remarks=remarks,
        tested_by_user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": f"Laboratory test recorded successfully. Quarantine Gate Outcome: {result['overall_tti_status']}",
        "lab_test": result["lab_test"],
        "overall_tti_status": result["overall_tti_status"],
        "child_units": result["child_units"]
    }), 201


@lab_bp.route("/tests", methods=["GET"])
@require_roles("Admin", "Staff")
def list_lab_tests():
    """List laboratory test records with optional status filter and pagination."""
    params = get_pagination_params()
    overall_tti_status = request.args.get("status")

    items, total_count = lab_service.list_lab_tests(
        overall_tti_status=overall_tti_status,
        page=params.page,
        page_size=params.page_size
    )

    return jsonify(build_paginated_response(items, total_count, params)), 200


@lab_bp.route("/tests/<int:test_id>", methods=["GET"])
@require_roles("Admin", "Staff")
def get_lab_test(test_id: int):
    """Retrieve laboratory test details by primary ID."""
    test = lab_service.get_lab_test(test_id)
    return jsonify({"lab_test": test}), 200


@lab_bp.route("/donations/<int:donation_id>/test", methods=["GET"])
@require_roles("Admin", "Staff")
def get_test_by_donation(donation_id: int):
    """Retrieve laboratory test associated with a donation specimen."""
    test = lab_service.get_by_donation(donation_id)
    if not test:
        return jsonify({"lab_test": None, "message": "No laboratory test recorded yet for this donation."}), 200
    return jsonify({"lab_test": test}), 200
