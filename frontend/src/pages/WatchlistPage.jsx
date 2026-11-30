import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import { useFetch } from '../api/useFetch';
import { Badge, ErrorMessage, Loading, formatDate } from '../components/ui';

/** A watched site needs attention if it has faulty equipment or its last inspection was not clean. */
const needsAttention = (s) =>
  s.faultyEquipmentCount > 0 || ['failed', 'needs_attention'].includes(s.lastInspection?.result);

const daysSince = (date) => Math.floor((Date.now() - new Date(`${date}T00:00:00`).getTime()) / 86400000);

export default function WatchlistPage() {
  const { data, error, loading, reload, setData } = useFetch('/me/watchlist');
  const [removeError, setRemoveError] = useState(null);
  const [removing, setRemoving] = useState(null);

  async function unwatch(site) {
    setRemoving(site.id);
    setRemoveError(null);
    try {
      await api(`/me/watchlist/${site.id}`, { method: 'DELETE' });
      setData((d) => ({ data: d.data.filter((s) => s.id !== site.id) }));
    } catch (err) {
      setRemoveError(err);
    } finally {
      setRemoving(null);
    }
  }

  if (loading && !data) return <Loading text="Loading your watchlist…" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const sites = [...data.data].sort((a, b) => needsAttention(b) - needsAttention(a));
  const attention = sites.filter(needsAttention).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My watchlist</h1>
          <p className="muted">
            {sites.length} site{sites.length === 1 ? '' : 's'} watched
            {attention > 0 && <> · <strong className="text-danger">{attention} need attention</strong></>}
          </p>
        </div>
        <button type="button" className="btn btn-small" onClick={reload} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      <ErrorMessage error={removeError} />

      {sites.length === 0 && (
        <div className="card center">
          <p>You are not watching any sites yet.</p>
          <Link to="/" className="btn btn-primary">Browse sites</Link>
        </div>
      )}

      <div className="watch-grid">
        {sites.map((s) => (
          <article key={s.id} className={`card watch-card ${needsAttention(s) ? 'watch-card-alert' : ''}`}>
            <div className="section-head">
              <h2><Link to={`/sites/${s.id}`}>{s.name}</Link></h2>
              <Badge value={s.status} />
            </div>
            <p className="muted small">{s.city?.name || 'no city'} · {s.address || 'no address'}</p>
            <dl className="facts">
              <dt>Equipment</dt>
              <dd>
                {s.equipmentCount}
                {s.faultyEquipmentCount > 0 && <span className="badge badge-faulty">{s.faultyEquipmentCount} faulty</span>}
              </dd>
              <dt>Last inspection</dt>
              <dd>
                {s.lastInspection ? (
                  <>
                    <Badge value={s.lastInspection.result} /> {formatDate(s.lastInspection.inspectedAt)}{' '}
                    <span className="muted small">({daysSince(s.lastInspection.inspectedAt)} days ago)</span>
                  </>
                ) : (
                  <span className="text-danger">never inspected</span>
                )}
              </dd>
            </dl>
            <div className="actions">
              <Link to={`/sites/${s.id}`} className="btn btn-small">Open</Link>
              <button type="button" className="btn btn-small" onClick={() => unwatch(s)} disabled={removing === s.id}>
                {removing === s.id ? 'Removing…' : 'Unwatch'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
