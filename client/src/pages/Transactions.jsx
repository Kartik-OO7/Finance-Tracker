import { useCallback, useEffect, useState } from 'react';
import api, { dateLabel, errMsg, money, today } from '../api';
import { Alert, Empty, Loading } from '../components/Feedback';

const blank = () => ({ title: '', amount: '', type: 'expense', category: '', date: today() });

export default function Transactions() {
  const [items, setItems] = useState(null);
  const [cats, setCats] = useState([]);
  const [filter, setFilter] = useState({ type: '', category: '' });
  const [form, setForm] = useState(blank());
  const [editId, setEditId] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get('/transactions', { params: filter }).then((r) => setItems(r.data)).catch((e) => setError(errMsg(e)));
  }, [filter]);

  useEffect(load, [load]);
  useEffect(() => { api.get('/categories').then((r) => setCats(r.data)).catch((e) => setError(errMsg(e))); }, []);

  const formCats = cats.filter((c) => c.type === form.type);
  const allNames = [...new Set(cats.map((c) => c.name))];
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value, ...(k === 'type' && { category: '' }) });

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Enter a title';
    if (!(Number(form.amount) > 0)) e.amount = 'Enter an amount above 0';
    if (!form.category) e.category = 'Pick a category';
    if (!form.date) e.date = 'Pick a date';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setError(''); setOk('');
    if (!validate()) return;
    setBusy(true);
    try {
      editId ? await api.put(`/transactions/${editId}`, form) : await api.post('/transactions', form);
      setOk(editId ? 'Transaction updated' : 'Transaction added');
      setForm(blank()); setEditId(null); load();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const edit = (t) => {
    setEditId(t._id); setOk(''); setErrors({});
    setForm({ title: t.title, amount: t.amount, type: t.type, category: t.category, date: t.date.slice(0, 10) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete "${t.title}"?`)) return;
    setError(''); setOk('');
    try { await api.delete(`/transactions/${t._id}`); setOk('Transaction deleted'); load(); } catch (e) { setError(errMsg(e)); }
  };

  const exportCsv = () => {
    const rows = [['Date', 'Title', 'Type', 'Category', 'Amount'], ...items.map((t) => [t.date.slice(0, 10), `"${t.title.replace(/"/g, '""')}"`, t.type, t.category, t.amount])];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'transactions.csv' }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <header className="page-head"><h1>Transactions</h1></header>
      <Alert>{error}</Alert>
      <Alert kind="success">{ok}</Alert>

      <form className="card form-grid" onSubmit={submit} noValidate>
        <h3 className="span-all">{editId ? 'Edit transaction' : 'Add a transaction'}</h3>
        <label>Title<input value={form.title} onChange={set('title')} placeholder="e.g. Groceries" />{errors.title && <span className="field-err">{errors.title}</span>}</label>
        <label>Amount (₹)<input type="number" min="0" step="0.01" value={form.amount} onChange={set('amount')} />{errors.amount && <span className="field-err">{errors.amount}</span>}</label>
        <label>Type
          <select value={form.type} onChange={set('type')}><option value="expense">Expense</option><option value="income">Income</option></select>
        </label>
        <label>Category
          <select value={form.category} onChange={set('category')}>
            <option value="">Select…</option>
            {formCats.map((c) => <option key={c._id}>{c.name}</option>)}
          </select>
          {errors.category && <span className="field-err">{errors.category}</span>}
        </label>
        <label>Date<input type="date" value={form.date} onChange={set('date')} />{errors.date && <span className="field-err">{errors.date}</span>}</label>
        <div className="row gap end">
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : editId ? 'Save changes' : 'Add transaction'}</button>
          {editId && <button type="button" className="btn ghost" onClick={() => { setEditId(null); setForm(blank()); setErrors({}); }}>Cancel</button>}
        </div>
      </form>

      <section className="card">
        <div className="row between wrap gap">
          <h3>History</h3>
          <div className="row gap wrap">
            <select value={filter.type} onChange={(e) => setFilter({ ...filter, type: e.target.value })} aria-label="Filter by type">
              <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
            </select>
            <select value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })} aria-label="Filter by category">
              <option value="">All categories</option>
              {allNames.map((n) => <option key={n}>{n}</option>)}
            </select>
            <button className="btn ghost sm" onClick={exportCsv} disabled={!items?.length}>Export CSV</button>
          </div>
        </div>

        {!items ? <Loading /> : items.length === 0 ? <Empty>Nothing here yet. Add a transaction above, or change the filters.</Empty> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Title</th><th>Category</th><th className="r">Amount</th><th /></tr></thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t._id}>
                    <td>{dateLabel(t.date)}</td>
                    <td>{t.title}</td>
                    <td>{t.category}</td>
                    <td className={`r ${t.type === 'income' ? 'pos' : 'neg'}`}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</td>
                    <td className="r nowrap">
                      <button className="link" onClick={() => edit(t)}>Edit</button>
                      <button className="link danger" onClick={() => remove(t)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
