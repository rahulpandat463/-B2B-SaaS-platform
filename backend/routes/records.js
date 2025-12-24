const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../db');

const router = express.Router();

// Create or update record (owners only)
router.post('/', [
  body('data').isObject()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can create records' });
  }

  const { data } = req.body;

  try {
    // Check if record already exists for this owner
    const existingRecord = db.prepare('SELECT id FROM records WHERE owner_id = ?').get(req.user.id);

    let record;
    if (existingRecord) {
      // Update existing record
      const updateStmt = db.prepare('UPDATE records SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE owner_id = ?');
      updateStmt.run(JSON.stringify(data), req.user.id);
      record = db.prepare('SELECT * FROM records WHERE owner_id = ?').get(req.user.id);
    } else {
      // Create new record
      const insertStmt = db.prepare('INSERT INTO records (owner_id, data) VALUES (?, ?)');
      const result = insertStmt.run(req.user.id, JSON.stringify(data));
      record = db.prepare('SELECT * FROM records WHERE id = ?').get(result.lastInsertRowid);
    }

    // Log action
    const insertLog = db.prepare('INSERT INTO audit_logs (user_id, action, record_id, details) VALUES (?, ?, ?, ?)');
    insertLog.run(req.user.id, existingRecord ? 'update_record' : 'create_record', record.id, JSON.stringify({}));

    res.json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get own record (owners only)
router.get('/my', async (req, res) => {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Only owners can view their records' });
  }

  try {
    const record = db.prepare('SELECT * FROM records WHERE owner_id = ?').get(req.user.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get accessible records (consumers only)
router.get('/accessible', async (req, res) => {
  if (req.user.role !== 'consumer') {
    return res.status(403).json({ error: 'Only consumers can view accessible records' });
  }

  try {
    const records = db.prepare(`
      SELECT r.*, u.email as owner_email
      FROM records r
      JOIN consents c ON r.id = c.record_id
      JOIN users u ON r.owner_id = u.id
      WHERE c.consumer_id = ? AND c.status = 'approved'
    `).all(req.user.id);

    res.json(records);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Search records (consumers only)
router.get('/search', async (req, res) => {
  if (req.user.role !== 'consumer') {
    return res.status(403).json({ error: 'Only consumers can search records' });
  }

  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ error: 'Search query required' });
  }

  try {
    // Get all records and filter in JavaScript for better JSON searching
    const allRecords = db.prepare(`
      SELECT r.*, u.email as owner_email
      FROM records r
      JOIN users u ON r.owner_id = u.id
    `).all();

    console.log('All records found:', allRecords.length);
    console.log('Search query:', query);

    // Filter records that contain the search query in their JSON data
    const filteredRecords = allRecords.filter(record => {
      try {
        console.log('Checking record data:', record.data);
        const parsed = JSON.parse(record.data);
        console.log('Parsed data:', parsed);

        // Handle nested data structure: {"data": {...actual data...}}
        const actualData = parsed.data || parsed;
        console.log('Actual data to search:', actualData);

        const searchString = JSON.stringify(actualData).toLowerCase();
        console.log('Search string:', searchString);
        const found = searchString.includes(query.toLowerCase());
        console.log('Match found:', found);
        return found;
      } catch (e) {
        console.log('JSON parse error, falling back to string search:', e);
        // If JSON parsing fails, fall back to string search
        return record.data.toLowerCase().includes(query.toLowerCase());
      }
    });

    console.log('Filtered records:', filteredRecords.length);
    res.json(filteredRecords);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get record by ID (consumers with approved consent)
router.get('/:id', async (req, res) => {
  const recordId = req.params.id;

  try {
    // Check if user has approved consent for this record
    const consent = db.prepare('SELECT status FROM consents WHERE consumer_id = ? AND record_id = ? AND status = ?').get(req.user.id, recordId, 'approved');

    if (!consent) {
      return res.status(403).json({ error: 'Access denied: No approved consent' });
    }

    const record = db.prepare('SELECT * FROM records WHERE id = ?').get(recordId);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Log access
    const insertLog = db.prepare('INSERT INTO audit_logs (user_id, action, target_user_id, record_id, details) VALUES (?, ?, ?, ?, ?)');
    insertLog.run(req.user.id, 'view_record', record.owner_id, recordId, JSON.stringify({}));

    res.json(record);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
