"""
Life Link - Requisitions & Allocation REST API Blueprints
Defines canonical endpoints:
- /api/v1/requests/     (hospital blood requisitions, triage & cancellation)
- /api/v1/allocations/  (deterministic FIFO allocation, dispatch & cold-chain returns)
Controllers contain ZERO raw SQL and do not manage transactions.
"""

from flask import Blueprint, request, jsonify, g

from backend.core.decorators import require_auth, require_roles
from backend.core.pagination import get_pagination_params, build_paginated_response
from backend.core.errors import ValidationError, AuthorizationError
from backend.modules.requisitions.services import RequisitionService, AllocationService

requests_bp = Blueprint("requests_v1", __name__, url_prefix="/api/v1/requests")
allocations_bp = Blueprint("allocations_v1", __name__, url_prefix="/api/v1/allocations")

req_service = RequisitionService()
alloc_service = AllocationService()


# -----------------------------------------------------------------------------
# 1. /api/v1/requests/ Endpoints
# -----------------------------------------------------------------------------

@requests_bp.route("/", methods=["POST"])
@require_roles("Admin", "Staff", "Hospital")
def create_request():
    """
    Create a new hospital blood requisition.
    Hospital users are strictly bound to their own session hospital_id.
    """
    data = request.get_json(silent=True) or {}
    
    # Server-side hospital isolation enforcement
    if g.current_user["role"] == "Hospital":
        hospital_id = g.current_user.get("hospital_id")
        if not hospital_id:
            raise AuthorizationError("Hospital account is not linked to an active hospital facility.")
    else:
        hospital_id = data.get("hospital_id")
        try:
            hospital_id = int(hospital_id) if hospital_id else None
        except (ValueError, TypeError):
            raise ValidationError("Valid Hospital ID is required.")

    blood_group = data.get("blood_group")
    if blood_group:
        blood_group = blood_group.replace(" ", "+").strip()
    component_type = data.get("component_type", "Packed Red Blood Cells")
    quantity_units = data.get("quantity_units") or data.get("quantity") or data.get("units_requested")
    urgency_level = data.get("urgency_level", "Medium")

    try:
        quantity_units = int(quantity_units)
    except (ValueError, TypeError):
        raise ValidationError("Quantity of units requested must be a valid integer.")

    req = req_service.create_request(
        hospital_id=hospital_id,
        blood_group=blood_group,
        component_type=component_type,
        quantity_units=quantity_units,
        urgency_level=urgency_level,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": "Blood requisition submitted successfully",
        "request": req
    }), 201


@requests_bp.route("/", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def list_requests():
    """List blood requisitions with server-side hospital scoping for Hospital role."""
    params = get_pagination_params()
    status = request.args.get("status")
    blood_group = request.args.get("blood_group")
    if blood_group:
        blood_group = blood_group.replace(" ", "+").strip()
    urgency_level = request.args.get("urgency_level")
    hospital_id = request.args.get("hospital_id", type=int)

    items, total_count = req_service.list_requests(
        requesting_user=g.current_user,
        hospital_id=hospital_id,
        status=status,
        blood_group=blood_group,
        urgency_level=urgency_level,
        page=params.page,
        page_size=params.page_size
    )

    return jsonify(build_paginated_response(items, total_count, params)), 200


@requests_bp.route("/<int:request_id>", methods=["GET"])
@require_roles("Admin", "Staff", "Hospital")
def get_request(request_id: int):
    """Retrieve single blood requisition with strict server-side hospital data isolation."""
    req = req_service.get_request(request_id, requesting_user=g.current_user)
    return jsonify({"request": req}), 200


@requests_bp.route("/<int:request_id>/triage", methods=["POST"])
@require_roles("Admin", "Staff")
def triage_request(request_id: int):
    """
    Approve or reject a pending requisition.
    JSON payload: { "action": "approve" | "reject", "rejection_reason": "..." (if reject) }
    """
    data = request.get_json(silent=True) or {}
    action = data.get("action")
    rejection_reason = data.get("rejection_reason")

    if not action:
        raise ValidationError("Triage action ('approve' or 'reject') is required.")

    updated_req = req_service.triage_request(
        request_id=request_id,
        action=action.strip().lower(),
        rejection_reason=rejection_reason,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": f"Requisition #{request_id} has been {updated_req['status']}",
        "request": updated_req
    }), 200


@requests_bp.route("/<int:request_id>/cancel", methods=["POST"])
@require_roles("Admin", "Staff", "Hospital")
def cancel_request(request_id: int):
    """Cancel an unallocated requisition."""
    cancelled_req = req_service.cancel_request(
        request_id=request_id,
        requesting_user=g.current_user,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": f"Requisition #{request_id} cancelled successfully",
        "request": cancelled_req
    }), 200


# -----------------------------------------------------------------------------
# 2. /api/v1/allocations/ Endpoints
# -----------------------------------------------------------------------------

@allocations_bp.route("/requests/<int:request_id>/allocate", methods=["POST"])
@require_roles("Admin", "Staff")
def allocate_request(request_id: int):
    """
    Trigger deterministic FIFO physical blood unit allocation for an Approved requisition.
    Locks request then candidate units; commits or raises 409 InsufficientStockError.
    """
    data = request.get_json(silent=True) or {}
    bank_id = data.get("bank_id", 1)

    result = alloc_service.allocate_request(
        request_id=request_id,
        bank_id=bank_id,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": f"Successfully allocated {result['quantity_allocated']} unit(s) via deterministic FIFO",
        "result": result
    }), 200


@allocations_bp.route("/requests/<int:request_id>/dispatch", methods=["POST"])
@require_roles("Admin", "Staff")
def dispatch_request(request_id: int):
    """
    Dispatch allocated units for a requisition.
    Transitions units and allocations: Reserved -> Issued.
    JSON payload: { "courier_name": "...", "tracking_number": "..." }
    """
    data = request.get_json(silent=True) or {}
    courier_name = data.get("courier_name")
    tracking_number = data.get("tracking_number")

    result = alloc_service.dispatch_request(
        request_id=request_id,
        courier_name=courier_name,
        tracking_number=tracking_number,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": f"Requisition #{request_id} successfully dispatched ({result['dispatched_units']} units issued)",
        "result": result
    }), 200


@allocations_bp.route("/returns/evaluate", methods=["POST"])
@require_roles("Admin", "Staff")
def evaluate_return():
    """
    Evaluate hospital cold-chain return of an Issued blood unit.
    JSON payload: {
        "unit_id": int,
        "request_id": int,
        "minutes_since_issue": int,
        "seal_intact": bool,
        "packaging_unopened": bool,
        "temperature_celsius": float,
        "evaluation_notes": str (optional)
    }
    """
    data = request.get_json(silent=True) or {}
    unit_id = data.get("unit_id")
    request_id = data.get("request_id")
    minutes_since_issue = data.get("minutes_since_issue")
    seal_intact = data.get("seal_intact")
    packaging_unopened = data.get("packaging_unopened")
    temperature_celsius = data.get("temperature_celsius")
    evaluation_notes = data.get("evaluation_notes")

    if unit_id is None or request_id is None or minutes_since_issue is None or temperature_celsius is None:
        raise ValidationError("unit_id, request_id, minutes_since_issue, and temperature_celsius are required.")

    try:
        unit_id = int(unit_id)
        request_id = int(request_id)
        minutes_since_issue = int(minutes_since_issue)
        temperature_celsius = float(temperature_celsius)
        seal_intact = bool(seal_intact)
        packaging_unopened = bool(packaging_unopened)
    except (ValueError, TypeError):
        raise ValidationError("Invalid numeric or boolean values for cold-chain evaluation.")

    result = alloc_service.evaluate_cold_chain_return(
        unit_id=unit_id,
        request_id=request_id,
        minutes_since_issue=minutes_since_issue,
        seal_intact=seal_intact,
        packaging_unopened=packaging_unopened,
        temperature_celsius=temperature_celsius,
        evaluation_notes=evaluation_notes,
        user_id=g.current_user["id"],
        ip_address=request.remote_addr,
        user_agent=request.headers.get("User-Agent")
    )

    return jsonify({
        "message": f"Cold-chain return evaluated. Decision: {result['decision']}",
        "result": result
    }), 200
