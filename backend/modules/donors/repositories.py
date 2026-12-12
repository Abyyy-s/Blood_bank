"""
Life Link - Donor Management Data Access Repositories
Contains parameterized SQL operations for Donors, Health Screenings, and Deferrals.
Repositories NEVER own transactions or call commit/rollback.
"""

from typing import Optional, Dict, Any, List, Tuple
from backend.core.database import execute_query


class DonorRepository:
    """Data access repository for blood donors."""

    def create(self, name: str, age: int, gender: str, blood_group: str,
               phone: str, email: Optional[str] = None, address: Optional[str] = None,
               city: Optional[str] = None, donor_type: str = "Voluntary", conn=None) -> int:
        """Insert a new donor record and return primary key."""
        query = """
            INSERT INTO donors (name, age, gender, blood_group, phone, email, address, city, donor_type, is_active)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
        """
        cursor = execute_query(
            query,
            (name.strip(), age, gender, blood_group, phone.strip(),
             email.strip().lower() if email else None,
             address.strip() if address else None,
             city.strip() if city else None, donor_type),
            fetch="cursor",
            conn=conn
        )
        donor_id = cursor.lastrowid
        cursor.close()
        return donor_id

    def get_by_id(self, donor_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve donor by ID."""
        query = """
            SELECT donor_id, name, age, gender, blood_group, phone, email, address, 
                   city, donor_type, is_active, created_at
            FROM donors 
            WHERE donor_id = %s
        """
        return execute_query(query, (donor_id,), fetch="one", conn=conn)

    def find_by_phone(self, phone: str, exclude_id: Optional[int] = None, conn=None) -> Optional[Dict[str, Any]]:
        """Find donor by phone number, optionally excluding a specific donor ID."""
        if exclude_id:
            query = "SELECT donor_id, name, phone, email FROM donors WHERE phone = %s AND donor_id != %s"
            return execute_query(query, (phone.strip(), exclude_id), fetch="one", conn=conn)
        query = "SELECT donor_id, name, phone, email FROM donors WHERE phone = %s"
        return execute_query(query, (phone.strip(),), fetch="one", conn=conn)

    def find_by_email(self, email: str, exclude_id: Optional[int] = None, conn=None) -> Optional[Dict[str, Any]]:
        """Find donor by email address, optionally excluding a specific donor ID."""
        if not email:
            return None
        if exclude_id:
            query = "SELECT donor_id, name, phone, email FROM donors WHERE email = %s AND donor_id != %s"
            return execute_query(query, (email.strip().lower(), exclude_id), fetch="one", conn=conn)
        query = "SELECT donor_id, name, phone, email FROM donors WHERE email = %s"
        return execute_query(query, (email.strip().lower(),), fetch="one", conn=conn)

    def list_donors(self, search: Optional[str] = None, blood_group: Optional[str] = None,
                    is_active: Optional[bool] = None, page: int = 1, page_size: int = 20, 
                    conn=None) -> Tuple[List[Dict[str, Any]], int]:
        """List donors with optional search query, blood group filter, and pagination."""
        conditions = []
        params = []

        if search:
            search_param = f"%{search.strip()}%"
            conditions.append("(name LIKE %s OR phone LIKE %s OR email LIKE %s OR city LIKE %s)")
            params.extend([search_param, search_param, search_param, search_param])

        if blood_group:
            conditions.append("blood_group = %s")
            params.append(blood_group)

        if is_active is not None:
            conditions.append("is_active = %s")
            params.append(is_active)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        # Total count query
        count_query = f"SELECT COUNT(*) AS total FROM donors{where_clause}"
        total = execute_query(count_query, params, fetch="scalar", conn=conn) or 0

        # Paginated items query
        offset = (page - 1) * page_size
        items_query = f"""
            SELECT donor_id, name, age, gender, blood_group, phone, email, address, 
                   city, donor_type, is_active, created_at,
                   (SELECT COUNT(*) FROM donations d WHERE d.donor_id = donors.donor_id) AS total_donations
            FROM donors
            {where_clause}
            ORDER BY donor_id DESC
            LIMIT %s OFFSET %s
        """
        items_params = params + [page_size, offset]
        items = execute_query(items_query, items_params, fetch="all", conn=conn)

        return items, total

    def update(self, donor_id: int, name: str, age: int, gender: str, blood_group: str,
               phone: str, email: Optional[str] = None, address: Optional[str] = None,
               city: Optional[str] = None, donor_type: Optional[str] = None, conn=None) -> None:
        """Update donor profile details."""
        query = """
            UPDATE donors 
            SET name = %s, age = %s, gender = %s, blood_group = %s, phone = %s,
                email = %s, address = %s, city = %s, 
                donor_type = COALESCE(%s, donor_type)
            WHERE donor_id = %s
        """
        execute_query(
            query,
            (name.strip(), age, gender, blood_group, phone.strip(),
             email.strip().lower() if email else None,
             address.strip() if address else None,
             city.strip() if city else None,
             donor_type, donor_id),
            fetch="none",
            conn=conn
        )

    def deactivate(self, donor_id: int, conn=None) -> None:
        """Soft-deactivate a donor record (preserves historical clinical references)."""
        query = "UPDATE donors SET is_active = FALSE WHERE donor_id = %s"
        execute_query(query, (donor_id,), fetch="none", conn=conn)


class HealthScreeningRepository:
    """Data access repository for clinical donor health screenings."""

    def create(self, donor_id: int, hemoglobin_level: float, screening_date: str,
               bp: str, weight: float, pulse: Optional[int] = None,
               temperature_celsius: Optional[float] = None, disease_detected: str = "None",
               eligibility_status: str = "Eligible", screened_by_user_id: Optional[int] = None, 
               conn=None) -> int:
        """Insert health screening outcome."""
        query = """
            INSERT INTO donor_health (donor_id, hemoglobin_level, screening_date, bp, weight, 
                                      pulse, temperature_celsius, disease_detected, eligibility_status, screened_by_user_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor = execute_query(
            query,
            (donor_id, hemoglobin_level, screening_date, bp.strip(), weight,
             pulse, temperature_celsius, disease_detected.strip(), eligibility_status, screened_by_user_id),
            fetch="cursor",
            conn=conn
        )
        health_id = cursor.lastrowid
        cursor.close()
        return health_id

    def get_by_id(self, health_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve health screening by ID."""
        query = """
            SELECT health_id, donor_id, hemoglobin_level, screening_date, bp, weight, 
                   pulse, temperature_celsius, disease_detected, eligibility_status, 
                   screened_by_user_id, created_at
            FROM donor_health 
            WHERE health_id = %s
        """
        return execute_query(query, (health_id,), fetch="one", conn=conn)

    def list_by_donor(self, donor_id: int, limit: int = 20, conn=None) -> List[Dict[str, Any]]:
        """List historical screenings for a donor in reverse chronological order."""
        query = """
            SELECT health_id, donor_id, hemoglobin_level, screening_date, bp, weight, 
                   pulse, temperature_celsius, disease_detected, eligibility_status, 
                   screened_by_user_id, created_at
            FROM donor_health 
            WHERE donor_id = %s 
            ORDER BY screening_date DESC, health_id DESC 
            LIMIT %s
        """
        return execute_query(query, (donor_id, limit), fetch="all", conn=conn)

    def get_latest_screening(self, donor_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve the most recent screening for a donor."""
        query = """
            SELECT health_id, donor_id, hemoglobin_level, screening_date, bp, weight, 
                   pulse, temperature_celsius, disease_detected, eligibility_status, 
                   screened_by_user_id, created_at
            FROM donor_health 
            WHERE donor_id = %s 
            ORDER BY screening_date DESC, health_id DESC 
            LIMIT 1
        """
        return execute_query(query, (donor_id,), fetch="one", conn=conn)


class DonorDeferralRepository:
    """Data access repository for donor deferrals."""

    def create(self, donor_id: int, deferral_type: str, reason: str, start_date: str,
               end_date: Optional[str] = None, created_by_user_id: Optional[int] = None, 
               conn=None) -> int:
        """Insert a temporary or permanent deferral record."""
        query = """
            INSERT INTO donor_deferrals (donor_id, deferral_type, reason, start_date, end_date, created_by_user_id)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor = execute_query(
            query,
            (donor_id, deferral_type, reason.strip(), start_date, end_date, created_by_user_id),
            fetch="cursor",
            conn=conn
        )
        deferral_id = cursor.lastrowid
        cursor.close()
        return deferral_id

    def get_active_deferrals(self, donor_id: int, check_date: str, conn=None) -> List[Dict[str, Any]]:
        """
        Retrieve any active deferrals for a donor on a given date.
        Active if Permanent OR end_date >= check_date.
        """
        query = """
            SELECT deferral_id, donor_id, deferral_type, reason, start_date, end_date, created_by_user_id, created_at
            FROM donor_deferrals 
            WHERE donor_id = %s 
              AND (deferral_type = 'Permanent' OR (end_date IS NOT NULL AND end_date >= %s))
            ORDER BY deferral_id DESC
        """
        return execute_query(query, (donor_id, check_date), fetch="all", conn=conn)

    def list_by_donor(self, donor_id: int, conn=None) -> List[Dict[str, Any]]:
        """List all historical deferrals for a donor."""
        query = """
            SELECT deferral_id, donor_id, deferral_type, reason, start_date, end_date, created_by_user_id, created_at
            FROM donor_deferrals 
            WHERE donor_id = %s 
            ORDER BY start_date DESC, deferral_id DESC
        """
        return execute_query(query, (donor_id,), fetch="all", conn=conn)


class DonationHistoryRepository:
    """Helper repository to query historical donation collection dates for cooldown checks."""

    def get_latest_donation(self, donor_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve the most recent donation collection date and collection type for a donor."""
        query = """
            SELECT donation_id, donor_id, donation_date, collection_type, created_at
            FROM donations 
            WHERE donor_id = %s 
            ORDER BY donation_date DESC, donation_id DESC 
            LIMIT 1
        """
        return execute_query(query, (donor_id,), fetch="one", conn=conn)
