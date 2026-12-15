// Sidebar.jsx — the left navigation, shown on every page after login.
//
// NavLink (from React Router) is a link that knows if its page is open:
// it adds the "active" class automatically, which our CSS highlights teal.
// Clicking it changes the URL without reloading the page.
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from './Icon.jsx';

// The menu is data; .map() below turns each item into a NavLink.
const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/new-loan', label: 'New Loan', icon: 'plus' },
  { to: '/risk-score', label: 'Risk Score', icon: 'bars' },
  { to: '/admin', label: 'Admin · Fraud Alerts', icon: 'shieldCheck' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const initial = (user.name || '?').charAt(0).toUpperCase();

  return (
    <aside className="sidebar">
      <div className="brand-row">
        <div className="brand-mark"><Icon name="logo" /></div>
        <div className="brand">Lend<span>Circle</span></div>
      </div>
      <div className="brand-sub">P2P Lending Platform</div>

      <nav>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} className="nav-item">
            <Icon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-row">
          <div className="avatar">{initial}</div>
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-role">Member</div>
          </div>
        </div>
        <button onClick={logout}>Log out</button>
      </div>
    </aside>
  );
}
