// LoginPage.jsx — the Log in / Sign up screen.
//
// React concepts used here:
//   useState         - remembers which tab is open and what the user typed
//   controlled input - each input's value comes from state, and onChange
//                      updates the state on every keystroke
//   conditional JSX  - {mode === 'signup' && ...} shows the Name field only
//                      on the Sign up tab
import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icon.jsx';

export default function LoginPage() {
  const { login } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' or 'signup'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // One change handler for every input: the input's "name" attribute says
  // which field of the form object to update.
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser reloading the page
    setError('');
    setLoading(true);
    try {
      const userData =
        mode === 'login'
          ? await api.login(form.email, form.password)
          : await api.signup(form.name, form.email, form.password);
      // Saving the user in context re-renders App, which sends us to /dashboard
      login({ user_id: userData.user_id, name: userData.name, email: userData.email });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function switchMode(newMode) {
    setMode(newMode);
    setError('');
  }

  return (
    <div className="auth-screen">
      <div className="auth-box">
        <div className="auth-brand">
          <div className="brand-mark"><Icon name="logo" /></div>
          <div className="brand">Lend<span>Circle</span></div>
        </div>

        <div className="auth-tabs">
          <div className={`auth-tab ${mode === 'login' ? 'active' : ''}`} onClick={() => switchMode('login')}>
            Log in
          </div>
          <div className={`auth-tab ${mode === 'signup' ? 'active' : ''}`} onClick={() => switchMode('signup')}>
            Sign up
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <>
              <label htmlFor="name">Name</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} required placeholder="Your name" />
            </>
          )}

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={handleChange} required placeholder="you@example.com" />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" value={form.password} onChange={handleChange} required placeholder="••••••••" />

          <button type="submit" className="primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            <Icon name={mode === 'login' ? 'login' : 'userPlus'} />
            {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>

          {error && <div className="form-msg error">{error}</div>}
        </form>
      </div>
    </div>
  );
}
