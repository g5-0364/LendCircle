// api.js — every call to the backend goes through here.
//
// The backend (Node.js + Express) runs on port 4001. It runs the SQL and
// sends back JSON. Keeping all fetch calls in one file means a component
// just writes  api.getWallet(id)  instead of repeating fetch code.

const API_BASE = 'http://localhost:4001/api';

// One shared helper: sends the request, turns the reply into an object,
// and throws an Error with the backend's message if the request failed.
async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  // .catch(() => ({})) — if the reply has no JSON body, use an empty object
  const data = await res.json().catch(() => ({}));

  // res.ok is true for status 200–299. Anything else (400, 403, 409, 500)
  // becomes an error, using the message the backend sent if there is one.
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // accounts
  login: (email, password) =>
    request('/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signup: (name, email, password) =>
    request('/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) }),

  // users, wallets, loans
  getUsers: () => request('/users'),
  getAccountStatus: (userId) => request(`/users/${userId}/status`),
  getWallet: (userId) => request(`/wallet/${userId}`),
  getLoans: (userId) => request(`/loans/${userId}`),
  createLoan: (loan) => request('/loans', { method: 'POST', body: JSON.stringify(loan) }),

  // risk score
  getRiskScore: (userId) => request(`/risk-score/${userId}`),

  // fraud (admin)
  runFraudScan: () => request('/fraud-scan', { method: 'POST' }),
  getFraudAlerts: () => request('/fraud-alerts'),
  freezeAlert: (alertId) => request(`/fraud-alerts/${alertId}/freeze`, { method: 'POST' }),
  dismissAlert: (alertId) => request(`/fraud-alerts/${alertId}/dismiss`, { method: 'POST' }),
  getAuditLog: () => request('/audit-log'),
};
