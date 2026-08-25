"""
Life Link - Laboratory & TTI Testing Data Access Repository
Contains parameterized SQL operations for laboratory infectious disease screenings.
Repositories NEVER own transactions or call commit/rollback.
"""

from typing import Optional, Dict, Any, List, Tuple
from backend.core.database import execute_query


class LabTestRepository:
    """Data access repository for donation infectious-disease lab test results."""

    def create(self, donation_id: int, tested_by_user_id: Optional[int], test_date: str,
               hiv_status: str, hbv_status: str, hcv_status: str, syphilis_status: str,
               malaria_status: str, confirmatory_blood_group: str,
               overall_tti_status: str, remarks: Optional[str] = None, conn=None) -> int:
        """Insert a laboratory test result record and return generated test_id."""
        query = """
            INSERT INTO lab_tests (donation_id, tested_by_user_id, test_date, hiv_status, 
                                   hbv_status, hcv_status, syphilis_status, malaria_status, 
                                   confirmatory_blood_group, overall_tti_status, remarks)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        cursor = execute_query(
            query,
            (donation_id, tested_by_user_id, test_date, hiv_status,
             hbv_status, hcv_status, syphilis_status, malaria_status,
             confirmatory_blood_group, overall_tti_status, remarks),
            fetch="cursor",
            conn=conn
        )
        test_id = cursor.lastrowid
        cursor.close()
        return test_id

    def get_by_id(self, test_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve laboratory test by primary ID."""
        query = """
            SELECT lt.test_id, lt.donation_id, lt.tested_by_user_id, lt.test_date, 
                   lt.hiv_status, lt.hbv_status, lt.hcv_status, lt.syphilis_status, 
                   lt.malaria_status, lt.confirmatory_blood_group, lt.overall_tti_status, 
                   lt.remarks, lt.created_at, d.blood_group AS stated_blood_group,
                   d.donation_date, u.name AS tester_name
            FROM lab_tests lt
            JOIN donations d ON lt.donation_id = d.donation_id
            LEFT JOIN users u ON lt.tested_by_user_id = u.id
            WHERE lt.test_id = %s
        """
        return execute_query(query, (test_id,), fetch="one", conn=conn)

    def get_by_donation_id(self, donation_id: int, conn=None) -> Optional[Dict[str, Any]]:
        """Retrieve laboratory test by unique donation_id."""
        query = """
            SELECT lt.test_id, lt.donation_id, lt.tested_by_user_id, lt.test_date, 
                   lt.hiv_status, lt.hbv_status, lt.hcv_status, lt.syphilis_status, 
                   lt.malaria_status, lt.confirmatory_blood_group, lt.overall_tti_status, 
                   lt.remarks, lt.created_at, d.blood_group AS stated_blood_group,
                   d.donation_date, u.name AS tester_name
            FROM lab_tests lt
            JOIN donations d ON lt.donation_id = d.donation_id
            LEFT JOIN users u ON lt.tested_by_user_id = u.id
            WHERE lt.donation_id = %s
        """
        return execute_query(query, (donation_id,), fetch="one", conn=conn)

    def list_tests(self, overall_tti_status: Optional[str] = None,
                   page: int = 1, page_size: int = 20, conn=None) -> Tuple[List[Dict[str, Any]], int]:
        """List laboratory tests with optional status filter and pagination."""
        conditions = []
        params = []

        if overall_tti_status:
            conditions.append("lt.overall_tti_status = %s")
            params.append(overall_tti_status)

        where_clause = " WHERE " + " AND ".join(conditions) if conditions else ""

        count_query = f"SELECT COUNT(*) FROM lab_tests lt{where_clause}"
        total = execute_query(count_query, params, fetch="scalar", conn=conn) or 0

        offset = (page - 1) * page_size
        items_query = f"""
            SELECT lt.test_id, lt.donation_id, lt.tested_by_user_id, lt.test_date, 
                   lt.hiv_status, lt.hbv_status, lt.hcv_status, lt.syphilis_status, 
                   lt.malaria_status, lt.confirmatory_blood_group, lt.overall_tti_status, 
                   lt.remarks, lt.created_at, d.blood_group AS stated_blood_group,
                   d.donation_date, u.name AS tester_name
            FROM lab_tests lt
            JOIN donations d ON lt.donation_id = d.donation_id
            LEFT JOIN users u ON lt.tested_by_user_id = u.id
            {where_clause}
            ORDER BY lt.test_date DESC, lt.test_id DESC
            LIMIT %s OFFSET %s
        """
        items = execute_query(items_query, params + [page_size, offset], fetch="all", conn=conn)
        return items, total
