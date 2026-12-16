CREATE DATABASE IF NOT EXISTS crime_reporting CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE crime_reporting;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('CITIZEN','OFFICER','ADMIN') NOT NULL DEFAULT 'CITIZEN',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS incident_types (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_incident_types_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reports (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    reference_number VARCHAR(20) NULL,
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
    PRIMARY KEY (id),
    UNIQUE KEY uq_reports_reference (reference_number),
    KEY idx_reports_user (user_id),
    KEY idx_reports_status (status),
    KEY idx_reports_type (incident_type_id),
    KEY idx_reports_priority_date (priority, created_at),
    CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_reports_type FOREIGN KEY (incident_type_id) REFERENCES incident_types(id) ON DELETE RESTRICT,
    CONSTRAINT chk_reports_description CHECK (CHAR_LENGTH(description) >= 20),
    CONSTRAINT chk_reports_latitude CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_reports_longitude CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
    CONSTRAINT chk_reports_coordinates CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_assignments (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    report_id INT UNSIGNED NOT NULL,
    officer_id INT UNSIGNED NOT NULL,
    assigned_by INT UNSIGNED NOT NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_case_assignments_report (report_id),
    CONSTRAINT fk_assignments_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_officer FOREIGN KEY (officer_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_assignments_admin FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS report_updates (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    report_id INT UNSIGNED NOT NULL,
    officer_id INT UNSIGNED NULL,
    old_status ENUM('Pending','Under Review','Under Investigation','Resolved','Closed') NULL,
    new_status ENUM('Pending','Under Review','Under Investigation','Resolved','Closed') NOT NULL,
    note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_updates_report (report_id, created_at),
    CONSTRAINT fk_updates_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    CONSTRAINT fk_updates_user FOREIGN KEY (officer_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT UNSIGNED NOT NULL,
    report_id INT UNSIGNED NOT NULL,
    message VARCHAR(255) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_notifications_user (user_id, is_read),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

START TRANSACTION;

INSERT IGNORE INTO incident_types (name) VALUES
('Theft'), ('Robbery'), ('Assault'), ('Vandalism'), ('Burglary'), ('Fraud'), ('Suspicious Activity'), ('Other');

-- Fictional demo accounts. The shared development password is documented in the README.
INSERT IGNORE INTO users (full_name, email, password_hash, role) VALUES
('Alem Tesfaye', 'admin@example.com', '$2y$10$nIeHN.Kj9ANU1t3F04aoMe0ex8RRWWoAKVuzysHz.UdnhGygIEpCK', 'ADMIN'),
('Dawit Bekele', 'officer@example.com', '$2y$10$hJVk6lLkL0BIS8a8v1qYbOrnRRH9ylDAT76Dz4Gqx.dciAJz9d8Y.', 'OFFICER'),
('Hana Girma', 'officer2@example.com', '$2y$10$q/XpKcNXQJLbQqODyw2eaOcKjgPgL0KeNDmDgz7WeeYd5/dgvBzuG', 'OFFICER'),
('Selam Abebe', 'citizen@example.com', '$2y$10$6Yy6eIk5RwJ2pac1G5EEmulCDdtWX17xDjSah4EYFR1mXoDUuu5Xa', 'CITIZEN'),
('Yonas Mekonnen', 'citizen2@example.com', '$2y$10$1TPH5eAyaINa4DzWLiLP/.xKOJtLHVbV69lLsVDNUeYoD2FGQLrGa', 'CITIZEN'),
('Meron Haile', 'citizen3@example.com', '$2y$10$O3rxnQijartqSc0cK31Use7G28tTgN6q4NB18YspAsUkqgcEqGCum', 'CITIZEN');

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen@example.com'), (SELECT id FROM incident_types WHERE name = 'Theft'), 'Bole, Addis Ababa', 9.003000, 38.784000, '2026-01-12', '14:30:00', 'A bicycle was stolen from the front of a shop near Bole Road.', 'Pending', 'Medium', NULL, 0, '2026-01-12 15:00:00', '2026-01-12 15:00:00');
SET @r1 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen2@example.com'), (SELECT id FROM incident_types WHERE name = 'Robbery'), 'Piassa, Addis Ababa', 9.034000, 38.750000, '2026-02-03', '20:15:00', 'Two men took a mobile phone from a pedestrian at a busy crossing.', 'Under Review', 'High', 'Robbery reported at Piassa; suspect description is incomplete.', 1, '2026-02-03 20:40:00', '2026-02-04 08:35:00');
SET @r2 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen3@example.com'), (SELECT id FROM incident_types WHERE name = 'Assault'), 'Saris, Addis Ababa', 8.973000, 38.745000, '2026-02-18', '18:05:00', 'A person was attacked near the Saris bus terminal during the evening.', 'Under Investigation', 'Urgent', 'Assault near the Saris terminal; urgent review requested.', 1, '2026-02-18 18:30:00', '2026-02-20 10:15:00');
SET @r3 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen@example.com'), (SELECT id FROM incident_types WHERE name = 'Vandalism'), 'Kazanchis, Addis Ababa', 9.010000, 38.765000, '2026-03-05', '22:10:00', 'Graffiti and broken windows were found on the wall of a public school.', 'Resolved', 'Low', NULL, 0, '2026-03-05 22:30:00', '2026-03-15 16:20:00');
SET @r4 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen2@example.com'), (SELECT id FROM incident_types WHERE name = 'Burglary'), 'Megenagna, Addis Ababa', 9.020000, 38.800000, '2026-03-21', '03:20:00', 'A home was entered at night and electronics were taken from the living room.', 'Closed', 'Medium', NULL, 0, '2026-03-21 07:00:00', '2026-04-10 09:45:00');
SET @r5 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen3@example.com'), (SELECT id FROM incident_types WHERE name = 'Fraud'), 'Bole, Addis Ababa', NULL, NULL, '2026-04-02', NULL, 'A caller asked for a bank transfer using a false prize claim.', 'Pending', 'Low', NULL, 0, '2026-04-02 11:00:00', '2026-04-02 11:00:00');
SET @r6 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen@example.com'), (SELECT id FROM incident_types WHERE name = 'Suspicious Activity'), 'Piassa, Addis Ababa', 9.035000, 38.752000, '2026-04-15', '21:45:00', 'A group of people was seen checking parked cars repeatedly on the street.', 'Under Review', 'Medium', 'Repeated suspicious activity near parked cars in Piassa.', 1, '2026-04-15 22:00:00', '2026-04-16 08:40:00');
SET @r7 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen2@example.com'), (SELECT id FROM incident_types WHERE name = 'Theft'), 'Saris, Addis Ababa', 8.972000, 38.744000, '2026-05-01', '12:00:00', 'A handbag was taken from a cafe table while the owner was standing nearby.', 'Under Investigation', 'High', NULL, 0, '2026-05-01 12:30:00', '2026-05-03 10:30:00');
SET @r8 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen3@example.com'), (SELECT id FROM incident_types WHERE name = 'Robbery'), 'Kazanchis, Addis Ababa', 9.012000, 38.768000, '2026-05-19', '23:30:00', 'A shop was robbed by two people who left on a motorcycle.', 'Resolved', 'Urgent', NULL, 0, '2026-05-20 00:10:00', '2026-06-01 15:00:00');
SET @r9 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen@example.com'), (SELECT id FROM incident_types WHERE name = 'Assault'), 'Megenagna, Addis Ababa', 9.022000, 38.802000, '2026-06-07', '17:20:00', 'A fight broke out near a taxi stand and one person was injured.', 'Closed', 'High', NULL, 0, '2026-06-07 18:00:00', '2026-06-28 09:00:00');
SET @r10 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen2@example.com'), (SELECT id FROM incident_types WHERE name = 'Vandalism'), 'Bole, Addis Ababa', 8.997000, 38.790000, '2026-06-25', '09:40:00', 'Public benches were damaged in a park near the main road.', 'Pending', 'Low', NULL, 0, '2026-06-25 10:00:00', '2026-06-25 10:00:00');
SET @r11 = LAST_INSERT_ID();

INSERT INTO reports (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, status, priority, ai_summary, ai_assisted, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'citizen3@example.com'), (SELECT id FROM incident_types WHERE name = 'Other'), 'Piassa, Addis Ababa', 9.033000, 38.751000, '2026-07-11', '13:15:00', 'A loud argument and possible fight were reported outside a hotel.', 'Under Investigation', 'Medium', NULL, 0, '2026-07-11 13:40:00', '2026-07-13 10:10:00');
SET @r12 = LAST_INSERT_ID();

UPDATE reports
SET reference_number = CONCAT('CR-', YEAR(created_at), '-', LPAD(id, 4, '0'))
WHERE id IN (@r1, @r2, @r3, @r4, @r5, @r6, @r7, @r8, @r9, @r10, @r11, @r12);

INSERT INTO report_updates (report_id, officer_id, old_status, new_status, note, created_at) VALUES
(@r1, NULL, NULL, 'Pending', NULL, '2026-01-12 15:00:00'),
(@r2, NULL, NULL, 'Pending', NULL, '2026-02-03 20:40:00'),
(@r2, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Pending', 'Under Review', 'Case reviewed and assigned to Officer Dawit Bekele.', '2026-02-04 08:35:00'),
(@r3, NULL, NULL, 'Pending', NULL, '2026-02-18 18:30:00'),
(@r3, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Pending', 'Under Review', 'Case reviewed and assigned to Officer Hana Girma.', '2026-02-19 09:00:00'),
(@r3, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Under Review', 'Under Investigation', 'Statements collected from witnesses near the terminal.', '2026-02-20 10:15:00'),
(@r4, NULL, NULL, 'Pending', NULL, '2026-03-05 22:30:00'),
(@r4, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Pending', 'Under Review', 'School management contacted for repair estimates.', '2026-03-06 09:10:00'),
(@r4, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Under Review', 'Under Investigation', 'CCTV footage from the school entrance is being reviewed.', '2026-03-07 11:00:00'),
(@r4, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Under Investigation', 'Resolved', 'Suspect identified and property recovered.', '2026-03-15 16:20:00'),
(@r5, NULL, NULL, 'Pending', NULL, '2026-03-21 07:00:00'),
(@r5, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Pending', 'Under Review', 'Neighborhood interviews started.', '2026-03-21 09:30:00'),
(@r5, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Under Review', 'Under Investigation', 'Fingerprint evidence collected from the window frame.', '2026-03-22 10:00:00'),
(@r5, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Under Investigation', 'Resolved', 'Stolen electronics recovered from a second-hand shop.', '2026-04-02 14:00:00'),
(@r5, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Resolved', 'Closed', 'Closed after court referral and final report.', '2026-04-10 09:45:00'),
(@r6, NULL, NULL, 'Pending', NULL, '2026-04-02 11:00:00'),
(@r7, NULL, NULL, 'Pending', NULL, '2026-04-15 22:00:00'),
(@r7, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Pending', 'Under Review', 'Patrol team asked to monitor the area.', '2026-04-16 08:40:00'),
(@r8, NULL, NULL, 'Pending', NULL, '2026-05-01 12:30:00'),
(@r8, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Pending', 'Under Review', 'Cafe owner interviewed and camera footage requested.', '2026-05-02 09:00:00'),
(@r8, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Under Review', 'Under Investigation', 'Suspect identified from the cafe camera footage.', '2026-05-03 10:30:00'),
(@r9, NULL, NULL, 'Pending', NULL, '2026-05-20 00:10:00'),
(@r9, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Pending', 'Under Review', 'Shop owner statement recorded.', '2026-05-20 08:30:00'),
(@r9, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Under Review', 'Under Investigation', 'Motorcycle registration traced by the traffic unit.', '2026-05-21 09:15:00'),
(@r9, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Under Investigation', 'Resolved', 'Both suspects arrested and property returned.', '2026-06-01 15:00:00'),
(@r10, NULL, NULL, 'Pending', NULL, '2026-06-07 18:00:00'),
(@r10, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Pending', 'Under Review', 'Taxi stand witnesses interviewed.', '2026-06-08 08:45:00'),
(@r10, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Under Review', 'Under Investigation', 'Injured person statement and medical note collected.', '2026-06-09 10:00:00'),
(@r10, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Under Investigation', 'Resolved', 'Case referred to the prosecutor with witness statements.', '2026-06-20 14:30:00'),
(@r10, (SELECT id FROM users WHERE email = 'officer2@example.com'), 'Resolved', 'Closed', 'Closed after the prosecutor accepted the file.', '2026-06-28 09:00:00'),
(@r11, NULL, NULL, 'Pending', NULL, '2026-06-25 10:00:00'),
(@r12, NULL, NULL, 'Pending', NULL, '2026-07-11 13:40:00'),
(@r12, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Pending', 'Under Review', 'Hotel staff interviewed about the incident.', '2026-07-12 09:20:00'),
(@r12, (SELECT id FROM users WHERE email = 'officer@example.com'), 'Under Review', 'Under Investigation', 'Additional witnesses asked to provide statements.', '2026-07-13 10:10:00');

INSERT INTO case_assignments (report_id, officer_id, assigned_by, assigned_at) VALUES
(@r2, (SELECT id FROM users WHERE email = 'officer@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-02-04 08:30:00'),
(@r3, (SELECT id FROM users WHERE email = 'officer2@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-02-19 08:50:00'),
(@r4, (SELECT id FROM users WHERE email = 'officer@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-03-06 09:00:00'),
(@r5, (SELECT id FROM users WHERE email = 'officer2@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-03-21 09:20:00'),
(@r7, (SELECT id FROM users WHERE email = 'officer@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-04-16 08:30:00'),
(@r8, (SELECT id FROM users WHERE email = 'officer2@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-05-02 08:50:00'),
(@r9, (SELECT id FROM users WHERE email = 'officer@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-05-20 08:20:00'),
(@r10, (SELECT id FROM users WHERE email = 'officer2@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-06-08 08:35:00'),
(@r12, (SELECT id FROM users WHERE email = 'officer@example.com'), (SELECT id FROM users WHERE email = 'admin@example.com'), '2026-07-12 09:10:00');

INSERT INTO notifications (user_id, report_id, message, is_read, created_at) VALUES
((SELECT user_id FROM reports WHERE id = @r2), @r2, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r2), ' is now Under Review'), 0, '2026-02-04 08:40:00'),
((SELECT user_id FROM reports WHERE id = @r3), @r3, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r3), ' is now Under Review'), 1, '2026-02-19 09:05:00'),
((SELECT user_id FROM reports WHERE id = @r3), @r3, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r3), ' is now Under Investigation'), 0, '2026-02-20 10:20:00'),
((SELECT user_id FROM reports WHERE id = @r4), @r4, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r4), ' is now Resolved'), 1, '2026-03-15 16:25:00'),
((SELECT user_id FROM reports WHERE id = @r5), @r5, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r5), ' is now Closed'), 1, '2026-04-10 09:50:00'),
((SELECT user_id FROM reports WHERE id = @r7), @r7, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r7), ' is now Under Review'), 0, '2026-04-16 08:45:00'),
((SELECT user_id FROM reports WHERE id = @r8), @r8, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r8), ' is now Under Investigation'), 0, '2026-05-03 10:35:00'),
((SELECT user_id FROM reports WHERE id = @r9), @r9, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r9), ' is now Resolved'), 0, '2026-06-01 15:05:00'),
((SELECT user_id FROM reports WHERE id = @r10), @r10, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r10), ' is now Closed'), 0, '2026-06-28 09:05:00'),
((SELECT user_id FROM reports WHERE id = @r12), @r12, CONCAT('Report ', (SELECT reference_number FROM reports WHERE id = @r12), ' is now Under Review'), 0, '2026-07-12 09:25:00');

COMMIT;
