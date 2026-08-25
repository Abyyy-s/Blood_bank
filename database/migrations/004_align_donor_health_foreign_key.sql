-- =============================================================================
-- Migration: 004_align_donor_health_foreign_key.sql
-- Description: Align pre-existing donor_health foreign key to canonical donors table
-- =============================================================================

INSERT INTO donors (donor_id, name, age, gender, blood_group, phone, email, address, city, is_active, donor_type)
SELECT donor_id, name, age, gender, blood_group, phone, email, address, city, is_active, donor_type
FROM donor
ON DUPLICATE KEY UPDATE name=VALUES(name);

ALTER TABLE donor_health DROP FOREIGN KEY donor_health_ibfk_1;
ALTER TABLE donor_health ADD CONSTRAINT fk_donor_health_donor FOREIGN KEY (donor_id) REFERENCES donors(donor_id) ON DELETE CASCADE;
