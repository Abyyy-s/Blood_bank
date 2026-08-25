"""
Life Link - Laboratory & TTI Testing Domain Service
Implements mandatory infectious disease screening (HIV, HBV, HCV, Syphilis, Malaria)
and confirmatory ABO/Rh blood grouping on donation specimens.
Controls atomic Quarantine -> Available release or Quarantine -> Discarded workflows.
Owns database transaction boundaries.
"""

import json
from datetime import datetime, date
from typing import Dict, Any, Optional, List, Tuple

from backend.core.database import transactional
from backend.core.errors import (
    ValidationError, NotFoundError, ConflictError
)
from backend.modules.lab.repositories import LabTestRepository
from backend.modules.inventory.repositories import (
    DonationRepository, BloodUnitRepository, InventoryCacheRepository
)
from backend.modules.donors.repositories import DonorDeferralRepository
from backend.modules.auth.repositories import AuthAuditRepository


VALID_TEST_STATUSES = {"Negative", "Positive", "Indeterminate"}
VALID_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}


class LabTestingService:
    """Domain service for laboratory testing and infectious disease quarantine gating."""

    def __init__(self, lab_repo: Optional[LabTestRepository] = None,
                 donation_repo: Optional[DonationRepository] = None,
                 unit_repo: Optional[BloodUnitRepository] = None,
                 cache_repo: Optional[InventoryCacheRepository] = None,
                 deferral_repo: Optional[DonorDeferralRepository] = None,
                 audit_repo: Optional[AuthAuditRepository] = None):
        self.lab_repo = lab_repo or LabTestRepository()
        self.donation_repo = donation_repo or DonationRepository()
        self.unit_repo = unit_repo or BloodUnitRepository()
        self.cache_repo = cache_repo or InventoryCacheRepository()
        self.deferral_repo = deferral_repo or DonorDeferralRepository()
        self.audit_repo = audit_repo or AuthAuditRepository()

    @transactional
    def record_lab_test(self, donation_id: int, hiv_status: str, hbv_status: str,
                        hcv_status: str, syphilis_status: str, malaria_status: str,
                        confirmatory_blood_group: str, test_date: Optional[str] = None,
                        remarks: Optional[str] = None, tested_by_user_id: Optional[int] = None,
                        ip_address: Optional[str] = None,
                        user_agent: Optional[str] = None) -> Dict[str, Any]:
        """
        Record specimen laboratory testing outcomes and atomically execute Quarantine Gate:
        1. Verify donation existence and test uniqueness.
        2. Validate test outcome statuses and confirmatory blood group.
        3. Evaluate release rule:
           - All 5 TTI tests 'Negative' + Confirmatory ABO matches donation -> Overall PASSED
             -> Quarantined child units transition to 'Available' (or 'Expired' if past shelf-life)
             -> inventory_cache counters updated atomically.
           - Any TTI test != 'Negative' OR Confirmatory ABO mismatches -> Overall FAILED
             -> Quarantined child units transition to 'Discarded' with reason
             -> inventory_cache quarantined counters decremented
             -> Auto-record permanent donor deferral if infection detected.
        4. Insert lab_tests record.
        5. Write audit events.
        """
        test_dt_str = test_date or datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        # 1. Verify donation
        donation = self.donation_repo.get_by_id(donation_id)
        if not donation:
            raise NotFoundError(f"Donation with ID {donation_id} does not exist.")

        # 2. Verify uniqueness (one lab test record per donation specimen)
        existing_test = self.lab_repo.get_by_donation_id(donation_id)
        if existing_test:
            raise ConflictError(f"Laboratory test results have already been recorded for donation {donation_id}.")

        # 3. Validate test parameter values
        test_map = {
            "HIV": hiv_status,
            "HBV": hbv_status,
            "HCV": hcv_status,
            "Syphilis": syphilis_status,
            "Malaria": malaria_status
        }
        for test_name, status_val in test_map.items():
            if status_val not in VALID_TEST_STATUSES:
                raise ValidationError(
                    f"Invalid outcome '{status_val}' for {test_name}. Must be one of: {', '.join(sorted(VALID_TEST_STATUSES))}."
                )

        if confirmatory_blood_group not in VALID_BLOOD_GROUPS:
            raise ValidationError(
                f"Invalid confirmatory blood group '{confirmatory_blood_group}'. Must be one of: {', '.join(sorted(VALID_BLOOD_GROUPS))}."
            )

        # 4. Evaluate Quarantine Gate & Release Rule
        failure_reasons = []
        for test_name, status_val in test_map.items():
            if status_val != "Negative":
                failure_reasons.append(f"{test_name} {status_val}")

        if confirmatory_blood_group != donation["blood_group"]:
            failure_reasons.append(
                f"Blood Group Mismatch (Confirmed {confirmatory_blood_group} vs Stated {donation['blood_group']})"
            )

        child_units = self.unit_repo.list_by_donation_id(donation_id)
        today_date = date.today()

        if not failure_reasons:
            overall_tti_status = "Passed"
            # Quarantine -> Available
            for unit in child_units:
                if unit["status"] == "Quarantined":
                    u_expiry = unit["expiry_date"]
                    if isinstance(u_expiry, str):
                        u_expiry = date.fromisoformat(u_expiry)

                    if u_expiry >= today_date:
                        # Release to Available
                        self.unit_repo.update_status(unit["unit_id"], status="Available", quarantine_reason=None)
                        self.cache_repo.quarantine_to_available(
                            bank_id=unit["bank_id"],
                            blood_group=unit["blood_group"],
                            component_type=unit["component_type"],
                            count=1
                        )
                        self.audit_repo.record_audit(
                            user_id=tested_by_user_id,
                            action="UNIT_RELEASED",
                            entity_type="blood_units",
                            entity_id=str(unit["unit_id"]),
                            ip_address=ip_address,
                            user_agent=user_agent,
                            after_state=json.dumps({
                                "unit_id": unit["unit_id"], "unit_number": unit["unit_number"],
                                "status": "Available", "donation_id": donation_id
                            })
                        )
                    else:
                        # Expired while in quarantine
                        self.unit_repo.update_status(unit["unit_id"], status="Expired", quarantine_reason="Expired during quarantine")
                        self.cache_repo.decrement_quarantined(
                            bank_id=unit["bank_id"],
                            blood_group=unit["blood_group"],
                            component_type=unit["component_type"],
                            count=1
                        )
                        self.audit_repo.record_audit(
                            user_id=tested_by_user_id,
                            action="UNIT_STATUS_CHANGE",
                            entity_type="blood_units",
                            entity_id=str(unit["unit_id"]),
                            ip_address=ip_address,
                            user_agent=user_agent,
                            after_state=json.dumps({
                                "unit_id": unit["unit_id"], "status": "Expired"
                            })
                        )
        else:
            overall_tti_status = "Failed"
            discard_reason = f"TTI Failed: {'; '.join(failure_reasons)}"

            # Quarantine -> Discarded
            for unit in child_units:
                if unit["status"] == "Quarantined":
                    self.unit_repo.update_status(
                        unit["unit_id"],
                        status="Discarded",
                        quarantine_reason=discard_reason
                    )
                    self.cache_repo.decrement_quarantined(
                        bank_id=unit["bank_id"],
                        blood_group=unit["blood_group"],
                        component_type=unit["component_type"],
                        count=1
                    )
                    self.audit_repo.record_audit(
                        user_id=tested_by_user_id,
                        action="UNIT_DISCARDED",
                        entity_type="blood_units",
                        entity_id=str(unit["unit_id"]),
                        ip_address=ip_address,
                        user_agent=user_agent,
                        after_state=json.dumps({
                            "unit_id": unit["unit_id"], "unit_number": unit["unit_number"],
                            "status": "Discarded", "reason": discard_reason
                        })
                    )

            # Auto-record permanent deferral on donor for reactive infectious diseases
            infectious_findings = [r for r in failure_reasons if not r.startswith("Blood Group Mismatch")]
            if infectious_findings:
                self.deferral_repo.create(
                    donor_id=donation["donor_id"],
                    deferral_type="Permanent",
                    reason=f"Laboratory TTI Screen Reactive: {'; '.join(infectious_findings)}",
                    start_date=today_date.isoformat(),
                    end_date=None,
                    created_by_user_id=tested_by_user_id
                )

        # 5. Insert lab_tests record
        test_id = self.lab_repo.create(
            donation_id=donation_id,
            tested_by_user_id=tested_by_user_id,
            test_date=test_dt_str,
            hiv_status=hiv_status,
            hbv_status=hbv_status,
            hcv_status=hcv_status,
            syphilis_status=syphilis_status,
            malaria_status=malaria_status,
            confirmatory_blood_group=confirmatory_blood_group,
            overall_tti_status=overall_tti_status,
            remarks=remarks
        )

        # Audit lab test recording
        self.audit_repo.record_audit(
            user_id=tested_by_user_id,
            action="LAB_TEST_RECORDED",
            entity_type="lab_tests",
            entity_id=str(test_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "test_id": test_id, "donation_id": donation_id,
                "overall_tti_status": overall_tti_status, "reasons": failure_reasons
            })
        )

        lab_test_record = self.lab_repo.get_by_id(test_id)
        updated_units = self.unit_repo.list_by_donation_id(donation_id)

        return {
            "lab_test": lab_test_record,
            "overall_tti_status": overall_tti_status,
            "failure_reasons": failure_reasons,
            "child_units": updated_units
        }

    def get_lab_test(self, test_id: int) -> Dict[str, Any]:
        """Retrieve laboratory test by ID."""
        test = self.lab_repo.get_by_id(test_id)
        if not test:
            raise NotFoundError(f"Laboratory test with ID {test_id} does not exist.")
        return test

    def get_by_donation(self, donation_id: int) -> Optional[Dict[str, Any]]:
        """Retrieve laboratory test for a specific donation."""
        return self.lab_repo.get_by_donation_id(donation_id)

    def list_lab_tests(self, overall_tti_status: Optional[str] = None,
                       page: int = 1, page_size: int = 20) -> Tuple[List[Dict[str, Any]], int]:
        """List laboratory tests with pagination."""
        return self.lab_repo.list_tests(overall_tti_status, page, page_size)
