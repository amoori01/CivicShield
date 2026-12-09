CREATE DATABASE IF NOT EXISTS crime_reporting CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE crime_reporting;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('CITIZEN','OFFICER','ADMIN') NOT NULL DEFAULT 'CITIZEN',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS incident_types (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reports (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reference_number VARCHAR(20) NULL UNIQUE,
    user_id INT UNSIGNED NOT NULL,
    incident_type_id INT UNSIGNED NOT NULL,
    location VARCHAR(255) NOT NULL,
    latitude DECIMAL(9,6) NULL,
    longitude DECIMAL(9,6) NULL,
    incident_date DATE NOT NULL,
    incident_time TIME NULL,
    description TEXT NOT NULL,
    status ENUM('Pending','Under Review','Under Investigation','Resolved','Closed') NOT NULL DEFAULT 'Pending',
    priority ENUM('Low','Medium','High','Urgent') NOT NULL DEFAULT 'Medium',
    ai_summary VARCHAR(500) NULL,
    ai_assisted TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_reports_user (user_id),
    INDEX idx_reports_status (status),
    INDEX idx_reports_type (incident_type_id),
    INDEX idx_reports_priority_date (priority, created_at),
    CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_reports_type FOREIGN KEY (incident_type_id) REFERENCES incident_types(id) ON DELETE RESTRICT,
    CONSTRAINT chk_reports_description CHECK (CHAR_LENGTH(description) >= 20),
    CONSTRAINT chk_reports_latitude CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_reports_longitude CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
    CONSTRAINT chk_reports_coordinates CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS case_assignments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id INT UNSIGNED NOT NULL UNIQUE,
    officer_id INT UNSIGNED NOT NULL,
    assigned_by INT UNSIGNED NOT NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_assignments_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_officer FOREIGN KEY (officer_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_assignments_admin FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS report_updates (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id INT UNSIGNED NOT NULL,
    officer_id INT UNSIGNED NULL,
    old_status ENUM('Pending','Under Review','Under Investigation','Resolved','Closed') NULL,
    new_status ENUM('Pending','Under Review','Under Investigation','Resolved','Closed') NOT NULL,
    note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_updates_report (report_id, created_at),
    CONSTRAINT fk_updates_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    CONSTRAINT fk_updates_user FOREIGN KEY (officer_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    report_id INT UNSIGNED NOT NULL,
    message VARCHAR(255) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notifications_user (user_id, is_read),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO incident_types (name) VALUES
('Theft'), ('Robbery'), ('Assault'), ('Vandalism'), ('Burglary'), ('Fraud'), ('Suspicious Activity'), ('Other');

-- Fictional demo accounts. Change these passwords before any non-local deployment.
INSERT IGNORE INTO users (full_name, email, password_hash, role) VALUES
('CivicShield Administrator', 'admin@example.com', '$2y$10$zaAnoSZhD.KMd7mF4YdZ7OeoteN5N/uoKlKH/b37/HoaYiNOhkCo2', 'ADMIN'),
('Demo Police Officer', 'officer@example.com', '$2y$10$zaAnoSZhD.KMd7mF4YdZ7OeoteN5N/uoKlKH/b37/HoaYiNOhkCo2', 'OFFICER'),
('Demo Citizen', 'citizen@example.com', '$2y$10$zaAnoSZhD.KMd7mF4YdZ7OeoteN5N/uoKlKH/b37/HoaYiNOhkCo2', 'CITIZEN');
