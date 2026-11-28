import { money } from '../api';

// Ruler-style progress bar: turns amber at 80% and red once the budget is crossed
export default function BudgetBar({ amount, spent }) {
  if (!amount) return <p className="muted">No budget set for this month yet.</p>;
  const pct = (spent / amount) * 100;
  const state = pct >= 100 ? 'over' : pct >= 80 ? 'near' : 'ok';
  const note = state === 'over' ? `Over budget by ${money(spent - amount)}` : state === 'near' ? 'Close to your limit' : 'On track';
  return (
    <div>
      <div className={`ruler ${state}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin="0" aria-valuemax="100">
        <div className="fill" style={{ width: Math.min(pct, 100) + '%' }} />
      </div>
      <div className="row between small">
        <span className={`status ${state}`}>{note}</span>
        <span className="muted">{Math.round(pct)}% used</span>
      </div>
    </div>
  );
}
