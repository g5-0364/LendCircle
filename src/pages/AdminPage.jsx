// AdminPage.jsx — run the fraud scan, review alerts, read the audit log.
//
// React concepts used here:
//   loading state  - the scan button is disabled and says "Scanning…"
//                    while the request runs
//   child component with props - <AlertActions> decides which buttons a row
//                    gets, and calls back up to the page when one is clicked
//   re-fetching    - after any action we reload the lists, and React redraws
//                    the tables with the new data
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatLabel } from '../format.js';
import Icon from '../components/Icon.jsx';
import { PageHeader, StatusBadge, CardTitle, EmptyState } from '../components/ui.jsx';

// Which buttons each alert shows depends on where it is in its lifecycle:
//   open -> Freeze or Dismiss,  confirmed -> Unfreeze,  dismissed -> nothing
function AlertActions({ alert, onFreeze, onDismiss }) {
  if (alert.alert_status === 'open') {
    return (
      <div className="row-actions">
        <button className="secondary sm danger" onClick={() => onFreeze(alert)}>Freeze</button>
        <button className="secondary sm" onClick={() => onDismiss(alert)}>Dismiss</button>
      </div>
    );
  }
  if (alert.alert_status === 'confirmed') {
    return <button className="secondary sm" onClick={() => onDismiss(alert)}>Unfreeze</button>;
  }
  return <span className="muted">Dismissed</span>;
}

// Audit events are coloured by kind: blocked = red, status = amber, admin = teal
function auditBadgeClass(action) {
  if (action.startsWith('LOAN_BLOCKED')) return 'defaulted';
  if (action === 'STATUS_CHANGED') return 'fraud';
  if (action.startsWith('ALERT_')) return 'active';
  return 'repaid';
}

export default function AdminPage() {
  const { showToast } = useToast();

  const [alerts, setAlerts] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [scanning, setScanning] = useState(false);

  async function loadAll() {
    try {
      const [alertList, logList] = await Promise.all([api.getFraudAlerts(), api.getAuditLog()]);
      setAlerts(alertList);
      setAuditLog(logList);
    } catch (err) {
      showToast(`Could not load alerts: ${err.message}`, 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleScan() {
    setScanning(true);
    try {
      const result = await api.runFraudScan();
      showToast(result.message, result.newAlerts.length > 0 ? 'warning' : 'success');
      await loadAll();
    } catch (err) {
      showToast(`Scan failed: ${err.message}`, 'error');
    } finally {
      setScanning(false); // runs whether the scan worked or not
    }
  }

  async function handleFreeze(alert) {
    // window.confirm shows the browser's own OK / Cancel box
    if (!window.confirm(`Freeze ${alert.name}'s account? They will not be able to lend or borrow.`)) return;
    try {
      await api.freezeAlert(alert.alert_id);
      showToast(`${alert.name}'s account is frozen.`, 'warning');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDismiss(alert) {
    try {
      const result = await api.dismissAlert(alert.alert_id);
      showToast(
        result.account_status === 'active'
          ? `Alert dismissed. ${alert.name}'s account is active again.`
          : 'Alert dismissed.',
        'success'
      );
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="page">
      <PageHeader title="Fraud alerts" subtitle="Detects circular lending rings across the platform" />

      <div className="card">
        <div className="flex-between" style={{ marginBottom: 0 }}>
          <div className="card-title"><Icon name="shield" /> Run scan</div>
          <button className="primary" style={{ marginTop: 0 }} onClick={handleScan} disabled={scanning}>
            <Icon name="search" />
            {scanning ? 'Scanning…' : 'Run fraud scan'}
          </button>
        </div>
      </div>

      <div className="card">
        <CardTitle icon="warning" title="Flagged users" onRefresh={loadAll} />
        {alerts.length === 0 ? (
          <EmptyState icon="check">No fraud alerts yet. Run a scan above.</EmptyState>
        ) : (
          <table>
            <thead>
              <tr><th>User</th><th>Reason</th><th>Related loans</th><th>Detected</th><th>Account</th><th>Action</th></tr>
            </thead>
            <tbody>
              {alerts.map((alert) => (
                <tr key={alert.alert_id}>
                  <td>{alert.name}</td>
                  <td><span className="badge fraud">{formatLabel(alert.reason)}</span></td>
                  <td className="mono">{alert.related_loan_ids || '-'}</td>
                  <td className="mono">{new Date(alert.detected_at).toLocaleDateString()}</td>
                  <td><StatusBadge status={alert.account_status} /></td>
                  <td>
                    <AlertActions alert={alert} onFreeze={handleFreeze} onDismiss={handleDismiss} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <CardTitle icon="log" title="Audit log" onRefresh={loadAll} />
        {auditLog.length === 0 ? (
          <EmptyState icon="log">No audit events yet.</EmptyState>
        ) : (
          <table>
            <thead>
              <tr><th>Time</th><th>User</th><th>Event</th><th>Details</th></tr>
            </thead>
            <tbody>
              {auditLog.map((entry) => (
                <tr key={entry.log_id}>
                  <td className="mono">{new Date(entry.created_at).toLocaleString()}</td>
                  <td>{entry.name || '-'}</td>
                  <td><span className={`badge ${auditBadgeClass(entry.action)}`}>{formatLabel(entry.action.toLowerCase())}</span></td>
                  <td>{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
