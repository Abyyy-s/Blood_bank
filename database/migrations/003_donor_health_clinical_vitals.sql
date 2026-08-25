-- =============================================================================
-- Migration: 003_donor_health_clinical_vitals.sql
-- Description: Align pre-existing donor_health table with canonical schema
--              (pulse, temperature_celsius, screened_by_user_id, created_at, enum status)
-- =============================================================================

ALTER TABLE donor_health 
ADD COLUMN IF NOT EXISTS pulse INT NULL,
ADD COLUMN IF NOT EXISTS temperature_celsius DECIMAL(4,1) NULL,
ADD COLUMN IF NOT EXISTS screened_by_user_id INT NULL,
ADD COLUMN IF NOT EXISTS created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
MODIFY COLUMN eligibility_status ENUM('Eligible', 'Temporarily Ineligible', 'Permanently Ineligible') NOT NULL DEFAULT 'Eligible';
