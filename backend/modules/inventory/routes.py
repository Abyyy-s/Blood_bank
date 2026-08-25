"""
Life Link - Inventory, Donations & Serialized Blood Units REST API Blueprints
Defines canonical endpoints:
- /api/v1/inventory/ (cache summaries & reconciliation)
- /api/v1/donations/ (collection intake & inspection)
- /api/v1/units/     (serialized blood unit tracking)
Controllers contain ZERO raw SQL and do not manage transactions.
"""

from flask import Blueprint, request, jsonify, g

from backend.core.decorators import require_auth, require_roles
from backend.core.pagination import get_pagination_params, build_paginated_response
from backend.core.errors import ValidationError
from backend.modules.inventory.services import InventoryService

inventory_bp = Blueprint("inventory_v1", __name__, url_prefix="/api/v1/inventory")
donations_bp = Blueprint("donations_v1", __name__, url_prefix="/api/v1/donations")
blood_units_bp = Blueprint("blood_units_v1", __name__, url_prefix="/api/v1/units")

inventory_service = InventoryService()


# -----------------------------------------------------------------------------
# 1. /api/v1/inventory/ Endpoints
# -----------------------------------------------------------------------------

@inventory_bp.route("/summary", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def get_inventory_summary():
    """
    Query current aggregate inventory stock summary from inventory_cache.
    Accessible to Hospital users (read-only inventory overview) and Staff/Admin.
    """
    bank_id = request.args.get("bank_id", type=int)
    blood_group = request.args.get("blood_group")
    if blood_group:
        blood_group = blood_group.replace(" ", "+").strip()
    component_type = request.args.get("component_type")

    summary = inventory_service.get_inventory_summary(
        bank_id=bank_id,
        blood_group=blood_group,
        component_type=component_type
    )
    return jsonify({"summary": summary}), 200


@inventory_bp.route("/reconcile", methods=["POST"])
@require_roles("Admin")
def reconcile_inventory_cache():
    """Trigger complete administrative recount and cache reconciliation from physical blood_units."""
    bank_id = request.args.get("bank_id", type=int)
    inventory_service.reconcile_cache(bank_id=bank_id)
    return jsonify({"message": "Inventory cache successfully reconciled from physical units"}), 200


# -----------------------------------------------------------------------------
# 2. /api/v1/donations/ Endpoints
# -----------------------------------------------------------------------------

@donations_bp.route("/", methods=["POST"])
@require_roles("Admin", "Staff")
def intake_donation():
    """
    Intake a new donation and generate quarantined physical units.
    JSON payload: { "donor_id", "bank_id", "donation_date", "collection_type", "volume_ml", "screening_id", "derived_components" }
    """
    data = request.get_json() or {}
    donor_id = data.get("donor_id")
    bank_id = data.get("bank_id", 1)
    donation_date = data.get("donation_date") or data.get("date")
    collection_type = data.get("collection_type", "Whole Blood")
    volume_ml = data.get("volume_ml", 450)
    screening_id = data.get("screening_id")
    derived_components = data.get("derived_components")

    if not donor_id:
        raise ValidationError("Donor ID is required.")

    try:
        donor_id = int(donor_id)
        bank_id = int(bank_id)
        volume_ml = int(volume_ml)
        screening_id = int(screening_id) if screening_id is not None else None
    except (ValueError, TypeError):
        raise ValidationError("Invalid numeric identifiers or volume.")

    result = inventory_service.intake_donation(
        donor_id=donor_id,
        bank_id=bank_id,
        donation_date=donation_date,
        collection_type=collection_type,
        volume_ml=volume_ml,
        screening_id=screening_id,
        derived_components=derived_components,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": "Donation collection intake completed successfully",
        "donation": result["donation"],
        "blood_units": result["blood_units"]
    }), 201


@donations_bp.route("/", methods=["GET"])
@require_roles("Admin", "Staff")
def list_donations():
    """List historical donation collection records with pagination and filters."""
    params = get_pagination_params()
    bank_id = request.args.get("bank_id", type=int)
    donor_id = request.args.get("donor_id", type=int)
    blood_group = request.args.get("blood_group")
    if blood_group:
        blood_group = blood_group.replace(" ", "+").strip()

    items, total_count = inventory_service.list_donations(
        bank_id=bank_id,
        donor_id=donor_id,
        blood_group=blood_group,
        page=params.page,
        page_size=params.page_size
    )

    return jsonify(build_paginated_response(items, total_count, params)), 200


@donations_bp.route("/<int:donation_id>", methods=["GET"])
@require_roles("Admin", "Staff")
def get_donation(donation_id: int):
    """Retrieve donation collection intake details and child blood units."""
    donation = inventory_service.get_donation(donation_id)
    return jsonify({"donation": donation}), 200


# -----------------------------------------------------------------------------
# 3. /api/v1/units/ Endpoints
# -----------------------------------------------------------------------------

@blood_units_bp.route("/", methods=["GET"])
@require_roles("Admin", "Staff")
def list_blood_units():
    """
    List physical serialized blood units with multi-criteria filtering and pagination.
    Restricted to Staff and Admin (Hospital users cannot access serialized unit operations).
    """
    params = get_pagination_params()
    bank_id = request.args.get("bank_id", type=int)
    blood_group = request.args.get("blood_group")
    if blood_group:
        blood_group = blood_group.replace(" ", "+").strip()
    component_type = request.args.get("component_type")
    status = request.args.get("status")

    items, total_count = inventory_service.list_blood_units(
        bank_id=bank_id,
        blood_group=blood_group,
        component_type=component_type,
        status=status,
        page=params.page,
        page_size=params.page_size
    )

    return jsonify(build_paginated_response(items, total_count, params)), 200


@blood_units_bp.route("/<string:unit_identifier>", methods=["GET"])
@require_roles("Admin", "Staff")
def get_blood_unit(unit_identifier: str):
    """Retrieve physical blood unit by primary ID or unique unit barcode."""
    unit = inventory_service.get_blood_unit(unit_identifier)
    return jsonify({"unit": unit}), 200
