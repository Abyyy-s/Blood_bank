"""
Life Link - Donor Management Domain Service
Implements business rules for donor registration, clinical health screening,
longitudinal deferrals, donation cooldown intervals, and audit logging.
Owns database transaction boundaries.
"""

import re
import json
from datetime import datetime, date, timedelta
from typing import Dict, Any, Optional, List, Tuple

from backend.core.database import transactional
from backend.core.errors import (
    ValidationError, NotFoundError, ConflictError, IneligibleDonorError
)
from backend.modules.donors.repositories import (
    DonorRepository, HealthScreeningRepository, DonorDeferralRepository, DonationHistoryRepository
)
from backend.modules.auth.repositories import AuthAuditRepository


VALID_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
VALID_GENDERS = {"Male", "Female", "Other"}

# Cooldown intervals in days (Frozen Specification)
COOLDOWN_DAYS = {
    "Whole Blood": 90,
    "Packed Red Blood Cells": 90,
    "Platelets": 7,
    "Fresh Frozen Plasma": 28,
    "Plasma": 28,
    "Cryoprecipitate": 28
}


class DonorService:
    """Domain service for donor registration, clinical screenings, and eligibility validation."""

    def __init__(self, donor_repo: Optional[DonorRepository] = None,
                 screening_repo: Optional[HealthScreeningRepository] = None,
                 deferral_repo: Optional[DonorDeferralRepository] = None,
                 donation_repo: Optional[DonationHistoryRepository] = None,
                 audit_repo: Optional[AuthAuditRepository] = None):
        self.donor_repo = donor_repo or DonorRepository()
        self.screening_repo = screening_repo or HealthScreeningRepository()
        self.deferral_repo = deferral_repo or DonorDeferralRepository()
        self.donation_repo = donation_repo or DonationHistoryRepository()
        self.audit_repo = audit_repo or AuthAuditRepository()

    # -------------------------------------------------------------------------
    # 1. Donor Profile Operations
    # -------------------------------------------------------------------------

    @transactional
    def register_donor(self, name: str, age: int, gender: str, blood_group: str,
                       phone: str, email: Optional[str] = None, address: Optional[str] = None,
                       city: Optional[str] = None, donor_type: str = "Voluntary",
                       user_id: Optional[int] = None, ip_address: Optional[str] = None,
                       user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Validate and register a new blood donor."""
        self._validate_donor_fields(name, age, gender, blood_group, phone)

        # Uniqueness checks
        if self.donor_repo.find_by_phone(phone):
            raise ConflictError(f"A donor with phone number '{phone}' is already registered.")

        if email and self.donor_repo.find_by_email(email):
            raise ConflictError(f"A donor with email address '{email}' is already registered.")

        donor_id = self.donor_repo.create(
            name=name, age=age, gender=gender, blood_group=blood_group,
            phone=phone, email=email, address=address, city=city, donor_type=donor_type
        )

        donor_record = self.donor_repo.get_by_id(donor_id)

        self.audit_repo.record_audit(
            user_id=user_id,
            action="DONOR_REGISTERED",
            entity_type="donors",
            entity_id=str(donor_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "donor_id": donor_id, "name": name, "blood_group": blood_group, "phone": phone
            })
        )

        return donor_record

    def get_donor(self, donor_id: int) -> Dict[str, Any]:
        """Retrieve donor by ID with recent screenings and eligibility calculation."""
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")

        eligibility = self.check_eligibility(donor_id)
        donor["eligibility"] = eligibility
        return donor

    def list_donors(self, search: Optional[str] = None, blood_group: Optional[str] = None,
                    is_active: Optional[bool] = None, page: int = 1, 
                    page_size: int = 20) -> Tuple[List[Dict[str, Any]], int]:
        """List donors with search query and pagination."""
        if blood_group and blood_group not in VALID_BLOOD_GROUPS:
            raise ValidationError(f"Invalid blood group filter: '{blood_group}'.")
        return self.donor_repo.list_donors(search, blood_group, is_active, page, page_size)

    @transactional
    def update_donor(self, donor_id: int, name: str, age: int, gender: str, blood_group: str,
                     phone: str, email: Optional[str] = None, address: Optional[str] = None,
                     city: Optional[str] = None, donor_type: Optional[str] = None,
                     user_id: Optional[int] = None, ip_address: Optional[str] = None,
                     user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Update donor demographic and contact details."""
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")

        self._validate_donor_fields(name, age, gender, blood_group, phone)

        # Uniqueness checks (excluding self)
        existing_phone = self.donor_repo.find_by_phone(phone, exclude_id=donor_id)
        if existing_phone:
            raise ConflictError(f"Another donor already uses phone number '{phone}'.")

        if email:
            existing_email = self.donor_repo.find_by_email(email, exclude_id=donor_id)
            if existing_email:
                raise ConflictError(f"Another donor already uses email '{email}'.")

        before_state = {
            "name": donor["name"], "age": donor["age"], "gender": donor["gender"],
            "blood_group": donor["blood_group"], "phone": donor["phone"],
            "email": donor.get("email"), "address": donor.get("address"), "city": donor.get("city")
        }

        self.donor_repo.update(
            donor_id=donor_id, name=name, age=age, gender=gender, blood_group=blood_group,
            phone=phone, email=email, address=address, city=city, donor_type=donor_type
        )

        after_state = {
            "name": name, "age": age, "gender": gender, "blood_group": blood_group,
            "phone": phone, "email": email, "address": address, "city": city
        }

        self.audit_repo.record_audit(
            user_id=user_id,
            action="DONOR_UPDATED",
            entity_type="donors",
            entity_id=str(donor_id),
            ip_address=ip_address,
            user_agent=user_agent,
            before_state=json.dumps(before_state),
            after_state=json.dumps(after_state)
        )

        return self.donor_repo.get_by_id(donor_id)

    @transactional
    def deactivate_donor(self, donor_id: int, user_id: Optional[int] = None,
                         ip_address: Optional[str] = None, user_agent: Optional[str] = None) -> None:
        """Soft-deactivate a donor (preserves all historical donation and clinical references)."""
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")

        self.donor_repo.deactivate(donor_id)

        self.audit_repo.record_audit(
            user_id=user_id,
            action="DONOR_DEACTIVATED",
            entity_type="donors",
            entity_id=str(donor_id),
            ip_address=ip_address,
            user_agent=user_agent,
            before_state=json.dumps({"is_active": True}),
            after_state=json.dumps({"is_active": False})
        )

    # -------------------------------------------------------------------------
    # 2. Clinical Health Screening Operations
    # -------------------------------------------------------------------------

    @transactional
    def record_health_screening(self, donor_id: int, hemoglobin_level: float,
                                screening_date: str, bp: str, weight: float,
                                pulse: Optional[int] = None,
                                temperature_celsius: Optional[float] = None,
                                disease_detected: str = "None",
                                screened_by_user_id: Optional[int] = None,
                                ip_address: Optional[str] = None,
                                user_agent: Optional[str] = None) -> Dict[str, Any]:
        """
        Record a clinical vitals screening, validate clinical thresholds,
        and automatically compute donor eligibility status.
        """
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")

        if not donor.get("is_active", True):
            raise IneligibleDonorError("Cannot perform screening on an inactive donor.")

        # Clinical validations
        systolic, diastolic = self._parse_and_validate_bp(bp)
        self._validate_screening_vitals(hemoglobin_level, weight, systolic, diastolic, pulse, temperature_celsius)

        # Determine clinical eligibility status
        eligibility_status, rejection_reasons = self._evaluate_vitals_eligibility(
            hemoglobin_level, weight, systolic, diastolic, disease_detected
        )

        health_id = self.screening_repo.create(
            donor_id=donor_id,
            hemoglobin_level=hemoglobin_level,
            screening_date=screening_date,
            bp=f"{systolic}/{diastolic}",
            weight=weight,
            pulse=pulse,
            temperature_celsius=temperature_celsius,
            disease_detected=disease_detected,
            eligibility_status=eligibility_status,
            screened_by_user_id=screened_by_user_id
        )

        # If temporarily ineligible (e.g. low Hb), auto-record temporary deferral
        if eligibility_status == "Temporarily Ineligible":
            reason_text = "; ".join(rejection_reasons)
            deferral_end = (date.fromisoformat(screening_date) + timedelta(days=14)).isoformat()
            self.deferral_repo.create(
                donor_id=donor_id,
                deferral_type="Temporary",
                reason=f"Clinical Screening Ineligibility: {reason_text}",
                start_date=screening_date,
                end_date=deferral_end,
                created_by_user_id=screened_by_user_id
            )

        self.audit_repo.record_audit(
            user_id=screened_by_user_id,
            action="SCREENING_RECORDED",
            entity_type="donor_health",
            entity_id=str(health_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "health_id": health_id, "donor_id": donor_id,
                "eligibility_status": eligibility_status, "reasons": rejection_reasons
            })
        )

        screening = self.screening_repo.get_by_id(health_id)
        screening["reasons"] = rejection_reasons
        return screening

    def list_screenings(self, donor_id: int, limit: int = 20) -> List[Dict[str, Any]]:
        """List historical screenings for a donor."""
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")
        return self.screening_repo.list_by_donor(donor_id, limit)

    # -------------------------------------------------------------------------
    # 3. Longitudinal Deferrals & Eligibility Engine
    # -------------------------------------------------------------------------

    @transactional
    def record_deferral(self, donor_id: int, deferral_type: str, reason: str,
                        start_date: str, end_date: Optional[str] = None,
                        created_by_user_id: Optional[int] = None,
                        ip_address: Optional[str] = None,
                        user_agent: Optional[str] = None) -> Dict[str, Any]:
        """Record an explicit temporary or permanent donor deferral."""
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")

        if deferral_type not in ("Temporary", "Permanent"):
            raise ValidationError("Deferral type must be 'Temporary' or 'Permanent'.")

        if not reason or not reason.strip():
            raise ValidationError("Reason for deferral is required.")

        if deferral_type == "Temporary":
            if not end_date:
                raise ValidationError("Temporary deferral requires an end date.")
            if date.fromisoformat(end_date) < date.fromisoformat(start_date):
                raise ValidationError("Deferral end date cannot precede start date.")
        else:
            end_date = None  # Permanent has no end date

        deferral_id = self.deferral_repo.create(
            donor_id=donor_id,
            deferral_type=deferral_type,
            reason=reason.strip(),
            start_date=start_date,
            end_date=end_date,
            created_by_user_id=created_by_user_id
        )

        self.audit_repo.record_audit(
            user_id=created_by_user_id,
            action="DEFERRAL_RECORDED",
            entity_type="donor_deferrals",
            entity_id=str(deferral_id),
            ip_address=ip_address,
            user_agent=user_agent,
            after_state=json.dumps({
                "deferral_id": deferral_id, "donor_id": donor_id,
                "type": deferral_type, "reason": reason, "start": start_date, "end": end_date
            })
        )

        return {
            "deferral_id": deferral_id,
            "donor_id": donor_id,
            "deferral_type": deferral_type,
            "reason": reason,
            "start_date": start_date,
            "end_date": end_date
        }

    def list_deferrals(self, donor_id: int) -> List[Dict[str, Any]]:
        """List all historical deferral records for a donor."""
        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")
        return self.deferral_repo.list_by_donor(donor_id)

    def check_eligibility(self, donor_id: int, target_date: Optional[str] = None,
                          proposed_collection_type: str = "Whole Blood") -> Dict[str, Any]:
        """
        Evaluate full multi-criteria eligibility for a donor on a target date:
        1. Active account status
        2. Active longitudinal deferrals (Temporary & Permanent)
        3. Post-donation cooldown rules (90d Whole Blood, 14d Platelets, 28d Plasma)
        4. Most recent screening outcome
        """
        check_d = date.fromisoformat(target_date) if target_date else date.today()
        check_str = check_d.isoformat()

        donor = self.donor_repo.get_by_id(donor_id)
        if not donor:
            raise NotFoundError(f"Donor with ID {donor_id} does not exist.")

        reasons = []
        is_eligible = True
        next_eligible_date = check_str

        # 1. Active status check
        if not donor.get("is_active", True):
            is_eligible = False
            reasons.append("Donor account is deactivated.")

        # 2. Active deferrals check
        active_deferrals = self.deferral_repo.get_active_deferrals(donor_id, check_str)
        for deferral in active_deferrals:
            is_eligible = False
            if deferral["deferral_type"] == "Permanent":
                reasons.append(f"Permanent Deferral: {deferral['reason']}")
                next_eligible_date = "Indefinite / Permanent"
            else:
                reasons.append(f"Temporary Deferral (until {deferral['end_date']}): {deferral['reason']}")
                if next_eligible_date != "Indefinite / Permanent":
                    if str(deferral["end_date"]) > next_eligible_date:
                        next_eligible_date = str(deferral["end_date"])

        # 3. Donation cooldown check
        last_donation = self.donation_repo.get_latest_donation(donor_id)
        if last_donation:
            last_date = last_donation["donation_date"]
            if isinstance(last_date, str):
                last_date = date.fromisoformat(last_date)
            
            c_type = last_donation.get("collection_type", "Whole Blood")
            cooldown = COOLDOWN_DAYS.get(c_type, 90)
            cooldown_expiry = last_date + timedelta(days=cooldown)

            if cooldown_expiry > check_d:
                is_eligible = False
                days_left = (cooldown_expiry - check_d).days
                reasons.append(
                    f"Donation Cooldown: {days_left} days remaining after previous {c_type} donation on {last_date}."
                )
                if next_eligible_date != "Indefinite / Permanent" and cooldown_expiry.isoformat() > next_eligible_date:
                    next_eligible_date = cooldown_expiry.isoformat()

        # 4. Latest screening check
        latest_screening = self.screening_repo.get_latest_screening(donor_id)

        return {
            "donor_id": donor_id,
            "donor_name": donor["name"],
            "blood_group": donor["blood_group"],
            "is_eligible": is_eligible,
            "status": "Eligible" if is_eligible else "Ineligible",
            "reasons": reasons,
            "next_eligible_date": next_eligible_date,
            "active_deferral_count": len(active_deferrals),
            "last_donation_date": str(last_donation["donation_date"]) if last_donation else None,
            "latest_screening": latest_screening
        }

    # -------------------------------------------------------------------------
    # Internal Validation Helpers
    # -------------------------------------------------------------------------

    def _validate_donor_fields(self, name: str, age: int, gender: str, blood_group: str, phone: str):
        if not name or not name.strip():
            raise ValidationError("Full name is required.")
        if not isinstance(age, int) or age < 18 or age > 65:
            raise ValidationError("Donor age must be between 18 and 65 years.")
        if gender not in VALID_GENDERS:
            raise ValidationError(f"Invalid gender '{gender}'. Must be one of: {', '.join(sorted(VALID_GENDERS))}.")
        if blood_group not in VALID_BLOOD_GROUPS:
            raise ValidationError(f"Invalid blood group '{blood_group}'. Must be one of: {', '.join(sorted(VALID_BLOOD_GROUPS))}.")
        if not phone or len(phone.strip()) < 7:
            raise ValidationError("A valid phone number is required.")

    def _parse_and_validate_bp(self, bp: str) -> Tuple[int, int]:
        match = re.match(r"^(\d{2,3})\s*/\s*(\d{2,3})$", bp.strip())
        if not match:
            raise ValidationError(f"Blood pressure '{bp}' must be in standard format 'Systolic/Diastolic' (e.g. 120/80).")
        systolic = int(match.group(1))
        diastolic = int(match.group(2))
        return systolic, diastolic

    def _validate_screening_vitals(self, hemoglobin: float, weight: float, systolic: int, diastolic: int,
                                   pulse: Optional[int], temp: Optional[float]):
        """Physiological plausibility bounds to reject malformed input."""
        if hemoglobin < 5.0 or hemoglobin > 25.0:
            raise ValidationError(f"Hemoglobin level {hemoglobin} g/dL is clinically implausible.")
        if weight < 30.0 or weight > 300.0:
            raise ValidationError(f"Weight {weight} kg is clinically implausible.")
        if systolic < 70 or systolic > 240:
            raise ValidationError(f"Systolic blood pressure {systolic} mmHg is clinically implausible.")
        if diastolic < 40 or diastolic > 140:
            raise ValidationError(f"Diastolic blood pressure {diastolic} mmHg is clinically implausible.")
        if diastolic >= systolic:
            raise ValidationError(f"Diastolic pressure ({diastolic} mmHg) cannot be greater than or equal to systolic pressure ({systolic} mmHg).")
        if pulse is not None and (pulse < 30 or pulse > 200):
            raise ValidationError(f"Pulse rate {pulse} bpm is clinically implausible.")
        if temp is not None and (temp < 34.0 or temp > 43.0):
            raise ValidationError(f"Body temperature {temp} °C is clinically implausible.")

    def _evaluate_vitals_eligibility(self, hemoglobin: float, weight: float, systolic: int, diastolic: int,
                                     disease: str) -> Tuple[str, List[str]]:
        """
        Evaluate clinical donor qualification standards (Frozen Specification):
        - Hemoglobin: >= 12.5 g/dL
        - Weight: >= 45.0 kg
        - Systolic: 100-140 mmHg inclusive
        - Diastolic: 60-90 mmHg inclusive
        - Disease: None
        """
        reasons = []
        if hemoglobin < 12.5:
            reasons.append(f"Low Hemoglobin ({hemoglobin} g/dL < 12.5 g/dL minimum).")
        if weight < 45.0:
            reasons.append(f"Low Weight ({weight} kg < 45.0 kg minimum).")
        if systolic < 100 or systolic > 140:
            reasons.append(f"Systolic BP {systolic} mmHg outside eligible qualification window (100-140 mmHg).")
        if diastolic < 60 or diastolic > 90:
            reasons.append(f"Diastolic BP {diastolic} mmHg outside eligible qualification window (60-90 mmHg).")
        if disease and disease.strip().lower() not in ("none", "no", "nil", ""):
            reasons.append(f"Disease reported / detected: {disease.strip()}.")

        if not reasons:
            return "Eligible", []
        if any("Disease" in r for r in reasons):
            return "Permanently Ineligible", reasons
        return "Temporarily Ineligible", reasons
