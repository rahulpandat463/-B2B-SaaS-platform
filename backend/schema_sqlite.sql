-- Database Schema for Data Access Platform (SQLite)

-- Drop tables if they exist
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS consents;
DROP TABLE IF EXISTS records;
DROP TABLE IF EXISTS users;

-- Users table
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'consumer')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Records table (owned by data owners)
CREATE TABLE records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    data TEXT NOT NULL, -- JSON data as text
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Consents table (access requests and approvals)
CREATE TABLE consents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    consumer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    record_id INTEGER REFERENCES records(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'revoked')),
    requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_at DATETIME NULL,
    rejected_at DATETIME NULL,
    revoked_at DATETIME NULL,
    UNIQUE(consumer_id, record_id) -- One consent per consumer-record pair
);

-- Audit logs table (immutable logs)
CREATE TABLE audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, -- Who performed the action
    action TEXT NOT NULL, -- e.g., 'request_access', 'approve_consent', 'view_record'
    target_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, -- Target of the action (owner/consumer)
    record_id INTEGER REFERENCES records(id) ON DELETE SET NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    details TEXT -- Additional details like IP, user agent, etc.
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_consents_consumer_record ON consents(consumer_id, record_id);
CREATE INDEX idx_consents_status ON consents(status);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- Trigger to update updated_at on users
CREATE TRIGGER update_users_updated_at AFTER UPDATE ON users
BEGIN
    UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Trigger to update updated_at on records
CREATE TRIGGER update_records_updated_at AFTER UPDATE ON records
BEGIN
    UPDATE records SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
