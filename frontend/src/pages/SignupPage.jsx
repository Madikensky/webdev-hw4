import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { fieldErrors } from '../api/client';
import { ErrorMessage, Field } from '../components/ui';

export default function SignupPage() {
  const { signup, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ username: '', email: '', fullName: '', password: '', confirm: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && !submitting) return <Navigate to={from} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirm) {
      setError({ message: 'Passwords do not match', details: [{ field: 'confirm', messages: ['does not match the password'] }] });
      return;
    }
    setSubmitting(true);
    try {
      await signup({
        username: form.username,
        email: form.email,
        password: form.password,
        fullName: form.fullName.trim() || null,
      });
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
      <h1>Create an account</h1>
      <form onSubmit={onSubmit} noValidate>
        <ErrorMessage error={error && !error.details.length ? error : null} />
        <Field label="Username" error={errors.username}>
          <input value={form.username} onChange={set('username')} autoComplete="username" autoFocus required />
        </Field>
        <Field label="Email" error={errors.email}>
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        </Field>
        <Field label="Full name (optional)" error={errors.fullName}>
          <input value={form.fullName} onChange={set('fullName')} autoComplete="name" />
        </Field>
        <Field label="Password (at least 8 characters)" error={errors.password}>
          <input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" required />
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" required />
        </Field>
        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login" state={{ from }}>Log in</Link>
      </p>
    </div>
  );
}
