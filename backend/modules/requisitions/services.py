"""
Life Link - Requisitions, Allocation & Cold-Chain Domain Service
Implements business rules for hospital blood requests, deterministic FIFO allocation locks,
dispatch lifecycle, and cold-chain return evaluations.
Owns database transaction boundaries.
"""

import json
from datetime import datetime, date
from typing import Dict, Any, Optional, List, Tuple

from backend.core.database import transactional, execute_query
from backend.core.errors import (
    ValidationError, NotFoundError, InsufficientStockError,
    AuthorizationError, ConflictError
)
from backend.modules.requisitions.repositories import (
    RequisitionRepository, AllocationRepository, ReturnRecordRepository, NotificationRepository
)
from backend.modules.inventory.repositories import (
    BloodUnitRepository, InventoryCacheRepository
)
from backend.modules.auth.repositories import UserRepository, AuthAuditRepository


VALID_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
VALID_COMPONENT_TYPES = {
    "Whole Blood", "Packed Red Blood Cells", "Fresh Frozen Plasma",
    "Platelets", "Cryoprecipitate"
}
VALID_URGENCY_LEVELS = {"Low", "Medium", "High", "Critical"}


class RequisitionService:
    """Domain service for managing hospital blood requisitions lifecycle and triage."""

    def __init__(self, req_repo: Optional[RequisitionRepository] = None,
                 alloc_repo: Optional[AllocationRepository] = None,
                 return_repo: Optional[ReturnRecordRepository] = None,
                 notif_repo: Optional[NotificationRepository] = None,
                 user_repo: Optional[UserRepository] = None,
                 audit_repo: Optional[AuthAuditRepository] = None):
        self.req_repo = req_repo or RequisitionRepository()
        self.alloc_repo = alloc_repo or AllocationRepository()
        self.return_repo = return_repo or ReturnRecordRepository()
        self.notif_repo = notif_repo or NotificationRepository()
        self.user_repo = user_repo or UserRepository()
        self.audit_repo = audit_repo or AuthAuditRepository()

    @transactional
    def create_request(self, hospital_id: int, blood_group: str,
                       component_type: str, quantity_units: int,
                       urgency_level: str = "Medium",
                       user_id: Optional[int] = None,
                       ip_address: Optional[str] = None,
                       user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Validate and create a new hospital blood requisition."""
        if not hospital_id or not isinstance(hospital_id, int):
            raise ValidationError("A valid Hospital ID is required.")

        hospital = self.user_repo.find_hospital_by_id(hospital_id)
        if not hospital:
            raise NotFoundError(f"Hospital facility with ID {hospital_id} does not exist.")
        if not hospital.get("is_active", True):
            raise ValidationError("Hospital facility is currently inactive.")

        if blood_group not in VALID_BLOOD_GROUPS:
            raise ValidationError(f"Invalid blood group '{blood_group}'.")
        if component_type not in VALID_COMPONENT_TYPES:
            raise ValidationError(f"Invalid component type '{component_type}'.")
        if not isinstance(quantity_units, int) or quantity_units <= 0:
            raise ValidationError("Quantity of units requested must be a positive integer.")
        if urgency_level not in VALID_URGENCY_LEVELS:
            raise ValidationError(f"Invalid urgency level '{urgency_level}'.")

        request_id = self.req_repo.create(
            hospital_id=hospital_id,
            blood_group=blood_group,
            component_type=component_type,
            quantity_units=quantity_units,
            urgency_level=urgency_level,
            requested_by_user_id=user_id
        )

        # Notify Staff
        self.notif_repo.create(
            scope="Role",
            target_role="Staff",
            title="New Blood Requisition",
            message=f"Hospital '{hospital['hospital_name']}' submitted requisition for {quantity_units} unit(s) of {blood_group} {component_type} (Urgency: {urgency_level})."
        )

        self.audit_repo.record_audit(
            user_id=user_id,
            action="REQUISITION_CREATED",
            entity_type="blood_requests",
            entity_id=str(request_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "request_id": request_id, "hospital_id": hospital_id,
                "blood_group": blood_group, "component_type": component_type,
                "quantity": quantity_units, "urgency": urgency_level
            })
        )

        return self.req_repo.get_by_id(request_id)

    def get_request(self, request_id: int, requesting_user: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Retrieve requisition details and enforce server-side hospital data isolation."""
        req = self.req_repo.get_by_id(request_id)
        if not req:
            raise NotFoundError(f"Blood requisition with ID {request_id} does not exist.")

        # Hospital isolation check
        if requesting_user and requesting_user.get("role") == "Hospital":
            if req["hospital_id"] != requesting_user.get("hospital_id"):
                raise AuthorizationError("Access forbidden: You cannot view requisitions from other hospitals.")

        # Attach allocations and returns
        allocations = self.alloc_repo.list_by_request_id(request_id)
        returns = self.return_repo.list_by_request_id(request_id)
        req["allocations"] = allocations
        req["return_records"] = returns
        return req

    def list_requests(self, requesting_user: Optional[Dict[str, Any]] = None,
                      hospital_id: Optional[int] = None, status: Optional[str] = None,
                      blood_group: Optional[str] = None, urgency_level: Optional[str] = None,
                      page: int = 1, page_size: int = 20) -> Tuple[List[Dict[str, Any]], int]:
        """List requisitions with strict hospital-scoping for Hospital users."""
        if requesting_user and requesting_user.get("role") == "Hospital":
            hospital_id = requesting_user.get("hospital_id")

        return self.req_repo.list_requests(
            hospital_id=hospital_id,
            status=status,
            blood_group=blood_group,
            urgency_level=urgency_level,
            page=page,
            page_size=page_size
        )

    @transactional
    def triage_request(self, request_id: int, action: str,
                       rejection_reason: Optional[str] = None,
                       user_id: Optional[int] = None,
                       ip_address: Optional[str] = None,
                       user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Approve or reject a pending requisition (Staff/Admin only)."""
        req = self.req_repo.get_by_id_for_update(request_id)
        if not req:
            raise NotFoundError(f"Blood requisition with ID {request_id} does not exist.")

        if req["status"] != "Pending":
            raise ValidationError(f"Requisition cannot be triaged in '{req['status']}' status. Must be 'Pending'.")

        if action == "approve":
            self.req_repo.update_status(request_id, status="Approved")
            self.notif_repo.create(
                scope="Hospital",
                hospital_id=req["hospital_id"],
                title="Requisition Approved",
                message=f"Your request #{request_id} for {req['quantity_units']} unit(s) of {req['blood_group']} {req['component_type']} has been Approved and queued for allocation."
            )
            self.audit_repo.record_audit(
                user_id=user_id, action="REQUISITION_APPROVED",
                entity_type="blood_requests", entity_id=str(request_id),
                ip_address=ip_address, user_agent=user_agent
            )
        elif action == "reject":
            if not rejection_reason or not rejection_reason.strip():
                raise ValidationError("A reason is required when rejecting a blood requisition.")
            self.req_repo.update_status(request_id, status="Rejected", rejection_reason=rejection_reason.strip())
            self.notif_repo.create(
                scope="Hospital",
                hospital_id=req["hospital_id"],
                title="Requisition Rejected",
                message=f"Your request #{request_id} was Rejected. Reason: {rejection_reason.strip()}"
            )
            self.audit_repo.record_audit(
                user_id=user_id, action="REQUISITION_REJECTED",
                entity_type="blood_requests", entity_id=str(request_id),
                ip_address=ip_address, user_agent=user_agent,
                after_state=json.dumps({"rejection_reason": rejection_reason.strip()})
            )
        else:
            raise ValidationError(f"Invalid triage action '{action}'. Must be 'approve' or 'reject'.")

        return self.req_repo.get_by_id(request_id)

    @transactional
    def cancel_request(self, request_id: int, requesting_user: Optional[Dict[str, Any]] = None,
                       user_id: Optional[int] = None, ip_address: Optional[str] = None,
                       user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Cancel an unallocated requisition."""
        req = self.req_repo.get_by_id_for_update(request_id)
        if not req:
            raise NotFoundError(f"Blood requisition with ID {request_id} does not exist.")

        if requesting_user and requesting_user.get("role") == "Hospital":
            if req["hospital_id"] != requesting_user.get("hospital_id"):
                raise AuthorizationError("Access forbidden: You cannot cancel requisitions from other hospitals.")

        if req["status"] not in ("Pending", "Approved"):
            raise ValidationError(f"Cannot cancel requisition in '{req['status']}' status. Only Pending or Approved unallocated requests can be cancelled.")

        self.req_repo.update_status(request_id, status="Cancelled")

        self.audit_repo.record_audit(
            user_id=user_id, action="REQUISITION_CANCELLED",
            entity_type="blood_requests", entity_id=str(request_id),
            ip_address=ip_address, user_agent=user_agent
        )

        return self.req_repo.get_by_id(request_id)


class AllocationService:
    """Domain service for deterministic FIFO allocation, dispatch, and cold-chain return evaluation."""

    def __init__(self, req_repo: Optional[RequisitionRepository] = None,
                 alloc_repo: Optional[AllocationRepository] = None,
                 unit_repo: Optional[BloodUnitRepository] = None,
                 cache_repo: Optional[InventoryCacheRepository] = None,
                 return_repo: Optional[ReturnRecordRepository] = None,
                 notif_repo: Optional[NotificationRepository] = None,
                 audit_repo: Optional[AuthAuditRepository] = None):
        self.req_repo = req_repo or RequisitionRepository()
        self.alloc_repo = alloc_repo or AllocationRepository()
        self.unit_repo = unit_repo or BloodUnitRepository()
        self.cache_repo = cache_repo or InventoryCacheRepository()
        self.return_repo = return_repo or ReturnRecordRepository()
        self.notif_repo = notif_repo or NotificationRepository()
        self.audit_repo = audit_repo or AuthAuditRepository()

    # -------------------------------------------------------------------------
    # 1. Deterministic FIFO Allocation
    # -------------------------------------------------------------------------

    @transactional
    def allocate_request(self, request_id: int, bank_id: int = 1,
                         user_id: Optional[int] = None,
                         ip_address: Optional[str] = None,
                         user_agent: Optional[str] = None) -> Dict[str, Any]:
        """
        Execute deterministic atomic FIFO allocation:
        1. Lock blood_requests row FOR UPDATE (Lock Hierarchy Step 1).
        2. Validate request state (Approved or Pending).
        3. Lock candidate physical units FOR UPDATE ordered by expiry_date ASC, unit_id ASC (Lock Hierarchy Step 2).
        4. Verify sufficient available stock (if insufficient -> raise 409 InsufficientStockError).
        5. Atomically transition physical units to 'Reserved'.
        6. Insert blood_request_allocations.
        7. Synchronize inventory_cache (available -= qty, reserved += qty).
        8. Update request status to 'Allocated'.
        9. Write audit events and notification.
        """
        # Step 1: Lock requisition row
        req = self.req_repo.get_by_id_for_update(request_id)
        if not req:
            raise NotFoundError(f"Blood requisition with ID {request_id} does not exist.")

        if req["status"] not in ("Approved", "Pending"):
            raise ValidationError(f"Cannot allocate requisition in '{req['status']}' status. Must be Approved.")

        requested_qty = req["quantity_units"]
        blood_group = req["blood_group"]
        component_type = req["component_type"]

        # Step 2: Lock candidate physical units strictly ordered by FIFO expiry_date ASC, unit_id ASC
        candidate_units = self.alloc_repo.lock_candidate_units(
            bank_id=bank_id,
            blood_group=blood_group,
            component_type=component_type,
            limit=requested_qty
        )

        # Step 3: Verify stock sufficiency
        if len(candidate_units) < requested_qty:
            raise InsufficientStockError(
                f"Insufficient available stock for {blood_group} {component_type}. "
                f"Requested: {requested_qty}, Available: {len(candidate_units)}."
            )

        # Step 4: Execute allocation mutations
        created_allocations = []
        for unit in candidate_units:
            unit_id = unit["unit_id"]
            # Physical unit -> Reserved
            self.unit_repo.update_status(unit_id, status="Reserved", quarantine_reason=None)
            # Requisition allocation record
            alloc_id = self.alloc_repo.create_allocation(
                request_id=request_id,
                unit_id=unit_id,
                allocated_by_user_id=user_id,
                status="Reserved"
            )
            created_allocations.append({
                "allocation_id": alloc_id, "unit_id": unit_id, "unit_number": unit["unit_number"],
                "expiry_date": str(unit["expiry_date"]), "blood_group": unit["blood_group"],
                "collection_date": str(unit["collection_date"])
            })

            self.audit_repo.record_audit(
                user_id=user_id,
                action="UNIT_RESERVED",
                entity_type="blood_units",
                entity_id=str(unit_id),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({
                    "unit_id": unit_id, "unit_number": unit["unit_number"],
                    "status": "Reserved", "request_id": request_id
                })
            )

        # Step 5: Synchronize inventory_cache counters atomically
        cache_update_query = """
            INSERT INTO inventory_cache (bank_id, blood_group, component_type, available_units, reserved_units, quarantined_units, last_reconciled_at)
            VALUES (%s, %s, %s, 0, %s, 0, NOW())
            ON DUPLICATE KEY UPDATE 
                available_units = GREATEST(0, available_units - %s),
                reserved_units = reserved_units + %s,
                last_reconciled_at = NOW()
        """
        execute_query(
            cache_update_query,
            (bank_id, blood_group, component_type, requested_qty, requested_qty, requested_qty),
            fetch="none"
        )

        # Step 6: Update request status to 'Allocated'
        self.req_repo.update_status(request_id, status="Allocated")

        # Step 7: Scoped notification to Hospital
        self.notif_repo.create(
            scope="Hospital",
            hospital_id=req["hospital_id"],
            title="Blood Units Allocated",
            message=f"Requisition #{request_id} has been allocated {requested_qty} unit(s) of {blood_group} {component_type}."
        )

        # Step 8: Audit Requisition Allocation
        self.audit_repo.record_audit(
            user_id=user_id,
            action="REQUISITION_ALLOCATED",
            entity_type="blood_requests",
            entity_id=str(request_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "request_id": request_id, "allocated_units": [a["unit_id"] for a in created_allocations]
            })
        )

        return {
            "request_id": request_id,
            "status": "Allocated",
            "quantity_allocated": len(created_allocations),
            "allocations": created_allocations
        }

    # -------------------------------------------------------------------------
    # 2. Dispatch Workflow
    # -------------------------------------------------------------------------

    @transactional
    def dispatch_request(self, request_id: int,
                         courier_name: Optional[str] = None,
                         tracking_number: Optional[str] = None,
                         user_id: Optional[int] = None,
                         ip_address: Optional[str] = None,
                         user_agent: Optional[str] = None) -> Dict[str, Any]:
        """
        Dispatch allocated blood units:
        1. Lock requisition row. Must be 'Allocated'.
        2. Transition linked allocations and physical units: Reserved -> Issued.
        3. Synchronize inventory_cache (reserved_units -= qty).
        4. Update requisition status to 'Dispatched'.
        5. Write audit events and notification.
        """
        req = self.req_repo.get_by_id_for_update(request_id)
        if not req:
            raise NotFoundError(f"Blood requisition with ID {request_id} does not exist.")

        if req["status"] != "Allocated":
            raise ValidationError(f"Cannot dispatch requisition in '{req['status']}' status. Must be Allocated.")

        allocations = self.alloc_repo.list_by_request_id(request_id)
        if not allocations:
            raise ValidationError(f"No allocated units found for requisition #{request_id}.")

        qty = len(allocations)
        blood_group = req["blood_group"]
        component_type = req["component_type"]
        bank_id = 1  # Default bank

        # Transition allocations & units to Issued
        for alloc in allocations:
            unit_id = alloc["unit_id"]
            self.alloc_repo.update_allocation_status(alloc["allocation_id"], status="Issued")
            self.unit_repo.update_status(unit_id, status="Issued", quarantine_reason=None)

            self.audit_repo.record_audit(
                user_id=user_id,
                action="UNIT_ISSUED",
                entity_type="blood_units",
                entity_id=str(unit_id),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({"unit_id": unit_id, "status": "Issued", "request_id": request_id})
            )

        # Synchronize inventory_cache: decrement reserved_units
        cache_update_query = """
            UPDATE inventory_cache
            SET reserved_units = GREATEST(0, reserved_units - %s),
                last_reconciled_at = NOW()
            WHERE bank_id = %s AND blood_group = %s AND component_type = %s
        """
        execute_query(cache_update_query, (qty, bank_id, blood_group, component_type), fetch="none")

        # Update requisition status to Dispatched
        self.req_repo.update_status(request_id, status="Dispatched")

        self.notif_repo.create(
            scope="Hospital",
            hospital_id=req["hospital_id"],
            title="Blood Requisition Dispatched",
            message=f"Requisition #{request_id} ({qty} unit(s) of {blood_group} {component_type}) has been dispatched. Courier: {courier_name or 'Standard Transport'}."
        )

        self.audit_repo.record_audit(
            user_id=user_id,
            action="REQUISITION_DISPATCHED",
            entity_type="blood_requests",
            entity_id=str(request_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "request_id": request_id, "courier": courier_name, "tracking": tracking_number, "dispatched_units": qty
            })
        )

        return {
            "request_id": request_id,
            "status": "Dispatched",
            "dispatched_units": qty,
            "courier": courier_name,
            "tracking_number": tracking_number
        }

    # -------------------------------------------------------------------------
    # 3. Cold-Chain Hospital Return Evaluation
    # -------------------------------------------------------------------------

    @transactional
    def evaluate_cold_chain_return(self, unit_id: int, request_id: int,
                                  minutes_since_issue: int, seal_intact: bool,
                                  packaging_unopened: bool, temperature_celsius: float,
                                  evaluation_notes: Optional[str] = None,
                                  user_id: Optional[int] = None,
                                  ip_address: Optional[str] = None,
                                  user_agent: Optional[str] = None) -> Dict[str, Any]:
        """
        Evaluate hospital unit return against clinical cold-chain standards:
        - Only 'Issued' units can be evaluated.
        - Restock to 'Available' ONLY when:
            seal_intact == True AND packaging_unopened == True AND
            minutes_since_issue <= 30 AND
            1.0 <= temperature_celsius <= 6.0 (for PRBC/Whole Blood)
        - Otherwise -> Discarded with 'Cold Chain Breach'.
        - Atomically updates blood_units, blood_request_allocations, inventory_cache, return_records, audit_logs.
        """
        unit = self.unit_repo.get_by_id(unit_id)
        if not unit:
            raise NotFoundError(f"Blood unit with ID {unit_id} does not exist.")

        if unit["status"] != "Issued":
            raise ValidationError(f"Cannot evaluate return for unit in '{unit['status']}' status. Unit must be 'Issued'.")

        alloc = self.alloc_repo.get_by_unit_id(unit_id)
        if not alloc or alloc["request_id"] != request_id:
            raise ValidationError("Specified requisition does not match the unit allocation record.")

        # Determine clinical temperature threshold
        c_type = unit["component_type"]
        is_temp_valid = False
        if c_type in ("Whole Blood", "Packed Red Blood Cells"):
            is_temp_valid = (1.0 <= temperature_celsius <= 6.0)
        elif c_type in ("Fresh Frozen Plasma", "Cryoprecipitate"):
            is_temp_valid = (temperature_celsius <= -18.0)
        elif c_type == "Platelets":
            is_temp_valid = (20.0 <= temperature_celsius <= 24.0)

        # 30-minute transport rule + packaging + temperature
        passed_cold_chain = (
            seal_intact is True and
            packaging_unopened is True and
            minutes_since_issue <= 30 and
            is_temp_valid
        )

        today_date = date.today()
        u_expiry = unit["expiry_date"]
        if isinstance(u_expiry, str):
            u_expiry = date.fromisoformat(u_expiry)

        if passed_cold_chain and u_expiry >= today_date:
            decision = "Restocked"
            new_unit_status = "Available"
            quarantine_reason = None

            # Physical unit -> Available
            self.unit_repo.update_status(unit_id, status=new_unit_status, quarantine_reason=quarantine_reason)
            self.alloc_repo.update_allocation_status(alloc["allocation_id"], status="Returned")

            # Inventory Cache -> Increment available_units
            cache_query = """
                UPDATE inventory_cache
                SET available_units = available_units + 1,
                    last_reconciled_at = NOW()
                WHERE bank_id = %s AND blood_group = %s AND component_type = %s
            """
            execute_query(cache_query, (unit["bank_id"], unit["blood_group"], unit["component_type"]), fetch="none")

            self.audit_repo.record_audit(
                user_id=user_id,
                action="UNIT_RESTOCKED",
                entity_type="blood_units",
                entity_id=str(unit_id),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({"unit_id": unit_id, "status": "Available", "decision": "Restocked"})
            )
        else:
            decision = "Discarded"
            new_unit_status = "Discarded"
            quarantine_reason = "Cold Chain Breach"

            # Physical unit -> Discarded
            self.unit_repo.update_status(unit_id, status=new_unit_status, quarantine_reason=quarantine_reason)
            self.alloc_repo.update_allocation_status(alloc["allocation_id"], status="Returned")

            self.audit_repo.record_audit(
                user_id=user_id,
                action="COLD_CHAIN_BREACH",
                entity_type="blood_units",
                entity_id=str(unit_id),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({"unit_id": unit_id, "status": "Discarded", "reason": "Cold Chain Breach"})
            )

        return_id = self.return_repo.create(
            unit_id=unit_id,
            request_id=request_id,
            minutes_since_issue=minutes_since_issue,
            seal_intact=seal_intact,
            packaging_unopened=packaging_unopened,
            temperature_celsius=temperature_celsius,
            decision=decision,
            evaluated_by_user_id=user_id,
            evaluation_notes=evaluation_notes
        )

        return {
            "return_id": return_id,
            "unit_id": unit_id,
            "request_id": request_id,
            "decision": decision,
            "unit_status": new_unit_status,
            "passed_cold_chain": passed_cold_chain
        }
