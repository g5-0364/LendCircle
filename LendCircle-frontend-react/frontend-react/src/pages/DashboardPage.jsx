// DashboardPage.jsx — wallet balance, loan counts, and loan history.
//
// React concepts used here:
//   useEffect        - loads the data once when the page opens
//   Promise.all      - runs the three API calls at the same time
//   derived values   - the two loan counts are calculated from the loans
//                      list, not stored separately
//   .map() with key  - turns the loans array into table rows
//   conditional JSX  - the warning banner shows only for restricted accounts
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatCurrency, formatDate } from '../format.js';
import Icon from '../components/Icon.jsx';
import { PageHeader, StatCard, StatusBadge, CardTitle, EmptyState } from '../components/ui.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [balance, setBalance] = useState(null);
  const [loans, setLoans] = useState([]);
  const [accountStatus, setAccountStatus] = useState('active');
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    try {
      const [wallet, loanList, status] = await Promise.all([
        api.getWallet(user.user_id),
        api.getLoans(user.user_id),
        api.getAccountStatus(user.user_id),
      ]);
      setBalance(wallet.balance);
      setLoans(loanList);
      setAccountStatus(status.account_status);
    } catch (err) {
      showToast(`Could not load dashboard: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }

  // The empty array [] means: run once, when the page first appears.
  useEffect(() => {
    loadDashboard();
  }, []);

  // Worked out from the loans list on every render.
  const lendingCount = loans.filter((l) => l.lender_id === user.user_id && l.status === 'active').length;
  const borrowingCount = loans.filter((l) => l.borrower_id === user.user_id && l.status === 'active').length;

  return (
    <div className="page">
      <PageHeader title="Dashboard" subtitle="Your balance and loan activity" />

      {accountStatus === 'under_review' && (
        <div className="banner show amber">
          <Icon name="warning" />
          <div>
            <strong>Your account is under review.</strong> A fraud alert was raised on your activity.
            You cannot lend or borrow until an administrator clears it.
          </div>
        </div>
      )}
      {accountStatus === 'frozen' && (
        <div className="banner show">
          <Icon name="warning" />
          <div>
            <strong>Your account is frozen.</strong> An administrator confirmed a fraud alert.
            You cannot lend or borrow.
          </div>
        </div>
      )}

      <div className="stat-row">
        <StatCard icon="wallet" label="Wallet balance" value={balance === null ? '--' : formatCurrency(balance)} />
        <StatCard icon="bars" label="Active loans (lending)" value={lendingCount} />
        <StatCard icon="swap" color="amber" label="Active loans (borrowing)" value={borrowingCount} />
      </div>

      <div className="card">
        <CardTitle icon="chart" title="Loan history" onRefresh={loadDashboard} />

        {loading ? (
          <div className="loading">Loading loans…</div>
        ) : loans.length === 0 ? (
          <EmptyState>No loans yet. Create one from “New Loan”.</EmptyState>
        ) : (
          <table>
            <thead>
              <tr><th>Loan ID</th><th>Lender</th><th>Borrower</th><th>Amount</th><th>Status</th><th>Due</th></tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.loan_id}>
                  <td className="mono">#{loan.loan_id}</td>
                  <td>{loan.lender_name}</td>
                  <td>{loan.borrower_name}</td>
                  <td className="mono">{formatCurrency(loan.amount)}</td>
                  <td><StatusBadge status={loan.status} /></td>
                  <td className="mono">{formatDate(loan.due_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
