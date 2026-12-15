// NewLoanPage.jsx — the form to lend money to another user.
//
// How the pieces work:
//   Borrower dropdown - filled from GET /api/users when the page opens
//                       (useEffect), with the logged-in user filtered out
//   Date picker       - a normal HTML <input type="date">; the browser draws
//                       the calendar, and min={today} blocks past dates
//   Submit            - sends POST /api/loans; a toast shows the result,
//                       including the backend's reason if it was blocked
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { todayISO } from '../format.js';
import Icon from '../components/Icon.jsx';
import { PageHeader } from '../components/ui.jsx';

const EMPTY_FORM = { borrowerId: '', amount: '', dueDate: '' };

export default function NewLoanPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [borrowers, setBorrowers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Load the list of possible borrowers once, when the page opens.
  useEffect(() => {
    api.getUsers()
      .then((users) => setBorrowers(users.filter((u) => u.user_id !== user.user_id)))
      .catch((err) => showToast(`Could not load users: ${err.message}`, 'error'));
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createLoan({
        lender_id: user.user_id,
        borrower_id: Number(form.borrowerId),
        amount: Number(form.amount),
        due_date: form.dueDate,
      });
      const borrowerName = borrowers.find((b) => b.user_id === Number(form.borrowerId))?.name;
      showToast(`Loan of ₹${form.amount} to ${borrowerName} created.`, 'success');
      setForm(EMPTY_FORM); // clear the form
    } catch (err) {
      // e.g. "Blocked: this loan would create a circular lending ring."
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <PageHeader title="Create a loan" subtitle="Lend money to another user on the platform" />

      <div className="card" style={{ maxWidth: 420 }}>
        <form onSubmit={handleSubmit}>
          <label htmlFor="borrowerId">Borrower</label>
          <select id="borrowerId" name="borrowerId" value={form.borrowerId} onChange={handleChange} required>
            <option value="" disabled>Choose a borrower</option>
            {borrowers.map((b) => (
              <option key={b.user_id} value={b.user_id}>{b.name}</option>
            ))}
          </select>

          <label htmlFor="amount">Amount (₹)</label>
          <input id="amount" name="amount" type="number" min="1" step="1" value={form.amount} onChange={handleChange} required placeholder="0" />

          <label htmlFor="dueDate">Due date</label>
          <input id="dueDate" name="dueDate" type="date" min={todayISO()} value={form.dueDate} onChange={handleChange} required />

          <button type="submit" className="primary" disabled={submitting}>
            <Icon name="logo" />
            {submitting ? 'Creating…' : 'Create loan'}
          </button>
        </form>
      </div>
    </div>
  );
}
