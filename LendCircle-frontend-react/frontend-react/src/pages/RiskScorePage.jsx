// RiskScorePage.jsx — the user's 300–850 score and its four factors.
//
// The four bars are one small component (<FactorBar />) used four times
// with different props. Each bar's width is set from the API value, e.g.
// style={{ width: '75%' }}.
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Icon from '../components/Icon.jsx';
import { PageHeader } from '../components/ui.jsx';

const TIER_COLOR = { Prime: '#5FCBBD', Standard: 'var(--amber)', Review: 'var(--danger)' };

function FactorBar({ label, value }) {
  return (
    <div className="score-factor">
      <div className="score-factor-label">
        <span>{label}</span>
        <span className="mono">{value}%</span>
      </div>
      <div className="score-bar-track">
        <div className="score-bar-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function RiskScorePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [score, setScore] = useState(null);

  useEffect(() => {
    api.getRiskScore(user.user_id)
      .then(setScore)
      .catch((err) => showToast(`Could not load risk score: ${err.message}`, 'error'));
  }, []);

  if (!score) {
    return (
      <div className="page">
        <PageHeader title="Risk score" subtitle="One score, four inputs" />
        <div className="loading">Loading score…</div>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader title="Risk score" subtitle="One score, four inputs" />

      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: 320 }}>
          <div className="card-title" style={{ marginBottom: 20 }}>
            <Icon name="bars" /> Score factors
          </div>
          <FactorBar label="Identity Check" value={score.identity_score} />
          <FactorBar label="Repayment History" value={score.repayment_score} />
          <FactorBar label="Ring Signal" value={score.ring_score} />
          <FactorBar label="Behavior" value={score.behavior_score} />
        </div>

        <div className="score-card">
          <div className="score-card-label">RISK SCORE</div>
          <div className="score-card-value mono">{score.composite_score}</div>
          <div className="score-card-tier" style={{ color: TIER_COLOR[score.tier] }}>
            {score.tier} · {score.composite_score >= 650 ? 'Approved' : 'Needs review'}
          </div>
          <div className="score-legend">
            <div className="score-legend-row"><span className="score-dot prime" /><span>800+</span><span className="score-legend-name">Prime</span></div>
            <div className="score-legend-row"><span className="score-dot standard" /><span>650–799</span><span className="score-legend-name">Standard</span></div>
            <div className="score-legend-row"><span className="score-dot review" /><span>&lt;650</span><span className="score-legend-name">Review</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
