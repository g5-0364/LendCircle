// ui.jsx — small building blocks reused across pages.
// Each one is a component: a function that takes props and returns JSX.
import Icon from './Icon.jsx';
import { formatLabel } from '../format.js';

// Page title + subtitle at the top of every page
export function PageHeader({ title, subtitle }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        <div className="subtitle">{subtitle}</div>
      </div>
    </div>
  );
}

// One of the three boxes at the top of the dashboard
export function StatCard({ icon, color = 'teal', label, value }) {
  return (
    <div className="stat">
      <div className={`stat-icon ${color}`}><Icon name={icon} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

// Coloured pill such as "active", "repaid", "under review".
// The status becomes a CSS class, which decides the colour.
const BADGE_CLASS = {
  active: 'active',
  repaid: 'repaid',
  defaulted: 'defaulted',
  under_review: 'fraud',
  frozen: 'defaulted',
};
export function StatusBadge({ status }) {
  return <span className={`badge ${BADGE_CLASS[status] || 'repaid'}`}>{formatLabel(status)}</span>;
}

// Card heading with an optional Refresh button on the right
export function CardTitle({ icon, title, onRefresh }) {
  return (
    <div className="flex-between">
      <div className="card-title"><Icon name={icon} />{title}</div>
      {onRefresh && (
        <button className="secondary" onClick={onRefresh}>
          <Icon name="refresh" /> Refresh
        </button>
      )}
    </div>
  );
}

// Shown when a table has no rows
export function EmptyState({ icon = 'chart', children }) {
  return (
    <div className="empty-state">
      <Icon name={icon} strokeWidth={1.5} />
      <div>{children}</div>
    </div>
  );
}
