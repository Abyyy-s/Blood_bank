-- =============================================================================
-- Migration: 005_harden_clinical_foreign_keys.sql
-- Description: Harden clinical history foreign keys (donor_health & donor_deferrals)
--              to ON DELETE RESTRICT to protect medical audit records at the DB level.
-- =============================================================================

-- 1. Update donor_health -> donors FK to ON DELETE RESTRICT
ALTER TABLE donor_health DROP FOREIGN KEY fk_donor_health_donor;
ALTER TABLE donor_health ADD CONSTRAINT fk_donor_health_donor 
    FOREIGN KEY (donor_id) REFERENCES donors(donor_id) ON DELETE RESTRICT;

-- 2. Update donor_deferrals -> donors FK to ON DELETE RESTRICT
ALTER TABLE donor_deferrals DROP FOREIGN KEY fk_deferrals_donor;
ALTER TABLE donor_deferrals ADD CONSTRAINT fk_deferrals_donor 
    FOREIGN KEY (donor_id) REFERENCES donors(donor_id) ON DELETE RESTRICT;
