const express = require('express');
const db = require('../db');

const router = express.Router();

// Request access to a record (consumers only)
router.post('/request', async (req, res) => {
  if (req.user.role !== 'consumer') {
    return res.status(403).json({ error: 'Only consumers can request access' });
  }

  const { record_id } = req.body;
  if (!record_id) {
    return res.status(400).json({ error: 'record_id required' });
  }

  try {
    // Check if record exists
    const record = db.prepare('SELECT owner_id FROM records WHERE id = ?').get(record_id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Check if consent already exists
    const existingConsent = db.prepare('SELECT id, status FROM consents WHERE consumer_id = ? AND record_id = ?').get(req.user.id, record_id);

    if (existingConsent) {
      return res.status(400).json({ error: 'Consent request already exists', status: existingConsent.status });
    }

    // Create consent request
    const insertStmt = db.prepare('INSERT INTO consents (consumer_id, record_id) VALUES (?, ?)');
    const result = insertStmt.run(req.user.id, record_id);
    const consent = db.prepare('SELECT * FROM consents WHERE id = ?').get(result.lastInsertRowid);

    // Log request
    const insertLog = db.prepare('INSERT INTO audit_logs (user_id, action, target_user_id, record_id, details) VALUES (?, ?, ?, ?, ?)');
    insertLog.run(req.user.id, 'request_access', record.owner_id, record_id, JSON.stringify({}));

    res.status(201).json(consent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get pending requests (owners only)
router.get('/pending', async (req, res) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can view pending requests' });
  }

  try {
    const consents = db.prepare(`
      SELECT c.*, u.email as consumer_email
      FROM consents c
      JOIN users u ON c.consumer_id = u.id
      JOIN records r ON c.record_id = r.id
      WHERE r.owner_id = ? AND c.status = 'pending'
    `).all(req.user.id);

    res.json(consents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Approve consent request (owners only)
router.post('/:id/approve', async (req, res) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can approve requests' });
  }

  const consentId = req.params.id;

  try {
    // Check if consent belongs to owner's record
    const consent = db.prepare(`
      SELECT c.*, r.owner_id
      FROM consents c
      JOIN records r ON c.record_id = r.id
      WHERE c.id = ?
    `).get(consentId);

    if (!consent) {
      return res.status(404).json({ error: 'Consent not found' });
    }

    if (consent.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update consent
    const updateStmt = db.prepare('UPDATE consents SET status = ?, approved_at = CURRENT_TIMESTAMP WHERE id = ?');
    updateStmt.run('approved', consentId);
    const updatedConsent = db.prepare('SELECT * FROM consents WHERE id = ?').get(consentId);

    // Log approval
    const insertLog = db.prepare('INSERT INTO audit_logs (user_id, action, target_user_id, record_id, details) VALUES (?, ?, ?, ?, ?)');
    insertLog.run(req.user.id, 'approve_consent', consent.consumer_id, consent.record_id, JSON.stringify({}));

    res.json(updatedConsent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Reject consent request (owners only)
router.post('/:id/reject', async (req, res) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can reject requests' });
  }

  const consentId = req.params.id;

  try {
    // Check if consent belongs to owner's record
    const consent = db.prepare(`
      SELECT c.*, r.owner_id
      FROM consents c
      JOIN records r ON c.record_id = r.id
      WHERE c.id = ?
    `).get(consentId);

    if (!consent) {
      return res.status(404).json({ error: 'Consent not found' });
    }

    if (consent.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update consent
    const updateStmt = db.prepare('UPDATE consents SET status = ?, rejected_at = CURRENT_TIMESTAMP WHERE id = ?');
    updateStmt.run('rejected', consentId);
    const updatedConsent = db.prepare('SELECT * FROM consents WHERE id = ?').get(consentId);

    // Log rejection
    const insertLog = db.prepare('INSERT INTO audit_logs (user_id, action, target_user_id, record_id, details) VALUES (?, ?, ?, ?, ?)');
    insertLog.run(req.user.id, 'reject_consent', consent.consumer_id, consent.record_id, JSON.stringify({}));

    res.json(updatedConsent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Revoke consent (owners only)
router.post('/:id/revoke', async (req, res) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can revoke access' });
  }

  const consentId = req.params.id;

  try {
    // Check if consent belongs to owner's record
    const consent = db.prepare(`
      SELECT c.*, r.owner_id
      FROM consents c
      JOIN records r ON c.record_id = r.id
      WHERE c.id = ?
    `).get(consentId);

    if (!consent) {
      return res.status(404).json({ error: 'Consent not found' });
    }

    if (consent.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update consent
    const updateStmt = db.prepare('UPDATE consents SET status = ?, revoked_at = CURRENT_TIMESTAMP WHERE id = ?');
    updateStmt.run('revoked', consentId);
    const updatedConsent = db.prepare('SELECT * FROM consents WHERE id = ?').get(consentId);

    // Log revocation
    const insertLog = db.prepare('INSERT INTO audit_logs (user_id, action, target_user_id, record_id, details) VALUES (?, ?, ?, ?, ?)');
    insertLog.run(req.user.id, 'revoke_consent', consent.consumer_id, consent.record_id, JSON.stringify({}));

    res.json(updatedConsent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get access history (owners only)
router.get('/history', async (req, res) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can view access history' });
  }

  try {
    const history = db.prepare(`
      SELECT c.*, u.email as consumer_email, al.timestamp as access_time
      FROM consents c
      JOIN users u ON c.consumer_id = u.id
      JOIN records r ON c.record_id = r.id
      LEFT JOIN audit_logs al ON al.record_id = c.record_id AND al.user_id = c.consumer_id AND al.action = 'view_record'
      WHERE r.owner_id = ? AND c.status IN ('approved', 'revoked')
      ORDER BY c.approved_at DESC, al.timestamp DESC
    `).all(req.user.id);

    res.json(history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get my consents (consumers only)
router.get('/my-requests', async (req, res) => {
  if (req.user.role !== 'consumer') {
    return res.status(403).json({ error: 'Only consumers can view their consents' });
  }

  try {
    const consents = db.prepare(`
      SELECT c.*, u.email as owner_email
      FROM consents c
      JOIN records r ON c.record_id = r.id
      JOIN users u ON r.owner_id = u.id
      WHERE c.consumer_id = ?
      ORDER BY c.requested_at DESC
    `).all(req.user.id);

    res.json(consents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
