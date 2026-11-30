import { cloneElement, useId, useState } from 'react';
import { api } from '../api/client';

export function Loading({ text = 'Loading…' }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {text}
    </div>
  );
}

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="alert alert-error" role="alert">
      <span>{error.message || String(error)}</span>
      {onRetry && (
        <button type="button" className="btn btn-small" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function Success({ children }) {
  if (!children) return null;
  return <div className="alert alert-success" role="status">{children}</div>;
}

const LABELS = {
  under_construction: 'under construction',
  needs_attention: 'needs attention',
  power_unit: 'power unit',
};
export const label = (value) => LABELS[value] || value;

export function Badge({ value }) {
  if (!value) return <span className="muted">—</span>;
  return <span className={`badge badge-${value}`}>{label(value)}</span>;
}

/** A labelled input with the server's validation message underneath. */
export function Field({ label: text, error, children }) {
  const id = useId();
  const input = cloneElement(children, {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  });
  return (
    <div className={`field${error ? ' field-invalid' : ''}`}>
      <label className="field-label" htmlFor={id}>{text}</label>
      {input}
      {error && <span id={`${id}-error`} className="field-error">{error}</span>}
    </div>
  );
}

/** Star toggle that adds a site to / removes it from the user's watchlist. */
export function WatchButton({ siteId, watching, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      if (watching) await api(`/me/watchlist/${siteId}`, { method: 'DELETE' });
      else await api('/me/watchlist', { method: 'POST', body: { siteId } });
      onChange(!watching);
    } catch (err) {
      // 404 on remove means it was already gone
      if (watching && err.status === 404) onChange(false);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`btn btn-small ${watching ? 'btn-watching' : ''}`}
      onClick={toggle}
      disabled={busy}
      title={error || (watching ? 'Remove from watchlist' : 'Add to watchlist')}
    >
      {busy ? '…' : watching ? '★ Watching' : '☆ Watch'}
      {error && <span className="field-error"> !</span>}
    </button>
  );
}

export const formatDate = (value) =>
  value ? new Date(value.length === 10 ? `${value}T00:00:00` : value).toLocaleDateString() : '—';

export const formatMoney = (kzt) => `${Number(kzt).toLocaleString()} ₸`;
