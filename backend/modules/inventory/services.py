"""
Life Link - Inventory & Blood Units Domain Service
Implements business rules for donation collection intake, serialized physical blood units,
component-specific expiry lifespans, and derived inventory cache synchronization.
Owns database transaction boundaries.
"""

import json
from datetime import datetime, date, timedelta
from typing import Dict, Any, Optional, List, Tuple

from backend.core.database import transactional
from backend.core.security import generate_unit_number
from backend.core.errors import (
    ValidationError, NotFoundError, ConflictError, IneligibleDonorError
)
from backend.modules.donors.repositories import DonorRepository, HealthScreeningRepository
from backend.modules.donors.services import DonorService
from backend.modules.inventory.repositories import (
    DonationRepository, BloodUnitRepository, InventoryCacheRepository
)
from backend.modules.auth.repositories import AuthAuditRepository


# Component specifications & shelf-life according to canonical blood banking standards
COMPONENT_SPECIFICATIONS = {
    "Whole Blood": {
        "expiry_days": 35,
        "default_volume_ml": 450,
        "storage_temp": "2-6°C"
    },
    "Packed Red Blood Cells": {
        "expiry_days": 42,
        "default_volume_ml": 300,
        "storage_temp": "2-6°C"
    },
    "Fresh Frozen Plasma": {
        "expiry_days": 365,
        "default_volume_ml": 200,
        "storage_temp": "≤ -18°C"
    },
    "Platelets": {
        "expiry_days": 5,
        "default_volume_ml": 50,
        "storage_temp": "20-24°C with agitation"
    },
    "Cryoprecipitate": {
        "expiry_days": 365,
        "default_volume_ml": 15,
        "storage_temp": "≤ -18°C"
    }
}


class InventoryService:
    """Domain service for donation intake, blood unit lifecycle, and cache synchronization."""

    def __init__(self, donation_repo: Optional[DonationRepository] = None,
                 unit_repo: Optional[BloodUnitRepository] = None,
                 cache_repo: Optional[InventoryCacheRepository] = None,
                 donor_repo: Optional[DonorRepository] = None,
                 screening_repo: Optional[HealthScreeningRepository] = None,
                 donor_service: Optional[DonorService] = None,
                 audit_repo: Optional[AuthAuditRepository] = None):
        self.donation_repo = donation_repo or DonationRepository()
        self.unit_repo = unit_repo or BloodUnitRepository()
        self.cache_repo = cache_repo or InventoryCacheRepository()
        self.donor_repo = donor_repo or DonorRepository()
        self.screening_repo = screening_repo or HealthScreeningRepository()
        self.donor_service = donor_service or DonorService()
        self.audit_repo = audit_repo or AuthAuditRepository()

    # -------------------------------------------------------------------------
    # 1. Donation Intake & Quarantined Unit Generation
    # -------------------------------------------------------------------------

    @transactional
    def intake_donation(self, donor_id: int, bank_id: int,
                        donation_date: Optional[str] = None,
                        collection_type: str = "Whole Blood",
                        volume_ml: int = 450,
                        screening_id: Optional[int] = None,
                        derived_components: Optional[List[str]] = None,
                        user_id: Optional[int] = None,
                        ip_address: Optional[str] = None,
                        user_agent: Optional[str] = None) -> Dict[str, Any]:
        """
        Execute atomic donation intake workflow:
        1. Verify donor is active and clinically eligible (cooldown + deferrals).
        2. Verify clinical health screening exists and is Eligible.
        3. Insert donation collection record.
        4. Generate serialized physical blood units (all initially 'Quarantined').
        5. Atomically update derived inventory_cache quarantined counters.
        6. Write immutable audit events.
        """
        d_date_obj = date.fromisoformat(donation_date) if donation_date else date.today()
        d_date_str = d_date_obj.isoformat()

        # 1. Verify donor existence and active state
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")
        if not donor.get("is_active", True):
            raise IneligibleDonorError("Cannot accept donation from a deactivated donor.")

        # 2. Multi-criteria eligibility check (cooldowns & deferrals)
        eligibility = self.donor_service.check_eligibility(
            donor_id=donor_id,
            target_date=d_date_str,
            proposed_collection_type=collection_type
        )
        if not eligibility["is_eligible"]:
            reasons_joined = "; ".join(eligibility["reasons"])
            raise IneligibleDonorError(f"Donor is currently ineligible for donation: {reasons_joined}")

        # 3. Verify screening
        if screening_id:
            screening = self.screening_repo.get_by_id(screening_id)
            if not screening or screening["donor_id"] != donor_id:
                raise ValidationError("Specified screening record does not match donor.")
            if screening["eligibility_status"] != "Eligible":
                raise IneligibleDonorError("Clinical health screening indicates donor is not eligible.")
        else:
            screening = self.screening_repo.get_latest_screening(donor_id)
            if not screening:
                raise ValidationError("No clinical health screening found for donor. Screening must precede donation.")
            if screening["eligibility_status"] != "Eligible":
                raise IneligibleDonorError("Latest clinical health screening indicates donor is not eligible.")
            screening_id = screening["health_id"]

        # 4. Insert donation record
        donation_id = self.donation_repo.create(
            donor_id=donor_id,
            blood_group=donor["blood_group"],
            bank_id=bank_id,
            screening_id=screening_id,
            donation_date=d_date_str,
            collection_type=collection_type,
            volume_ml=volume_ml,
            collected_by_user_id=user_id
        )

        # 5. Determine components to generate
        components_to_create = derived_components or [collection_type]
        for c_type in components_to_create:
            if c_type not in COMPONENT_SPECIFICATIONS:
                raise ValidationError(f"Invalid component type: '{c_type}'. Supported types: {list(COMPONENT_SPECIFICATIONS.keys())}")

        created_units = []
        for c_type in components_to_create:
            spec = COMPONENT_SPECIFICATIONS[c_type]
            unit_number = generate_unit_number(bank_id=bank_id, component_type=c_type)
            expiry_date = (d_date_obj + timedelta(days=spec["expiry_days"])).isoformat()
            unit_vol = spec["default_volume_ml"] if len(components_to_create) > 1 else volume_ml

            unit_id = self.unit_repo.create(
                unit_number=unit_number,
                donation_id=donation_id,
                bank_id=bank_id,
                blood_group=donor["blood_group"],
                component_type=c_type,
                volume_ml=unit_vol,
                collection_date=d_date_str,
                expiry_date=expiry_date,
                status="Quarantined",
                quarantine_reason="Pending Laboratory TTI Testing"
            )

            # Synchronize derived inventory cache counter
            self.cache_repo.increment_quarantined(
                bank_id=bank_id,
                blood_group=donor["blood_group"],
                component_type=c_type,
                count=1
            )

            unit_record = self.unit_repo.get_by_id(unit_id)
            created_units.append(unit_record)

            self.audit_repo.record_audit(
                user_id=user_id,
                action="UNIT_CREATED",
                entity_type="blood_units",
                entity_id=str(unit_id),
                ip_address=ip_address,
                user_agent=user_agent,
                after_state=json.dumps({
                    "unit_id": unit_id, "unit_number": unit_number,
                    "donation_id": donation_id, "status": "Quarantined",
                    "blood_group": donor["blood_group"], "component_type": c_type
                })
            )

        # Audit donation intake
        self.audit_repo.record_audit(
            user_id=user_id,
            action="DONATION_INTAKE",
            entity_type="donations",
            entity_id=str(donation_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "donation_id": donation_id, "donor_id": donor_id,
                "blood_group": donor["blood_group"], "units_generated": len(created_units)
            })
        )

        donation_record = self.donation_repo.get_by_id(donation_id)
        return {
            "donation": donation_record,
            "blood_units": created_units
        }

    # -------------------------------------------------------------------------
    # 2. Queries & Summaries
    # -------------------------------------------------------------------------

    def get_donation(self, donation_id: int) -> Dict[str, Any]:
        """Retrieve donation intake record with child blood units."""
        donation = self.donation_repo.get_by_id(donation_id)
        if not donation:
            raise NotFoundError(f"Donation with ID {donation_id} does not exist.")
        units = self.unit_repo.list_by_donation_id(donation_id)
        donation["blood_units"] = units
        return donation

    def list_donations(self, bank_id: Optional[int] = None, donor_id: Optional[int] = None,
                       blood_group: Optional[str] = None, page: int = 1,
                       page_size: int = 20) -> Tuple[List[Dict[str, Any]], int]:
        """List donation records with pagination."""
        return self.donation_repo.list_donations(bank_id, donor_id, blood_group, page, page_size)

    def get_blood_unit(self, unit_id_or_number: Any) -> Dict[str, Any]:
        """Retrieve physical blood unit by ID or serialized unit number."""
        if isinstance(unit_id_or_number, int) or (isinstance(unit_id_or_number, str) and unit_id_or_number.isdigit()):
            unit = self.unit_repo.get_by_id(int(unit_id_or_number))
        else:
            unit = self.unit_repo.get_by_unit_number(str(unit_id_or_number))

        if not unit:
            raise NotFoundError(f"Blood unit '{unit_id_or_number}' does not exist.")
        return unit

    def list_blood_units(self, bank_id: Optional[int] = None, blood_group: Optional[str] = None,
                         component_type: Optional[str] = None, status: Optional[str] = None,
                         is_active: Optional[bool] = None, page: int = 1,
                         page_size: int = 20) -> Tuple[List[Dict[str, Any]], int]:
        """List physical blood units with filtering and pagination."""
        return self.unit_repo.list_units(bank_id, blood_group, component_type, status, is_active, page, page_size)

    def get_inventory_summary(self, bank_id: Optional[int] = None,
                              blood_group: Optional[str] = None,
                              component_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """Retrieve O(1) inventory cache summary."""
        return self.cache_repo.get_summary(bank_id, blood_group, component_type)

    @transactional
    def reconcile_cache(self, bank_id: Optional[int] = None) -> None:
        """Force reconciliation of inventory_cache counters from physical blood_units."""
        self.cache_repo.reconcile_cache(bank_id)
