import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api';
import { Alert } from '../components/Feedback';

export default function Auth({ mode }) {
  const signup = mode === 'signup';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverErr, setServerErr] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (signup && !form.name.trim()) e.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 6) e.password = 'Use at least 6 characters';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setServerErr('');
    if (!validate()) return;
    setBusy(true);
    try {
      signup ? await register(form.name, form.email, form.password) : await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setServerErr(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-side">
        <h1>Ledgerly</h1>
        <p>Know where every rupee went, and what is left for the rest of the month.</p>
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
        <Alert>{serverErr}</Alert>
        {signup && (
          <label>Name
            <input value={form.name} onChange={set('name')} autoComplete="name" />
            {errors.name && <span className="field-err">{errors.name}</span>}
          </label>
        )}
        <label>Email
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
          {errors.email && <span className="field-err">{errors.email}</span>}
        </label>
        <label>Password
          <input type="password" value={form.password} onChange={set('password')} autoComplete={signup ? 'new-password' : 'current-password'} />
          {errors.password && <span className="field-err">{errors.password}</span>}
        </label>
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
        <p className="muted small center">
          {signup ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  );
}
