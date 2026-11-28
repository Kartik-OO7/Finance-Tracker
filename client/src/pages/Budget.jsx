import { useCallback, useEffect, useState } from 'react';
import api, { errMsg, money, monthLabel, thisMonth } from '../api';
import { Alert, Loading } from '../components/Feedback';
import BudgetBar from '../components/BudgetBar';

export default function Budget() {
  const [month, setMonth] = useState(thisMonth());
  const [budget, setBudget] = useState(null);
  const [amount, setAmount] = useState('');
  const [cats, setCats] = useState([]);
  const [catForm, setCatForm] = useState({ name: '', type: 'expense' });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const loadBudget = useCallback(() => {
    api.get('/budget', { params: { month } }).then((r) => { setBudget(r.data); setAmount(r.data.amount || ''); }).catch((e) => setError(errMsg(e)));
  }, [month]);
  const loadCats = () => api.get('/categories').then((r) => setCats(r.data)).catch((e) => setError(errMsg(e)));

  useEffect(loadBudget, [loadBudget]);
  useEffect(() => { loadCats(); }, []);

  const saveBudget = async (e) => {
    e.preventDefault(); setError(''); setOk('');
    if (amount === '' || Number(amount) < 0) return setError('Enter a budget of 0 or more');
    try { setBudget((await api.put('/budget', { month, amount: Number(amount) })).data); setOk(`Budget saved for ${monthLabel(month)}`); } catch (err) { setError(errMsg(err)); }
  };

  const addCat = async (e) => {
    e.preventDefault(); setError(''); setOk('');
    if (!catForm.name.trim()) return setError('Enter a category name');
    try { await api.post('/categories', catForm); setCatForm({ ...catForm, name: '' }); setOk('Category added'); loadCats(); } catch (err) { setError(errMsg(err)); }
  };

  const delCat = async (c) => {
    if (!window.confirm(`Delete "${c.name}"? Existing transactions keep their category name.`)) return;
    setError(''); setOk('');
    try { await api.delete(`/categories/${c._id}`); setOk('Category deleted'); loadCats(); } catch (err) { setError(errMsg(err)); }
  };

  return (
    <>
      <header className="page-head">
        <h1>Budget &amp; categories</h1>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Select month" />
      </header>
      <Alert>{error}</Alert>
      <Alert kind="success">{ok}</Alert>

      <section className="card">
        <h3>Monthly budget for {monthLabel(month)}</h3>
        {!budget ? <Loading /> : (
          <>
            <form className="row gap wrap" onSubmit={saveBudget}>
              <input type="number" min="0" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Budget in ₹" aria-label="Monthly budget" />
              <button className="btn">Save budget</button>
            </form>
            <div className="stats">
              <div><span className="muted small">Budget</span><b>{money(budget.amount)}</b></div>
              <div><span className="muted small">Spent</span><b className="neg">{money(budget.spent)}</b></div>
              <div><span className="muted small">Remaining</span><b className={budget.remaining < 0 ? 'neg' : 'pos'}>{money(budget.remaining)}</b></div>
            </div>
            <BudgetBar amount={budget.amount} spent={budget.spent} />
          </>
        )}
      </section>

      <section className="card">
        <h3>Categories</h3>
        <form className="row gap wrap" onSubmit={addCat}>
          <input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="New category name" aria-label="Category name" />
          <select value={catForm.type} onChange={(e) => setCatForm({ ...catForm, type: e.target.value })} aria-label="Category type">
            <option value="expense">Expense</option><option value="income">Income</option>
          </select>
          <button className="btn">Add category</button>
        </form>
        {['expense', 'income'].map((type) => (
          <div key={type} className="cat-group">
            <h4>{type === 'expense' ? 'Expense categories' : 'Income categories'}</h4>
            <div className="chips">
              {cats.filter((c) => c.type === type).map((c) => (
                <span key={c._id} className="chip">{c.name}<button onClick={() => delCat(c)} aria-label={`Delete ${c.name}`}>×</button></span>
              ))}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
