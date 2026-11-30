import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, fieldErrors } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ErrorMessage, Field, Loading, Success, formatDate } from '../components/ui';

function UserInfo() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // refresh from the server so counts are current
  const load = () => {
    setLoading(true);
    setError(null);
    api('/auth/me')
      .then(setUser)
      .catch(setError)
      .finally(() => setLoading(false));
  };
  useEffect(load, [setUser]);

  return (
    <section className="card">
      <h2>Account</h2>
      {loading && <Loading text="Refreshing…" />}
      <ErrorMessage error={error} onRetry={load} />
      <dl className="facts">
        <dt>Username</dt><dd>@{user.username}</dd>
        <dt>Full name</dt><dd>{user.fullName || <span className="muted">not set</span>}</dd>
        <dt>Email</dt><dd>{user.email}</dd>
        <dt>Member since</dt><dd>{formatDate(user.createdAt)}</dd>
        <dt>Watching</dt><dd><Link to="/watchlist">{user.watchedSiteCount} site{user.watchedSiteCount === 1 ? '' : 's'}</Link></dd>
      </dl>
    </section>
  );
}

function UpdateProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ username: user.username, fullName: user.fullName || '' });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const body = {};
    if (form.username !== user.username) body.username = form.username;
    if ((form.fullName.trim() || null) !== user.fullName) body.fullName = form.fullName.trim() || null;
    setSuccess(null);
    setError(null);
    if (Object.keys(body).length === 0) {
      setSuccess('Nothing to change.');
      return;
    }
    setSaving(true);
    try {
      const updated = await api('/auth/me', { method: 'PATCH', body });
      setUser(updated);
      setForm({ username: updated.username, fullName: updated.fullName || '' });
      setSuccess('Profile updated.');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  const errors = fieldErrors(error);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <section className="card">
      <h2>Change username</h2>
      <form onSubmit={onSubmit} noValidate>
        <ErrorMessage error={error && !error.details.length ? error : null} />
        <Success>{success}</Success>
        <Field label="Username" error={errors.username}>
          <input value={form.username} onChange={set('username')} autoComplete="username" />
        </Field>
        <Field label="Full name" error={errors.fullName}>
          <input value={form.fullName} onChange={set('fullName')} autoComplete="name" />
        </Field>
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </form>
    </section>
  );
}

function ChangePasswordForm() {
  const { startSession } = useAuth();
  const blank = { currentPassword: '', newPassword: '', confirm: '' };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setSuccess(null);
    setError(null);
    if (form.newPassword !== form.confirm) {
      setError({ message: 'Passwords do not match', details: [{ field: 'confirm', messages: ['does not match the new password'] }] });
      return;
    }
    setSaving(true);
    try {
      // the old token is revoked; keep working with the new one
      startSession(
        await api('/auth/me/password', {
          method: 'PUT',
          body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
        })
      );
      setForm(blank);
      setSuccess('Password changed. Other devices have been logged out.');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  const errors = fieldErrors(error);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <section className="card">
      <h2>Change password</h2>
      <form onSubmit={onSubmit} noValidate>
        <ErrorMessage error={error && !error.details.length ? error : null} />
        <Success>{success}</Success>
        <Field label="Current password" error={errors.currentPassword}>
          <input type="password" value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" />
        </Field>
        <Field label="New password (at least 8 characters)" error={errors.newPassword}>
          <input type="password" value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" error={errors.confirm}>
          <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </Field>
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Change password'}</button>
      </form>
    </section>
  );
}

export default function ProfilePage() {
  return (
    <>
      <h1>Profile</h1>
      <div className="grid-2">
        <UserInfo />
        <div className="stack">
          <UpdateProfileForm />
          <ChangePasswordForm />
        </div>
      </div>
    </>
  );
}
