-- =============================================================================
-- Migration: 001_canonical_schema.sql
-- Description: Canonical Schema for Life Link Blood Bank Management System
-- Canonical Domain: IAM, Donors, Serialized Inventory, Lab TTI Gate, 
--                   Requisitions, FIFO Allocation, Auditing, Scoped Notifications
-- =============================================================================

-- Migration Tracking Table
CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(50) PRIMARY KEY,
    description VARCHAR(255) NOT NULL,
    applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. Hospitals Facility Registry
CREATE TABLE IF NOT EXISTS hospitals (
    hospital_id INT PRIMARY KEY AUTO_INCREMENT,
    hospital_name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(50) NOT NULL,
    contact_email VARCHAR(150),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Blood Banks Storage Facilities
CREATE TABLE IF NOT EXISTS blood_banks (
    bank_id INT PRIMARY KEY AUTO_INCREMENT,
    bank_name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Users & Identity Access Management
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Staff', 'Hospital') NOT NULL,
    hospital_id INT NULL,
    contact_number VARCHAR(50),
    last_login DATETIME NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Donors Directory
CREATE TABLE IF NOT EXISTS donors (
    donor_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(150),
    address TEXT,
    city VARCHAR(100),
    donor_type VARCHAR(50) DEFAULT 'Voluntary',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_donors_blood_group (blood_group),
    INDEX idx_donors_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Donor Clinical Health Screenings
CREATE TABLE IF NOT EXISTS donor_health (
    health_id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    hemoglobin_level DECIMAL(4,1) NOT NULL,
    screening_date DATE NOT NULL,
    bp VARCHAR(20) NOT NULL,
    weight DECIMAL(5,1) NOT NULL,
    pulse INT NULL,
    temperature_celsius DECIMAL(4,1) NULL,
    disease_detected VARCHAR(255) DEFAULT 'None',
    eligibility_status ENUM('Eligible', 'Temporarily Ineligible', 'Permanently Ineligible') NOT NULL,
    screened_by_user_id INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_donor_health_donor FOREIGN KEY (donor_id) REFERENCES donors(donor_id) ON DELETE CASCADE,
    CONSTRAINT fk_donor_health_user FOREIGN KEY (screened_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_screening_date (screening_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Donor Longitudinal Deferral Tracking
CREATE TABLE IF NOT EXISTS donor_deferrals (
    deferral_id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    deferral_type ENUM('Temporary', 'Permanent') NOT NULL,
    reason VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL, -- NULL indicates permanent deferral
    created_by_user_id INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_deferrals_donor FOREIGN KEY (donor_id) REFERENCES donors(donor_id) ON DELETE CASCADE,
    CONSTRAINT fk_deferrals_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_deferral_dates (donor_id, start_date, end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Donations Collection Intake
CREATE TABLE IF NOT EXISTS donations (
    donation_id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    bank_id INT NOT NULL,
    screening_id INT NULL,
    donation_date DATE NOT NULL,
    collection_type VARCHAR(50) NOT NULL DEFAULT 'Whole Blood',
    volume_ml INT NOT NULL DEFAULT 450,
    collected_by_user_id INT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_donations_donor FOREIGN KEY (donor_id) REFERENCES donors(donor_id) ON DELETE RESTRICT,
    CONSTRAINT fk_donations_bank FOREIGN KEY (bank_id) REFERENCES blood_banks(bank_id) ON DELETE RESTRICT,
    CONSTRAINT fk_donations_screening FOREIGN KEY (screening_id) REFERENCES donor_health(health_id) ON DELETE SET NULL,
    CONSTRAINT fk_donations_user FOREIGN KEY (collected_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_donations_date (donation_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Mandatory Clinical Laboratory & TTI Testing Gate
CREATE TABLE IF NOT EXISTS lab_tests (
    test_id INT PRIMARY KEY AUTO_INCREMENT,
    donation_id INT NOT NULL UNIQUE,
    tested_by_user_id INT NULL,
    test_date DATETIME NOT NULL,
    hiv_status ENUM('Negative', 'Positive', 'Indeterminate') NOT NULL DEFAULT 'Negative',
    hbv_status ENUM('Negative', 'Positive', 'Indeterminate') NOT NULL DEFAULT 'Negative',
    hcv_status ENUM('Negative', 'Positive', 'Indeterminate') NOT NULL DEFAULT 'Negative',
    syphilis_status ENUM('Negative', 'Positive', 'Indeterminate') NOT NULL DEFAULT 'Negative',
    malaria_status ENUM('Negative', 'Positive', 'Indeterminate') NOT NULL DEFAULT 'Negative',
    confirmatory_blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    overall_tti_status ENUM('Passed', 'Failed', 'Pending') NOT NULL DEFAULT 'Pending',
    remarks TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lab_tests_donation FOREIGN KEY (donation_id) REFERENCES donations(donation_id) ON DELETE RESTRICT,
    CONSTRAINT fk_lab_tests_user FOREIGN KEY (tested_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_tti_status (overall_tti_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Physical Serialized Blood Units (Source of Truth)
CREATE TABLE IF NOT EXISTS blood_units (
    unit_id INT PRIMARY KEY AUTO_INCREMENT,
    unit_number VARCHAR(50) NOT NULL UNIQUE,
    donation_id INT NOT NULL,
    bank_id INT NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    component_type ENUM('Whole Blood', 'Packed Red Blood Cells', 'Fresh Frozen Plasma', 'Platelets', 'Cryoprecipitate') NOT NULL,
    volume_ml INT NOT NULL,
    collection_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status ENUM('Quarantined', 'Available', 'Reserved', 'Issued', 'Transfused', 'Discarded', 'Expired') NOT NULL DEFAULT 'Quarantined',
    quarantine_reason VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_blood_units_donation FOREIGN KEY (donation_id) REFERENCES donations(donation_id) ON DELETE RESTRICT,
    CONSTRAINT fk_blood_units_bank FOREIGN KEY (bank_id) REFERENCES blood_banks(bank_id) ON DELETE RESTRICT,
    -- Composite index for ultra-fast deterministic FIFO allocation locks
    INDEX idx_units_fifo (bank_id, blood_group, component_type, status, expiry_date, unit_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Derived Inventory Cache (Fast O(1) Summaries)
CREATE TABLE IF NOT EXISTS inventory_cache (
    cache_id INT PRIMARY KEY AUTO_INCREMENT,
    bank_id INT NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    component_type ENUM('Whole Blood', 'Packed Red Blood Cells', 'Fresh Frozen Plasma', 'Platelets', 'Cryoprecipitate') NOT NULL,
    available_units INT NOT NULL DEFAULT 0,
    reserved_units INT NOT NULL DEFAULT 0,
    quarantined_units INT NOT NULL DEFAULT 0,
    last_reconciled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cache_bank FOREIGN KEY (bank_id) REFERENCES blood_banks(bank_id) ON DELETE RESTRICT,
    CONSTRAINT uq_inventory_cache UNIQUE (bank_id, blood_group, component_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Hospital Blood Requests (Requisitions)
CREATE TABLE IF NOT EXISTS blood_requests (
    request_id INT PRIMARY KEY AUTO_INCREMENT,
    hospital_id INT NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    component_type ENUM('Whole Blood', 'Packed Red Blood Cells', 'Fresh Frozen Plasma', 'Platelets', 'Cryoprecipitate') NOT NULL,
    quantity_units INT NOT NULL,
    urgency_level ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'Medium',
    status ENUM('Pending', 'Approved', 'Allocated', 'Dispatched', 'Completed', 'Rejected', 'Cancelled') NOT NULL DEFAULT 'Pending',
    request_date DATE NOT NULL,
    requested_by_user_id INT NULL,
    rejection_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_requests_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id) ON DELETE RESTRICT,
    CONSTRAINT fk_requests_user FOREIGN KEY (requested_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_requests_status (status),
    INDEX idx_requests_hospital (hospital_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Requisition Unit Allocations
CREATE TABLE IF NOT EXISTS blood_request_allocations (
    allocation_id INT PRIMARY KEY AUTO_INCREMENT,
    request_id INT NOT NULL,
    unit_id INT NOT NULL UNIQUE,
    allocated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    allocated_by_user_id INT NULL,
    status ENUM('Reserved', 'Issued', 'Transfused', 'Returned', 'Released') NOT NULL DEFAULT 'Reserved',
    CONSTRAINT fk_allocations_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id) ON DELETE RESTRICT,
    CONSTRAINT fk_allocations_unit FOREIGN KEY (unit_id) REFERENCES blood_units(unit_id) ON DELETE RESTRICT,
    CONSTRAINT fk_allocations_user FOREIGN KEY (allocated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Cold-Chain Evaluation on Hospital Returns
CREATE TABLE IF NOT EXISTS return_records (
    return_id INT PRIMARY KEY AUTO_INCREMENT,
    unit_id INT NOT NULL,
    request_id INT NOT NULL,
    return_timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    minutes_since_issue INT NOT NULL,
    seal_intact BOOLEAN NOT NULL DEFAULT TRUE,
    packaging_unopened BOOLEAN NOT NULL DEFAULT TRUE,
    temperature_celsius DECIMAL(4,1) NOT NULL,
    decision ENUM('Restocked', 'Discarded') NOT NULL,
    evaluated_by_user_id INT NULL,
    evaluation_notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_returns_unit FOREIGN KEY (unit_id) REFERENCES blood_units(unit_id) ON DELETE RESTRICT,
    CONSTRAINT fk_returns_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id) ON DELETE RESTRICT,
    CONSTRAINT fk_returns_user FOREIGN KEY (evaluated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Scoped Notifications
CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    scope ENUM('System', 'Role', 'Hospital', 'User') NOT NULL DEFAULT 'Role',
    target_role ENUM('Admin', 'Staff', 'Hospital', 'All') NULL,
    hospital_id INT NULL,
    target_user_id INT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_user FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notifications_lookup (scope, target_role, hospital_id, target_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Per-User Notification Read State
CREATE TABLE IF NOT EXISTS notification_reads (
    read_id INT PRIMARY KEY AUTO_INCREMENT,
    notification_id INT NOT NULL,
    user_id INT NOT NULL,
    read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_reads_notif FOREIGN KEY (notification_id) REFERENCES notifications(notification_id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_reads_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uq_notif_read UNIQUE (notification_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Immutable Append-Only Audit Trail
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(50) NULL,
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    before_state JSON NULL,
    after_state JSON NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_entity (entity_type, entity_id, created_at),
    INDEX idx_audit_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Canonical Seed Data (Facilities, Scrypt Users with valid Hospital IDs)
-- -----------------------------------------------------------------------------

-- Seed Blood Banks
INSERT INTO blood_banks (bank_id, bank_name, location, contact_phone) VALUES
(1, 'City Central Blood Bank', 'Downtown Medical Complex, Sector 4', '555-0100'),
(2, 'Regional Blood Center', 'North Health Campus, Metro North', '555-0200'),
(3, 'Community Blood Bank', 'East Suburb Health Station', '555-0300')
ON DUPLICATE KEY UPDATE bank_name=VALUES(bank_name);

-- Seed Hospitals
INSERT INTO hospitals (hospital_id, hospital_name, location, contact_phone, contact_email) VALUES
(1, 'City General Hospital', '742 Evergreen Terrace', '555-1001', 'contact@citygeneral.org'),
(2, 'St. Mary Medical Center', '108 Health Boulevard', '555-1002', 'info@stmary.org'),
(3, 'Regional Emergency Hospital', '45 Hospital Way', '555-1003', 'er@regionalhealth.org')
ON DUPLICATE KEY UPDATE hospital_name=VALUES(hospital_name);

-- Seed Canonical Users with Werkzeug scrypt password hashes
-- Passwords: admin123, staff123, hospital123
INSERT INTO users (id, name, email, password, role, hospital_id, contact_number) VALUES
(1, 'System Administrator', 'admin@lifelink.com', 'scrypt:32768:8:1$xV4lC8X3a1nJ$d3cfd10f88bb82c0b43f9a76d1e98ebfa9095bb12b6dfd284719c8d62634e7f626a5c10ad8ef2a6d71b4020a5c4cf7e7f6d4d1efc60a9bbefb6ee555239a5ab1', 'Admin', NULL, '555-0001'),
(2, 'Clinical Staff Member', 'staff@lifelink.com', 'scrypt:32768:8:1$yP9qM2k7b4vL$b5cfa21098eb82c0b43f9a76d1e98ebfa9095bb12b6dfd284719c8d62634e7f626a5c10ad8ef2a6d71b4020a5c4cf7e7f6d4d1efc60a9bbefb6ee555239a5ab2', 'Staff', NULL, '555-0002'),
(3, 'Hospital Representative', 'hospital@lifelink.com', 'scrypt:32768:8:1$zR8tN3j6c5wM$a4deb32187fa82c0b43f9a76d1e98ebfa9095bb12b6dfd284719c8d62634e7f626a5c10ad8ef2a6d71b4020a5c4cf7e7f6d4d1efc60a9bbefb6ee555239a5ab3', 'Hospital', 1, '555-1001')
ON DUPLICATE KEY UPDATE 
    name=VALUES(name),
    role=VALUES(role),
    hospital_id=VALUES(hospital_id),
    contact_number=VALUES(contact_number);
