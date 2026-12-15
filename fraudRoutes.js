const express = require('express');
const router = express.Router();
const {
  detectFraudRings, getAllFraudAlerts, confirmAlert, dismissAlert, getAuditLog,
} = require('./fraudDetection');

router.post('/fraud-scan', async (req, res) => {
  try {
    const newAlerts = await detectFraudRings();
    const message = newAlerts.length > 0
      ? `Scan complete. ${newAlerts.length} new alert(s) found - flagged accounts have been placed under review.`
      : 'Scan complete. No new alerts.';
    res.json({ message, newAlerts });
  } catch (err) {
    console.error('Fraud scan failed:', err);
    res.status(500).json({ error: 'Fraud scan failed' });
  }
});

router.get('/fraud-alerts', async (req, res) => {
  try {
    const alerts = await getAllFraudAlerts();
    res.json(alerts);
  } catch (err) {
    console.error('Fetching alerts failed:', err);
    res.status(500).json({ error: 'Could not fetch fraud alerts' });
  }
});

router.post('/fraud-alerts/:alertId/freeze', async (req, res) => {
  try {
    const result = await confirmAlert(req.params.alertId);
    if (!result) return res.status(404).json({ error: 'Alert not found' });
    res.json({ message: 'Account frozen', ...result });
  } catch (err) {
    console.error('Freeze failed:', err);
    res.status(500).json({ error: 'Could not freeze account' });
  }
});

router.post('/fraud-alerts/:alertId/dismiss', async (req, res) => {
  try {
    const result = await dismissAlert(req.params.alertId);
    if (!result) return res.status(404).json({ error: 'Alert not found' });
    res.json({ message: 'Alert dismissed', ...result });
  } catch (err) {
    console.error('Dismiss failed:', err);
    res.status(500).json({ error: 'Could not dismiss alert' });
  }
});

router.get('/audit-log', async (req, res) => {
  try {
    const rows = await getAuditLog(30);
    res.json(rows);
  } catch (err) {
    console.error('Fetching audit log failed:', err);
    res.status(500).json({ error: 'Could not fetch audit log' });
  }
});

module.exports = router;
