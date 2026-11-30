import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { fieldErrors } from '../api/client';
import { ErrorMessage, Field } from '../components/ui';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && !submitting) return <Navigate to={from} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(form.username, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  const errors = fieldErrors(error);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="card auth-card">
      <h1>Log in</h1>
      {from !== '/' && <p className="muted">Log in to continue to <code>{from}</code>.</p>}
      <form onSubmit={onSubmit} noValidate>
        <ErrorMessage error={error && !error.details.length ? error : null} />
        <Field label="Username or email" error={errors.username}>
          <input value={form.username} onChange={set('username')} autoComplete="username" autoFocus required />
        </Field>
        <Field label="Password" error={errors.password}>
          <input type="password" value={form.password} onChange={set('password')} autoComplete="current-password" required />
        </Field>
        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="muted">
        No account? <Link to="/signup" state={{ from }}>Sign up</Link>
      </p>
      <p className="hint">Demo account: <code>demo</code> / <code>password123</code></p>
    </div>
  );
}
