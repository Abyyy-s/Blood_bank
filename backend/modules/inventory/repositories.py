"""
Life Link - Inventory & Blood Units Data Access Repositories
Contains parameterized SQL operations for Donations, Physical Blood Units,
and Derived Inventory Cache.
Repositories NEVER own transactions or call commit/rollback.
"""

from typing import Optional, Dict, Any, List, Tuple
from backend.core.database import execute_query


def _format_unit(row: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not row:
        return None
    res = dict(row)
    if res.get("collection_date"):
        res["collection_date"] = str(res["collection_date"])
    if res.get("expiry_date"):
        res["expiry_date"] = str(res["expiry_date"])
    if res.get("created_at"):
        res["created_at"] = str(res["created_at"])
    if res.get("updated_at"):
        res["updated_at"] = str(res["updated_at"])
    return res


def _format_donation(row: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not row:
        return None
    res = dict(row)
    if res.get("donation_date"):
        res["donation_date"] = str(res["donation_date"])
    if res.get("created_at"):
        res["created_at"] = str(res["created_at"])
    return res


class DonationRepository:
    """Data access repository for donation collection records."""

    def create(self, donor_id: int, blood_group: str, bank_id: int,
               screening_id: Optional[int], donation_date: str,
               collection_type: str = "Whole Blood", volume_ml: int = 450,
               collected_by_user_id: Optional[int] = None, conn=None) -> int:
        """Insert a donation intake record and return generated ID."""
        query = """
            INSERT INTO donations (donor_id, blood_group, bank_id, screening_id, 
                                  donation_date, collection_type, volume_ml, collected_by_user_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor = execute_query(
            query,
            (donor_id, blood_group, bank_id, screening_id,
             donation_date, collection_type, volume_ml, collected_by_user_id),
            fetch="cursor",
            conn=conn
        )
        donation_id = cursor.lastrowid
        cursor.close()
        return donation_id

    def get_by_id(self, donation_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve donation intake by ID with donor demographics."""
        query = """
            SELECT d.donation_id, d.donor_id, d.blood_group, d.bank_id, d.screening_id,
                   d.donation_date, d.collection_type, d.volume_ml, d.collected_by_user_id,
                   d.created_at, dn.name AS donor_name, dn.phone AS donor_phone,
                   bb.bank_name
            FROM donations d
            JOIN donors dn ON d.donor_id = dn.donor_id
            JOIN blood_banks bb ON d.bank_id = bb.bank_id
            WHERE d.donation_id = %s
        """
        row = execute_query(query, (donation_id,), fetch="one", conn=conn)
        return _format_donation(row)

    def list_donations(self, bank_id: Optional[int] = None, donor_id: Optional[int] = None,
                       blood_group: Optional[str] = None, page: int = 1, page_size: int = 20,
                       conn=None) -> Tuple[List[Dict[str, Any]], int]:
        """List donations with optional filters and pagination."""
        conditions = []
        params = []

        if bank_id:
            conditions.append("d.bank_id = %s")
            params.append(bank_id)
        if donor_id:
            conditions.append("d.donor_id = %s")
            params.append(donor_id)
        if blood_group:
            conditions.append("d.blood_group = %s")
            params.append(blood_group)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        count_query = f"SELECT COUNT(*) FROM donations d{where_clause}"
        total = execute_query(count_query, params, fetch="scalar", conn=conn) or 0

        offset = (page - 1) * page_size
        items_query = f"""
            SELECT d.donation_id, d.donor_id, d.blood_group, d.bank_id, d.screening_id,
                   d.donation_date, d.collection_type, d.volume_ml, d.collected_by_user_id,
                   d.created_at, dn.name AS donor_name, bb.bank_name
            FROM donations d
            JOIN donors dn ON d.donor_id = dn.donor_id
            JOIN blood_banks bb ON d.bank_id = bb.bank_id
            {where_clause}
            ORDER BY d.donation_date DESC, d.donation_id DESC
            LIMIT %s OFFSET %s
        """
        items = execute_query(items_query, params + [page_size, offset], fetch="all", conn=conn)
        return [_format_donation(r) for r in items], total


class BloodUnitRepository:
    """Data access repository for physical serialized blood units."""

    def create(self, unit_number: str, donation_id: int, bank_id: int,
               blood_group: str, component_type: str, volume_ml: int,
               collection_date: str, expiry_date: str, status: str = "Quarantined",
               quarantine_reason: Optional[str] = None, conn=None) -> int:
        """Insert a serialized physical blood unit and return unit_id."""
        query = """
            INSERT INTO blood_units (unit_number, donation_id, bank_id, blood_group, 
                                     component_type, volume_ml, collection_date, expiry_date, 
                                     status, quarantine_reason, is_active)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
        """
        cursor = execute_query(
            query,
            (unit_number, donation_id, bank_id, blood_group, component_type,
             volume_ml, collection_date, expiry_date, status, quarantine_reason),
            fetch="cursor",
            conn=conn
        )
        unit_id = cursor.lastrowid
        cursor.close()
        return unit_id

    def get_by_id(self, unit_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve blood unit by primary ID."""
        query = """
            SELECT unit_id, unit_number, donation_id, bank_id, blood_group, component_type,
                   volume_ml, collection_date, expiry_date, status, quarantine_reason,
                   is_active, created_at, updated_at
            FROM blood_units
            WHERE unit_id = %s
        """
        row = execute_query(query, (unit_id,), fetch="one", conn=conn)
        return _format_unit(row)

    def get_by_unit_number(self, unit_number: str, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve blood unit by unique serialized barcode/unit number."""
        query = """
            SELECT unit_id, unit_number, donation_id, bank_id, blood_group, component_type,
                   volume_ml, collection_date, expiry_date, status, quarantine_reason,
                   is_active, created_at, updated_at
            FROM blood_units
            WHERE unit_number = %s
        """
        row = execute_query(query, (unit_number.strip(),), fetch="one", conn=conn)
        return _format_unit(row)

    def list_by_donation_id(self, donation_id: int, conn=None) -> List[Dict[str, Any]]:
        """List all derived physical units belonging to a donation."""
        query = """
            SELECT unit_id, unit_number, donation_id, bank_id, blood_group, component_type,
                   volume_ml, collection_date, expiry_date, status, quarantine_reason,
                   is_active, created_at, updated_at
            FROM blood_units
            WHERE donation_id = %s
            ORDER BY unit_id ASC
        """
        rows = execute_query(query, (donation_id,), fetch="all", conn=conn)
        return [_format_unit(r) for r in rows]

    def list_units(self, bank_id: Optional[int] = None, blood_group: Optional[str] = None,
                   component_type: Optional[str] = None, status: Optional[str] = None,
                   is_active: Optional[bool] = None, page: int = 1, page_size: int = 20,
                   conn=None) -> Tuple[List[Dict[str, Any]], int]:
        """List blood units with multi-criteria filtering and pagination."""
        conditions = []
        params = []

        if bank_id:
            conditions.append("bank_id = %s")
            params.append(bank_id)
        if blood_group:
            conditions.append("blood_group = %s")
            params.append(blood_group)
        if component_type:
            conditions.append("component_type = %s")
            params.append(component_type)
        if status:
            conditions.append("status = %s")
            params.append(status)
        if is_active is not None:
            conditions.append("is_active = %s")
            params.append(is_active)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        count_query = f"SELECT COUNT(*) FROM blood_units{where_clause}"
        total = execute_query(count_query, params, fetch="scalar", conn=conn) or 0

        offset = (page - 1) * page_size
        items_query = f"""
            SELECT unit_id, unit_number, donation_id, bank_id, blood_group, component_type,
                   volume_ml, collection_date, expiry_date, status, quarantine_reason,
                   is_active, created_at, updated_at
            FROM blood_units
            {where_clause}
            ORDER BY expiry_date ASC, unit_id ASC
            LIMIT %s OFFSET %s
        """
        items = execute_query(items_query, params + [page_size, offset], fetch="all", conn=conn)
        return [_format_unit(r) for r in items], total

    def update_status(self, unit_id: int, status: str,
                      quarantine_reason: Optional[str] = None, conn=None) -> None:
        """Update the lifecycle status and quarantine reason of a blood unit."""
        query = """
            UPDATE blood_units
            SET status = %s, quarantine_reason = %s
            WHERE unit_id = %s
        """
        execute_query(query, (status, quarantine_reason, unit_id), fetch="none", conn=conn)

    def update_status_by_donation(self, donation_id: int, from_status: str, to_status: str,
                                  quarantine_reason: Optional[str] = None, conn=None) -> int:
        """Bulk update status for all child units of a donation matching from_status."""
        query = """
            UPDATE blood_units
            SET status = %s, quarantine_reason = %s
            WHERE donation_id = %s AND status = %s
        """
        cursor = execute_query(
            query,
            (to_status, quarantine_reason, donation_id, from_status),
            fetch="cursor",
            conn=conn
        )
        affected = cursor.rowcount
        cursor.close()
        return affected


class InventoryCacheRepository:
    """Data access repository for derived inventory cache counters."""

    def increment_quarantined(self, bank_id: int, blood_group: str,
                              component_type: str, count: int = 1, conn=None) -> None:
        """Atomically increment quarantined_units counter."""
        query = """
            INSERT INTO inventory_cache (bank_id, blood_group, component_type, quarantined_units, available_units, reserved_units, last_reconciled_at)
            VALUES (%s, %s, %s, %s, 0, 0, NOW())
            ON DUPLICATE KEY UPDATE 
                quarantined_units = quarantined_units + VALUES(quarantined_units),
                last_reconciled_at = NOW()
        """
        execute_query(query, (bank_id, blood_group, component_type, count), fetch="none", conn=conn)

    def quarantine_to_available(self, bank_id: int, blood_group: str,
                                component_type: str, count: int = 1, conn=None) -> None:
        """Atomically move units from quarantined to available."""
        query = """
            INSERT INTO inventory_cache (bank_id, blood_group, component_type, quarantined_units, available_units, reserved_units, last_reconciled_at)
            VALUES (%s, %s, %s, 0, %s, 0, NOW())
            ON DUPLICATE KEY UPDATE 
                quarantined_units = GREATEST(0, quarantined_units - %s),
                available_units = available_units + %s,
                last_reconciled_at = NOW()
        """
        execute_query(query, (bank_id, blood_group, component_type, count, count, count), fetch="none", conn=conn)

    def decrement_quarantined(self, bank_id: int, blood_group: str,
                              component_type: str, count: int = 1, conn=None) -> None:
        """Atomically decrement quarantined_units (e.g. discarded after failed TTI)."""
        query = """
            INSERT INTO inventory_cache (bank_id, blood_group, component_type, quarantined_units, available_units, reserved_units, last_reconciled_at)
            VALUES (%s, %s, %s, 0, 0, 0, NOW())
            ON DUPLICATE KEY UPDATE 
                quarantined_units = GREATEST(0, quarantined_units - %s),
                last_reconciled_at = NOW()
        """
        execute_query(query, (bank_id, blood_group, component_type, count), fetch="none", conn=conn)

    def get_summary(self, bank_id: Optional[int] = None, blood_group: Optional[str] = None,
                    component_type: Optional[str] = None, conn=None) -> List[Dict[str, Any]]:
        """Query inventory cache summary rows."""
        conditions = []
        params = []

        if bank_id:
            conditions.append("bank_id = %s")
            params.append(bank_id)
        if blood_group:
            conditions.append("blood_group = %s")
            params.append(blood_group)
        if component_type:
            conditions.append("component_type = %s")
            params.append(component_type)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""
        query = f"""
            SELECT cache_id, bank_id, blood_group, component_type, 
                   available_units, reserved_units, quarantined_units, last_reconciled_at
            FROM inventory_cache
            {where_clause}
            ORDER BY bank_id, blood_group, component_type
        """
        return execute_query(query, params, fetch="all", conn=conn)

    def reconcile_cache(self, bank_id: Optional[int] = None, conn=None) -> None:
        """
        Full recalculation of inventory_cache counters directly from unexpired blood_units.
        Ensures perfect alignment without distributed inconsistencies.
        """
        params = []
        bank_filter = "WHERE bank_id = %s" if bank_id else ""
        if bank_id:
            params.append(bank_id)

        # 1. Reset counters to 0 for target bank(s)
        reset_query = f"UPDATE inventory_cache SET available_units = 0, reserved_units = 0, quarantined_units = 0 {bank_filter}"
        execute_query(reset_query, params, fetch="none", conn=conn)

        # 2. Recount live physical unexpired units
        recount_params = [bank_id] if bank_id else []
        recount_where = "AND bu.bank_id = %s" if bank_id else ""
        recount_query = f"""
            INSERT INTO inventory_cache (bank_id, blood_group, component_type, available_units, reserved_units, quarantined_units, last_reconciled_at)
            SELECT 
                bu.bank_id,
                bu.blood_group,
                bu.component_type,
                SUM(CASE WHEN bu.status = 'Available' AND bu.expiry_date >= CURDATE() THEN 1 ELSE 0 END) AS available_units,
                SUM(CASE WHEN bu.status = 'Reserved' AND bu.expiry_date >= CURDATE() THEN 1 ELSE 0 END) AS reserved_units,
                SUM(CASE WHEN bu.status = 'Quarantined' AND bu.expiry_date >= CURDATE() THEN 1 ELSE 0 END) AS quarantined_units,
                NOW() AS last_reconciled_at
            FROM blood_units bu
            WHERE bu.is_active = TRUE {recount_where}
            GROUP BY bu.bank_id, bu.blood_group, bu.component_type
            ON DUPLICATE KEY UPDATE
                available_units = VALUES(available_units),
                reserved_units = VALUES(reserved_units),
                quarantined_units = VALUES(quarantined_units),
                last_reconciled_at = NOW()
        """
        execute_query(recount_query, recount_params, fetch="none", conn=conn)
