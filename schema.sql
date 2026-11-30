-- ============================================================================
-- Smart Pharmacy System — MySQL Database Schema & FEFO Inventory Trigger
-- Database: smart_pharmacy_db
-- ============================================================================

CREATE DATABASE IF NOT EXISTS smart_pharmacy_db;
USE smart_pharmacy_db;

-- Drop existing tables in reverse dependency order for clean re-runs
DROP TRIGGER IF EXISTS trg_deduct_batch_after_sale_item;
DROP TABLE IF EXISTS Sale_Items;
DROP TABLE IF EXISTS Sale;
DROP TABLE IF EXISTS Batch;
DROP TABLE IF EXISTS Medicine;
DROP TABLE IF EXISTS Users;

-- ----------------------------------------------------------------------------
-- 1. Users Table (Account Registration & Authentication)
-- ----------------------------------------------------------------------------
CREATE TABLE Users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    username      VARCHAR(80)  NOT NULL UNIQUE,
    email         VARCHAR(150) NOT NULL UNIQUE,
    pharmacy_name VARCHAR(150) NOT NULL DEFAULT 'Smart Pharmacy',
    role          VARCHAR(50)  NOT NULL DEFAULT 'Pharmacist',
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2. Medicine Table
-- ----------------------------------------------------------------------------
CREATE TABLE Medicine (
    medicine_id   INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(150)   NOT NULL,
    category      VARCHAR(100)   NOT NULL,
    manufacturer  VARCHAR(150)   NOT NULL,
    selling_price DECIMAL(10, 2) NOT NULL CHECK (selling_price >= 0),
    min_level     INT            NOT NULL DEFAULT 20,
    created_at    TIMESTAMP      DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 3. Batch Table
-- ----------------------------------------------------------------------------
CREATE TABLE Batch (
    batch_id     INT AUTO_INCREMENT PRIMARY KEY,
    batch_code   VARCHAR(40) NOT NULL UNIQUE,
    medicine_id  INT         NOT NULL,
    quantity     INT         NOT NULL CHECK (quantity >= 0),
    expiry_date  DATE        NOT NULL,
    created_at   TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_batch_medicine
        FOREIGN KEY (medicine_id) REFERENCES Medicine(medicine_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_batch_fefo (medicine_id, expiry_date)
);

-- ----------------------------------------------------------------------------
-- 4. Sale Table
-- ----------------------------------------------------------------------------
CREATE TABLE Sale (
    sale_id      INT AUTO_INCREMENT PRIMARY KEY,
    date         DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0)
);

-- ----------------------------------------------------------------------------
-- 5. Sale_Items Table (Line items linking each Sale to FEFO-allocated Batches)
-- ----------------------------------------------------------------------------
CREATE TABLE Sale_Items (
    sale_item_id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id      INT            NOT NULL,
    medicine_id  INT            NOT NULL,
    batch_id     INT            NOT NULL,
    quantity     INT            NOT NULL CHECK (quantity > 0),
    unit_price   DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    subtotal     DECIMAL(10, 2) NOT NULL CHECK (subtotal >= 0),
    CONSTRAINT fk_sale_items_sale
        FOREIGN KEY (sale_id) REFERENCES Sale(sale_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_sale_items_medicine
        FOREIGN KEY (medicine_id) REFERENCES Medicine(medicine_id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_sale_items_batch
        FOREIGN KEY (batch_id) REFERENCES Batch(batch_id)
        ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- 6. AFTER INSERT Trigger on Sale_Items
-- Automatically deducts the sold quantity from the allocated Batch row.
-- Validates sufficient stock in the target batch before committing.
-- ----------------------------------------------------------------------------
DELIMITER $$

CREATE TRIGGER trg_deduct_batch_after_sale_item
AFTER INSERT ON Sale_Items
FOR EACH ROW
BEGIN
    DECLARE current_qty INT;

    SELECT quantity INTO current_qty
    FROM Batch
    WHERE batch_id = NEW.batch_id
    FOR UPDATE;

    IF current_qty IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Allocated batch does not exist.';
    ELSEIF current_qty < NEW.quantity THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Insufficient stock in batch for sale deduction.';
    ELSE
        UPDATE Batch
        SET quantity = quantity - NEW.quantity
        WHERE batch_id = NEW.batch_id;
    END IF;
END$$

DELIMITER ;

-- ----------------------------------------------------------------------------
-- 7. Initial Seed Data
-- Default Admin password is 'admin123' (SHA-256 hex)
-- ----------------------------------------------------------------------------
INSERT INTO Users (full_name, username, email, pharmacy_name, role, password_hash) VALUES
('Dr. Aarav Sharma', 'admin', 'admin@smartpharmacy.local', 'Smart Pharmacy', 'Chief Pharmacist',
 '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9');

INSERT INTO Medicine (name, category, manufacturer, selling_price, min_level) VALUES
('Paracetamol', 'Painkiller', 'Cipla', 10.00, 20),
('Amoxicillin', 'Antibiotic', 'Glaxo', 25.00, 20),
('Vitamin C', 'Vitamin', 'Sun Pharma', 15.00, 20),
('Crocin', 'Painkiller', 'GSK', 20.00, 20),
('Cetirizine', 'Antihistamine', 'Zydus', 18.00, 20),
('Azithromycin', 'Antibiotic', 'Pfizer', 45.00, 25),
('Omeprazole', 'Antacid', 'Dr. Reddy''s', 12.00, 20),
('Metformin', 'Antidiabetic', 'USV', 14.00, 30);

INSERT INTO Batch (batch_code, medicine_id, quantity, expiry_date) VALUES
('B-PAR-001', 1, 100, DATE_ADD(CURDATE(), INTERVAL 45 DAY)),
('B-PAR-002', 1, 150, DATE_ADD(CURDATE(), INTERVAL 120 DAY)),
('B-PAR-003', 1, 250, DATE_ADD(CURDATE(), INTERVAL 360 DAY)),
('B-AMO-001', 2, 30,  DATE_SUB(CURDATE(), INTERVAL 15 DAY)),
('B-AMO-002', 2, 300, DATE_ADD(CURDATE(), INTERVAL 240 DAY)),
('B-VIT-001', 3, 25,  DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
('B-VIT-002', 3, 200, DATE_ADD(CURDATE(), INTERVAL 180 DAY)),
('B-CRO-001', 4, 12,  DATE_ADD(CURDATE(), INTERVAL 25 DAY)),
('B-CRO-002', 4, 438, DATE_ADD(CURDATE(), INTERVAL 290 DAY)),
('B-CET-001', 5, 350, DATE_ADD(CURDATE(), INTERVAL 210 DAY)),
('B-AZI-001', 6, 15,  DATE_ADD(CURDATE(), INTERVAL 35 DAY)),
('B-OME-001', 7, 18,  DATE_ADD(CURDATE(), INTERVAL 90 DAY)),
('B-MET-001', 8, 420, DATE_ADD(CURDATE(), INTERVAL 300 DAY));

INSERT INTO Sale (date, total_amount) VALUES
(DATE_SUB(NOW(), INTERVAL 150 DAY), 5400.00),
(DATE_SUB(NOW(), INTERVAL 120 DAY), 7200.00),
(DATE_SUB(NOW(), INTERVAL 90 DAY),  5100.00),
(DATE_SUB(NOW(), INTERVAL 60 DAY),  10400.00),
(DATE_SUB(NOW(), INTERVAL 30 DAY),  9300.00),
(DATE_SUB(NOW(), INTERVAL 10 MINUTE), 750.00);
