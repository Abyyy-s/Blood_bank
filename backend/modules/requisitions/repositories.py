"""
Life Link - Requisitions & Allocation Data Access Repositories
Contains parameterized SQL operations for blood requests, allocations, returns, and notifications.
Repositories NEVER own transactions or call commit/rollback.
"""

from typing import Optional, Dict, Any, List, Tuple
from backend.core.database import execute_query


def _format_request(row: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not row:
        return None
    res = dict(row)
    if res.get("request_date"):
        res["request_date"] = str(res["request_date"])
    if res.get("created_at"):
        res["created_at"] = str(res["created_at"])
    return res


def _format_allocation(row: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not row:
        return None
    res = dict(row)
    if res.get("allocated_at"):
        res["allocated_at"] = str(res["allocated_at"])
    if res.get("expiry_date"):
        res["expiry_date"] = str(res["expiry_date"])
    return res


class RequisitionRepository:
    """Data access repository for hospital blood requests."""

    def create(self, hospital_id: int, blood_group: str, component_type: str,
               quantity_units: int, urgency_level: str = "Medium",
               request_date: Optional[str] = None, requested_by_user_id: Optional[int] = None,
               conn=None) -> int:
        """Insert a blood requisition record and return request_id."""
        query = """
            INSERT INTO blood_requests (hospital_id, blood_group, component_type, quantity_units,
                                       urgency_level, status, request_date, requested_by_user_id)
            VALUES (%s, %s, %s, %s, %s, 'Pending', COALESCE(%s, CURDATE()), %s)
        """
        cursor = execute_query(
            query,
            (hospital_id, blood_group, component_type, quantity_units,
             urgency_level, request_date, requested_by_user_id),
            fetch="cursor",
            conn=conn
        )
        request_id = cursor.lastrowid
        cursor.close()
        return request_id

    def get_by_id(self, request_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve blood request by ID joined with hospital details."""
        query = """
            SELECT br.request_id, br.hospital_id, br.blood_group, br.component_type,
                   br.quantity_units, br.urgency_level, br.status, br.request_date,
                   br.requested_by_user_id, br.rejection_reason, br.created_at,
                   h.hospital_name, h.location AS hospital_location,
                   u.name AS requested_by_name
            FROM blood_requests br
            JOIN hospitals h ON br.hospital_id = h.hospital_id
            LEFT JOIN users u ON br.requested_by_user_id = u.id
            WHERE br.request_id = %s
        """
        row = execute_query(query, (request_id,), fetch="one", conn=conn)
        return _format_request(row)

    def get_by_id_for_update(self, request_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve blood request with an exclusive row-level lock (FOR UPDATE)."""
        query = """
            SELECT request_id, hospital_id, blood_group, component_type,
                   quantity_units, urgency_level, status, request_date,
                   requested_by_user_id, rejection_reason, created_at
            FROM blood_requests
            WHERE request_id = %s
            FOR UPDATE
        """
        row = execute_query(query, (request_id,), fetch="one", conn=conn)
        return _format_request(row)

    def list_requests(self, hospital_id: Optional[int] = None, status: Optional[str] = None,
                      blood_group: Optional[str] = None, urgency_level: Optional[str] = None,
                      page: int = 1, page_size: int = 20, conn=None) -> Tuple[List[Dict[str, Any]], int]:
        """List blood requests with hospital scoping, status filters, and pagination."""
        conditions = []
        params = []

        if hospital_id:
            conditions.append("br.hospital_id = %s")
            params.append(hospital_id)
        if status:
            conditions.append("br.status = %s")
            params.append(status)
        if blood_group:
            conditions.append("br.blood_group = %s")
            params.append(blood_group)
        if urgency_level:
            conditions.append("br.urgency_level = %s")
            params.append(urgency_level)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        count_query = f"SELECT COUNT(*) FROM blood_requests br{where_clause}"
        total = execute_query(count_query, params, fetch="scalar", conn=conn) or 0

        offset = (page - 1) * page_size
        items_query = f"""
            SELECT br.request_id, br.hospital_id, br.blood_group, br.component_type,
                   br.quantity_units, br.urgency_level, br.status, br.request_date,
                   br.requested_by_user_id, br.rejection_reason, br.created_at,
                   h.hospital_name, h.location AS hospital_location
            FROM blood_requests br
            JOIN hospitals h ON br.hospital_id = h.hospital_id
            {where_clause}
            ORDER BY 
                CASE br.urgency_level 
                    WHEN 'Critical' THEN 1 
                    WHEN 'High' THEN 2 
                    WHEN 'Medium' THEN 3 
                    WHEN 'Low' THEN 4 
                END ASC,
                br.request_id DESC
            LIMIT %s OFFSET %s
        """
        items = execute_query(items_query, params + [page_size, offset], fetch="all", conn=conn)
        return [_format_request(r) for r in items], total

    def update_status(self, request_id: int, status: str,
                      rejection_reason: Optional[str] = None, conn=None) -> None:
        """Update status and rejection reason of a blood request."""
        query = """
            UPDATE blood_requests
            SET status = %s, rejection_reason = %s
            WHERE request_id = %s
        """
        execute_query(query, (status, rejection_reason, request_id), fetch="none", conn=conn)


class AllocationRepository:
    """Data access repository for blood request unit allocations."""

    def lock_candidate_units(self, bank_id: int, blood_group: str,
                             component_type: str, limit: int, conn=None) -> List[Dict[str, Any]]:
        """
        Canonical FIFO candidate unit locking query.
        Locks eligible unexpired Available units ordered by expiry_date ASC, unit_id ASC.
        """
        query = """
            SELECT unit_id, unit_number, donation_id, bank_id, blood_group, component_type,
                   volume_ml, collection_date, expiry_date, status, quarantine_reason
            FROM blood_units
            WHERE bank_id = %s
              AND blood_group = %s
              AND component_type = %s
              AND status = 'Available'
              AND expiry_date >= CURDATE()
              AND is_active = TRUE
            ORDER BY expiry_date ASC, unit_id ASC
            LIMIT %s
            FOR UPDATE
        """
        rows = execute_query(query, (bank_id, blood_group, component_type, limit), fetch="all", conn=conn)
        return [dict(r) for r in rows]

    def create_allocation(self, request_id: int, unit_id: int,
                          allocated_by_user_id: Optional[int] = None,
                          status: str = "Reserved", conn=None) -> int:
        """Insert an allocation link between blood request and physical unit."""
        query = """
            INSERT INTO blood_request_allocations (request_id, unit_id, allocated_by_user_id, status)
            VALUES (%s, %s, %s, %s)
        """
        cursor = execute_query(query, (request_id, unit_id, allocated_by_user_id, status), fetch="cursor", conn=conn)
        allocation_id = cursor.lastrowid
        cursor.close()
        return allocation_id

    def list_by_request_id(self, request_id: int, conn=None) -> List[Dict[str, Any]]:
        """List all allocations for a request joined with physical unit metadata."""
        query = """
            SELECT bra.allocation_id, bra.request_id, bra.unit_id, bra.allocated_at,
                   bra.status AS allocation_status, bra.allocated_by_user_id,
                   bu.unit_number, bu.blood_group, bu.component_type, bu.volume_ml,
                   bu.expiry_date, bu.status AS unit_status, u.name AS allocated_by_name
            FROM blood_request_allocations bra
            JOIN blood_units bu ON bra.unit_id = bu.unit_id
            LEFT JOIN users u ON bra.allocated_by_user_id = u.id
            WHERE bra.request_id = %s
            ORDER BY bra.allocation_id ASC
        """
        rows = execute_query(query, (request_id,), fetch="all", conn=conn)
        return [_format_allocation(r) for r in rows]

    def get_by_unit_id(self, unit_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve most recent allocation record for a physical unit."""
        query = """
            SELECT bra.allocation_id, bra.request_id, bra.unit_id, bra.allocated_at,
                   bra.status AS allocation_status, bra.allocated_by_user_id,
                   bu.unit_number, bu.blood_group, bu.component_type, bu.status AS unit_status,
                   br.hospital_id
            FROM blood_request_allocations bra
            JOIN blood_units bu ON bra.unit_id = bu.unit_id
            JOIN blood_requests br ON bra.request_id = br.request_id
            WHERE bra.unit_id = %s
            ORDER BY bra.allocation_id DESC
            LIMIT 1
        """
        row = execute_query(query, (unit_id,), fetch="one", conn=conn)
        return _format_allocation(row)

    def update_allocation_status(self, allocation_id: int, status: str, conn=None) -> None:
        """Update allocation status."""
        query = "UPDATE blood_request_allocations SET status = %s WHERE allocation_id = %s"
        execute_query(query, (status, allocation_id), fetch="none", conn=conn)

    def update_request_allocations_status(self, request_id: int, from_status: str,
                                          to_status: str, conn=None) -> int:
        """Bulk update allocations for a request matching from_status."""
        query = """
            UPDATE blood_request_allocations
            SET status = %s
            WHERE request_id = %s AND status = %s
        """
        cursor = execute_query(query, (to_status, request_id, from_status), fetch="cursor", conn=conn)
        affected = cursor.rowcount
        cursor.close()
        return affected


class ReturnRecordRepository:
    """Data access repository for cold-chain hospital return records."""

    def create(self, unit_id: int, request_id: int, minutes_since_issue: int,
               seal_intact: bool, packaging_unopened: bool, temperature_celsius: float,
               decision: str, evaluated_by_user_id: Optional[int] = None,
               evaluation_notes: Optional[str] = None, conn=None) -> int:
        """Insert cold-chain evaluation outcome record."""
        query = """
            INSERT INTO return_records (unit_id, request_id, minutes_since_issue,
                                       seal_intact, packaging_unopened, temperature_celsius,
                                       decision, evaluated_by_user_id, evaluation_notes)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor = execute_query(
            query,
            (unit_id, request_id, minutes_since_issue, seal_intact,
             packaging_unopened, temperature_celsius, decision,
             evaluated_by_user_id, evaluation_notes),
            fetch="cursor",
            conn=conn
        )
        return_id = cursor.lastrowid
        cursor.close()
        return return_id

    def list_by_request_id(self, request_id: int, conn=None) -> List[Dict[str, Any]]:
        """List all return records for a request."""
        query = """
            SELECT rr.return_id, rr.unit_id, rr.request_id, rr.return_timestamp,
                   rr.minutes_since_issue, rr.seal_intact, rr.packaging_unopened,
                   rr.temperature_celsius, rr.decision, rr.evaluated_by_user_id,
                   rr.evaluation_notes, bu.unit_number, u.name AS evaluator_name
            FROM return_records rr
            JOIN blood_units bu ON rr.unit_id = bu.unit_id
            LEFT JOIN users u ON rr.evaluated_by_user_id = u.id
            WHERE rr.request_id = %s
            ORDER BY rr.return_id DESC
        """
        return execute_query(query, (request_id,), fetch="all", conn=conn)


class NotificationRepository:
    """Data access repository for scoped role/hospital notifications."""

    def create(self, scope: str, title: str, message: str,
               target_role: Optional[str] = None, hospital_id: Optional[int] = None,
               target_user_id: Optional[int] = None, conn=None) -> int:
        """Insert a scoped notification."""
        query = """
            INSERT INTO notifications (scope, target_role, hospital_id, target_user_id, title, message)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor = execute_query(query, (scope, target_role, hospital_id, target_user_id, title, message), fetch="cursor", conn=conn)
        notif_id = cursor.lastrowid
        cursor.close()
        return notif_id
