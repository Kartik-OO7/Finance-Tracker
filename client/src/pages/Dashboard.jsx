import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { dateLabel, errMsg, money, monthLabel, thisMonth } from '../api';
import { useAuth } from '../context/AuthContext';
import { Alert, Empty, Loading } from '../components/Feedback';
import BudgetBar from '../components/BudgetBar';

export default function Dashboard() {
  const { user } = useAuth();
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [budget, setBudget] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    Promise.all([api.get('/transactions/summary', { params: { month } }), api.get('/budget', { params: { month } })])
      .then(([s, b]) => { setData(s.data); setBudget(b.data); })
      .catch((e) => setError(errMsg(e)));
  }, [month]);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Loading />;

  const trend = data.trend.map((t) => ({ ...t, label: monthLabel(t.month).split(' ')[0].slice(0, 3) }));
  const top = data.byCategory[0]?.total || 1;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Hi, {user.name.split(' ')[0]}</h1>
          <p className="muted">Here is how your money looks.</p>
        </div>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Select month" />
      </header>

      <section className="balance">
        <span className="muted">Total balance</span>
        <strong className={data.balance < 0 ? 'neg' : ''}>{money(data.balance)}</strong>
        <div className="row gap">
          <span className="pill inc">Income {money(data.income)}</span>
          <span className="pill exp">Expenses {money(data.expense)}</span>
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h3>{monthLabel(month)}</h3>
          <div className="row between"><span className="muted">Income</span><b className="pos">{money(data.monthIncome)}</b></div>
          <div className="row between"><span className="muted">Spent</span><b className="neg">{money(data.monthExpense)}</b></div>
          <hr />
          <BudgetBar amount={budget.amount} spent={budget.spent} />
          <p className="small"><Link to="/budget">{budget.amount ? 'Manage budget' : 'Set a budget'}</Link></p>
        </section>

        <section className="card">
          <h3>Where it went this month</h3>
          {data.byCategory.length === 0 ? <Empty>No expenses yet this month.</Empty> : data.byCategory.slice(0, 6).map((c) => (
            <div key={c.category} className="cat-row">
              <div className="row between small"><span>{c.category}</span><span>{money(c.total)}</span></div>
              <div className="thin"><div style={{ width: (c.total / top) * 100 + '%' }} /></div>
            </div>
          ))}
        </section>
      </div>

      <section className="card">
        <h3>Income vs expenses, last 6 months</h3>
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{ left: -10 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} stroke="var(--muted)" />
              <YAxis tickLine={false} axisLine={false} stroke="var(--muted)" width={60} />
              <Tooltip formatter={(v) => money(v)} contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 8 }} />
              <Legend />
              <Bar dataKey="income" name="Income" fill="var(--inc)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name="Expenses" fill="var(--exp)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card">
        <div className="row between"><h3>Recent transactions</h3><Link to="/transactions" className="small">View all</Link></div>
        {data.recent.length === 0 ? <Empty>No transactions yet. Add your first one from the Transactions page.</Empty> : data.recent.map((t) => (
          <div key={t._id} className="tx-line">
            <div><b>{t.title}</b><div className="muted small">{t.category} · {dateLabel(t.date)}</div></div>
            <b className={t.type === 'income' ? 'pos' : 'neg'}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</b>
          </div>
        ))}
      </section>
    </>
  );
}
