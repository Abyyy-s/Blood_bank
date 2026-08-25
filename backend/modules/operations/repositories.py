"""
Life Link - Operations & Governance Data Access Repositories
Contains parameterized SQL operations for Audit Logs, Scoped Notifications, and Operational Reporting.
Repositories NEVER commit, rollback, or own transactions.
Audit trail is strictly append-only (no update/delete methods exist).
"""

from typing import Optional, Dict, Any, List, Tuple
from backend.core.database import execute_query


def _format_audit_log(row: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not row:
        return None
    res = dict(row)
    if res.get("created_at"):
        res["created_at"] = str(res["created_at"])
    return res


def _format_notification(row: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not row:
        return None
    res = dict(row)
    if res.get("created_at"):
        res["created_at"] = str(res["created_at"])
    if res.get("read_at"):
        res["read_at"] = str(res["read_at"])
    res["is_read"] = bool(res.get("is_read", False))
    return res


class AuditLogRepository:
    """
    Data access repository for immutable append-only audit trail.
    Exposes query methods ONLY. No UPDATE or DELETE methods are implemented.
    """

    def get_by_id(self, log_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve a single audit log event by primary ID."""
        query = """
            SELECT al.log_id, al.user_id, al.action, al.entity_type, al.entity_id,
                   al.ip_address, al.user_agent, al.before_state, al.after_state,
                   al.created_at, u.name AS user_name, u.email AS user_email, u.role AS user_role
            FROM audit_logs al
            LEFT JOIN users u ON al.user_id = u.id
            WHERE al.log_id = %s
        """
        row = execute_query(query, (log_id,), fetch="one", conn=conn)
        return _format_audit_log(row)

    def list_logs(self, user_id: Optional[int] = None, action: Optional[str] = None,
                  entity_type: Optional[str] = None, entity_id: Optional[str] = None,
                  start_date: Optional[str] = None, end_date: Optional[str] = None,
                  page: int = 1, page_size: int = 20, conn=None) -> Tuple[List[Dict[str, Any]], int]:
        """List audit events with multi-criteria filtering and pagination."""
        conditions = []
        params = []

        if user_id:
            conditions.append("al.user_id = %s")
            params.append(user_id)
        if action:
            conditions.append("al.action = %s")
            params.append(action)
        if entity_type:
            conditions.append("al.entity_type = %s")
            params.append(entity_type)
        if entity_id:
            conditions.append("al.entity_id = %s")
            params.append(str(entity_id))
        if start_date:
            conditions.append("al.created_at >= %s")
            params.append(f"{start_date} 00:00:00")
        if end_date:
            conditions.append("al.created_at <= %s")
            params.append(f"{end_date} 23:59:59")

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        count_query = f"SELECT COUNT(*) FROM audit_logs al{where_clause}"
        total = execute_query(count_query, params, fetch="scalar", conn=conn) or 0

        offset = (page - 1) * page_size
        items_query = f"""
            SELECT al.log_id, al.user_id, al.action, al.entity_type, al.entity_id,
                   al.ip_address, al.user_agent, al.before_state, al.after_state,
                   al.created_at, u.name AS user_name, u.email AS user_email, u.role AS user_role
            FROM audit_logs al
            LEFT JOIN users u ON al.user_id = u.id
            {where_clause}
            ORDER BY al.log_id DESC
            LIMIT %s OFFSET %s
        """
        items = execute_query(items_query, params + [page_size, offset], fetch="all", conn=conn)
        return [_format_audit_log(r) for r in items], total


class ScopedNotificationRepository:
    """
    Data access repository for scoped notifications and per-user read states.
    Uses notification_reads as the authoritative read state per user.
    """

    def create(self, scope: str, title: str, message: str,
               target_role: Optional[str] = None, hospital_id: Optional[int] = None,
               target_user_id: Optional[int] = None, conn=None) -> int:
        """Insert a new notification with defined recipient scope."""
        query = """
            INSERT INTO notifications (scope, target_role, hospital_id, target_user_id, title, message)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor = execute_query(
            query,
            (scope, target_role, hospital_id, target_user_id, title, message),
            fetch="cursor",
            conn=conn
        )
        notif_id = cursor.lastrowid
        cursor.close()
        return notif_id

    def get_by_id(self, notification_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve notification by ID."""
        query = """
            SELECT notification_id, scope, target_role, hospital_id, target_user_id,
                   title, message, created_at
            FROM notifications
            WHERE notification_id = %s
        """
        return execute_query(query, (notification_id,), fetch="one", conn=conn)

    def list_for_user(self, user_id: int, role: str, hospital_id: Optional[int] = None,
                      is_read: Optional[bool] = None, page: int = 1, page_size: int = 20,
                      conn=None) -> Tuple[List[Dict[str, Any]], int]:
        """
        List notifications scoped to the user:
        - System scope
        - Role scope (matching user role or 'All')
        - Hospital scope (matching user hospital_id)
        - User scope (matching user_id)
        Joined with notification_reads for per-user read state.
        """
        where_conditions = ["""
            (
                (n.scope = 'System')
                OR (n.scope = 'Role' AND n.target_role IN (%s, 'All'))
                OR (n.scope = 'Hospital' AND n.hospital_id = %s)
                OR (n.scope = 'User' AND n.target_user_id = %s)
            )
        """]
        base_params = [role, hospital_id or 0, user_id]

        if is_read is True:
            where_conditions.append("nr.read_id IS NOT NULL")
        elif is_read is False:
            where_conditions.append("nr.read_id IS NULL")

        where_clause = " WHERE " + " AND ".join(where_conditions)

        count_query = f"""
            SELECT COUNT(*)
            FROM notifications n
            LEFT JOIN notification_reads nr ON n.notification_id = nr.notification_id AND nr.user_id = %s
            {where_clause}
        """
        total = execute_query(count_query, [user_id] + base_params, fetch="scalar", conn=conn) or 0

        offset = (page - 1) * page_size
        items_query = f"""
            SELECT n.notification_id, n.scope, n.target_role, n.hospital_id, n.target_user_id,
                   n.title, n.message, n.created_at,
                   CASE WHEN nr.read_id IS NOT NULL THEN TRUE ELSE FALSE END AS is_read,
                   nr.read_at
            FROM notifications n
            LEFT JOIN notification_reads nr ON n.notification_id = nr.notification_id AND nr.user_id = %s
            {where_clause}
            ORDER BY n.created_at DESC, n.notification_id DESC
            LIMIT %s OFFSET %s
        """
        items = execute_query(items_query, [user_id] + base_params + [page_size, offset], fetch="all", conn=conn)
        return [_format_notification(r) for r in items], total

    def count_unread_for_user(self, user_id: int, role: str, hospital_id: Optional[int] = None, conn=None) -> int:
        """Count unread notifications for a specific user based on per-user read state."""
        query = """
            SELECT COUNT(*)
            FROM notifications n
            LEFT JOIN notification_reads nr ON n.notification_id = nr.notification_id AND nr.user_id = %s
            WHERE nr.read_id IS NULL AND (
                (n.scope = 'System')
                OR (n.scope = 'Role' AND n.target_role IN (%s, 'All'))
                OR (n.scope = 'Hospital' AND n.hospital_id = %s)
                OR (n.scope = 'User' AND n.target_user_id = %s)
            )
        """
        return execute_query(query, (user_id, role, hospital_id or 0, user_id), fetch="scalar", conn=conn) or 0

    def mark_as_read(self, notification_id: int, user_id: int, conn=None) -> None:
        """Mark a notification as read specifically for user_id (idempotent via UNIQUE key)."""
        query = """
            INSERT INTO notification_reads (notification_id, user_id, read_at)
            VALUES (%s, %s, NOW())
            ON DUPLICATE KEY UPDATE read_at = VALUES(read_at)
        """
        execute_query(query, (notification_id, user_id), fetch="none", conn=conn)

    def mark_all_as_read(self, user_id: int, role: str, hospital_id: Optional[int] = None, conn=None) -> int:
        """Bulk mark all unread scoped notifications as read for user_id."""
        query = """
            INSERT IGNORE INTO notification_reads (notification_id, user_id, read_at)
            SELECT n.notification_id, %s, NOW()
            FROM notifications n
            LEFT JOIN notification_reads nr ON n.notification_id = nr.notification_id AND nr.user_id = %s
            WHERE nr.read_id IS NULL AND (
                (n.scope = 'System')
                OR (n.scope = 'Role' AND n.target_role IN (%s, 'All'))
                OR (n.scope = 'Hospital' AND n.hospital_id = %s)
                OR (n.scope = 'User' AND n.target_user_id = %s)
            )
        """
        cursor = execute_query(query, (user_id, user_id, role, hospital_id or 0, user_id), fetch="cursor", conn=conn)
        affected = cursor.rowcount
        cursor.close()
        return affected


class ReportingRepository:
    """Data access repository for operational KPIs and analytical reporting aggregations."""

    def get_inventory_kpis(self, bank_id: Optional[int] = None, conn=None) -> Dict[str, Any]:
        """Aggregate real-time inventory metrics across bank facilities."""
        conditions = []
        params = []
        if bank_id:
            conditions.append("bank_id = %s")
            params.append(bank_id)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        # Aggregate summary from inventory_cache
        cache_query = f"""
            SELECT 
                COALESCE(SUM(available_units), 0) AS total_available,
                COALESCE(SUM(reserved_units), 0) AS total_reserved,
                COALESCE(SUM(quarantined_units), 0) AS total_quarantined
            FROM inventory_cache
            {where_clause}
        """
        totals = execute_query(cache_query, params, fetch="one", conn=conn) or {}

        # Breakdown by blood group and component type
        breakdown_query = f"""
            SELECT blood_group, component_type, available_units, reserved_units, quarantined_units
            FROM inventory_cache
            {where_clause}
            ORDER BY blood_group ASC, component_type ASC
        """
        breakdown = execute_query(breakdown_query, params, fetch="all", conn=conn)

        # Units expiring within next 7 days
        exp_where = " AND ".join(["is_active = TRUE", "status = 'Available'", "expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)"] + conditions)
        exp_query = f"""
            SELECT blood_group, component_type, COUNT(*) AS expiring_soon_count
            FROM blood_units
            WHERE {exp_where}
            GROUP BY blood_group, component_type
        """
        expiring_soon = execute_query(exp_query, params, fetch="all", conn=conn)

        # Discarded units count by discard reason
        disc_where = " AND ".join(["status = 'Discarded'"] + conditions)
        disc_query = f"""
            SELECT COALESCE(quarantine_reason, 'Unspecified') AS discard_reason, COUNT(*) AS discard_count
            FROM blood_units
            WHERE {disc_where}
            GROUP BY quarantine_reason
        """
        discard_reasons = execute_query(disc_query, params, fetch="all", conn=conn)

        return {
            "total_available": int(totals.get("total_available", 0)),
            "total_reserved": int(totals.get("total_reserved", 0)),
            "total_quarantined": int(totals.get("total_quarantined", 0)),
            "breakdown": breakdown,
            "expiring_soon_7d": expiring_soon,
            "discard_reasons": discard_reasons
        }

    def get_donor_kpis(self, conn=None) -> Dict[str, Any]:
        """Aggregate donor demographic and collection metrics."""
        summary_query = """
            SELECT 
                COUNT(*) AS total_donors,
                SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) AS active_donors,
                SUM(CASE WHEN is_active = FALSE THEN 1 ELSE 0 END) AS inactive_donors
            FROM donors
        """
        donor_summary = execute_query(summary_query, fetch="one", conn=conn) or {}

        deferrals_query = """
            SELECT deferral_type, COUNT(*) AS count
            FROM donor_deferrals
            WHERE (end_date IS NULL OR end_date >= CURDATE())
            GROUP BY deferral_type
        """
        deferrals = execute_query(deferrals_query, fetch="all", conn=conn)

        donations_month_query = """
            SELECT 
                COUNT(*) AS total_donations_all_time,
                SUM(CASE WHEN donation_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS donations_last_30d,
                SUM(CASE WHEN donation_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS donations_last_7d
            FROM donations
        """
        donations_summary = execute_query(donations_month_query, fetch="one", conn=conn) or {}

        return {
            "donor_counts": {
                "total": int(donor_summary.get("total_donors", 0)),
                "active": int(donor_summary.get("active_donors", 0)),
                "inactive": int(donor_summary.get("inactive_donors", 0))
            },
            "active_deferrals": deferrals,
            "donations": {
                "total_all_time": int(donations_summary.get("total_donations_all_time", 0)),
                "last_30_days": int(donations_summary.get("donations_last_30d", 0)),
                "last_7_days": int(donations_summary.get("donations_last_7d", 0))
            }
        }

    def get_requisition_kpis(self, hospital_id: Optional[int] = None, conn=None) -> Dict[str, Any]:
        """Aggregate blood requisition fulfillment and urgency metrics."""
        conditions = []
        params = []
        if hospital_id:
            conditions.append("hospital_id = %s")
            params.append(hospital_id)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        status_query = f"""
            SELECT status, COUNT(*) AS count, COALESCE(SUM(quantity_units), 0) AS total_units
            FROM blood_requests
            {where_clause}
            GROUP BY status
        """
        status_breakdown = execute_query(status_query, params, fetch="all", conn=conn)

        urgency_query = f"""
            SELECT urgency_level, COUNT(*) AS count
            FROM blood_requests
            {where_clause}
            GROUP BY urgency_level
        """
        urgency_breakdown = execute_query(urgency_query, params, fetch="all", conn=conn)

        return {
            "status_breakdown": status_breakdown,
            "urgency_breakdown": urgency_breakdown
        }
