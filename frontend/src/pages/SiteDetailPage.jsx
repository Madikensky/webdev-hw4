import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, fieldErrors } from '../api/client';
import { useFetch } from '../api/useFetch';
import { useWatchedIds } from '../api/useWatchedIds';
import { useAuth } from '../auth/AuthContext';
import { Badge, ErrorMessage, Field, Loading, WatchButton, formatDate, formatMoney, label } from '../components/ui';

const EQUIPMENT_TYPES = ['antenna', 'router', 'switch', 'power_unit', 'battery', 'other'];
const EQUIPMENT_STATUSES = ['working', 'faulty', 'decommissioned'];
const INSPECTION_RESULTS = ['passed', 'needs_attention', 'failed'];
const today = () => new Date().toISOString().slice(0, 10);

/** Shared state for the small add/edit forms on this page. */
function useSubmit(onDone) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function run(fn) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onDone?.();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return { error, busy, run, errors: fieldErrors(error), setError };
}

function LeaseSection({ site, canEdit, onChanged }) {
  const lease = site.lease;
  const [editing, setEditing] = useState(false);
  const blank = { landlord: '', monthlyRent: '', startDate: today(), endDate: '' };
  const [form, setForm] = useState(blank);
  const submit = useSubmit(() => {
    setEditing(false);
    onChanged();
  });

  function startEdit() {
    setForm(
      lease
        ? { landlord: lease.landlord, monthlyRent: String(lease.monthlyRent), startDate: lease.startDate, endDate: lease.endDate || '' }
        : blank
    );
    submit.setError(null);
    setEditing(true);
  }

  function save(e) {
    e.preventDefault();
    const body = {
      landlord: form.landlord,
      monthlyRent: form.monthlyRent === '' ? NaN : Number(form.monthlyRent),
      startDate: form.startDate,
      endDate: form.endDate || null,
    };
    if (Number.isNaN(body.monthlyRent)) {
      submit.setError({ message: 'Check the form', details: [{ field: 'monthlyRent', messages: ['must be a number'] }] });
      return;
    }
    submit.run(() =>
      lease
        ? api(`/leases/${lease.id}`, { method: 'PUT', body })
        : api('/leases', { method: 'POST', body: { siteId: site.id, ...body } })
    );
  }

  function remove() {
    if (window.confirm('Delete this lease contract?')) submit.run(() => api(`/leases/${lease.id}`, { method: 'DELETE' }));
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const expired = lease?.endDate && lease.endDate < today();

  return (
    <section className="card">
      <div className="section-head">
        <h2>Lease</h2>
        {canEdit && !editing && (
          <div className="actions">
            <button type="button" className="btn btn-small" onClick={startEdit}>{lease ? 'Edit' : '+ Add lease'}</button>
            {lease && <button type="button" className="btn btn-small btn-danger" onClick={remove} disabled={submit.busy}>Delete</button>}
          </div>
        )}
      </div>
      {!editing && <ErrorMessage error={submit.error} />}
      {!editing && !lease && <p className="muted">No lease contract on file.</p>}
      {!editing && lease && (
        <dl className="facts">
          <dt>Landlord</dt><dd>{lease.landlord}</dd>
          <dt>Monthly rent</dt><dd>{formatMoney(lease.monthlyRent)}</dd>
          <dt>Period</dt>
          <dd>
            {formatDate(lease.startDate)} – {lease.endDate ? formatDate(lease.endDate) : 'open-ended'}
            {expired && <span className="badge badge-failed">expired</span>}
          </dd>
        </dl>
      )}
      {editing && (
        <form onSubmit={save} className="inline-form" noValidate>
          <ErrorMessage error={submit.error && !submit.error.details?.length ? submit.error : null} />
          <Field label="Landlord" error={submit.errors.landlord}><input value={form.landlord} onChange={set('landlord')} /></Field>
          <Field label="Monthly rent, ₸" error={submit.errors.monthlyRent}>
            <input type="number" min="0" step="1" value={form.monthlyRent} onChange={set('monthlyRent')} />
          </Field>
          <Field label="Start" error={submit.errors.startDate}><input type="date" value={form.startDate} onChange={set('startDate')} /></Field>
          <Field label="End (optional)" error={submit.errors.endDate}><input type="date" value={form.endDate} onChange={set('endDate')} /></Field>
          <div className="actions">
            <button className="btn btn-primary btn-small" disabled={submit.busy}>{submit.busy ? 'Saving…' : 'Save lease'}</button>
            <button type="button" className="btn btn-small" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}

function EquipmentSection({ siteId, canEdit, onChanged }) {
  const list = useFetch(`/sites/${siteId}/equipment?limit=100`);
  const blank = { type: 'antenna', model: '', serialNumber: '', status: 'working', installedAt: '' };
  const [form, setForm] = useState(blank);
  const [adding, setAdding] = useState(false);
  const [rowError, setRowError] = useState(null);
  const refresh = () => {
    list.reload();
    onChanged();
  };
  const submit = useSubmit(() => {
    setForm(blank);
    setAdding(false);
    refresh();
  });

  function add(e) {
    e.preventDefault();
    submit.run(() =>
      api(`/sites/${siteId}/equipment`, { method: 'POST', body: { ...form, installedAt: form.installedAt || null } })
    );
  }

  async function rowAction(fn) {
    setRowError(null);
    try {
      await fn();
      refresh();
    } catch (err) {
      setRowError(err);
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <section className="card">
      <div className="section-head">
        <h2>Equipment</h2>
        {canEdit && !adding && <button type="button" className="btn btn-small" onClick={() => setAdding(true)}>+ Add equipment</button>}
      </div>
      {adding && (
        <form onSubmit={add} className="inline-form" noValidate>
          <ErrorMessage error={submit.error && !submit.error.details.length ? submit.error : null} />
          <Field label="Type" error={submit.errors.type}>
            <select value={form.type} onChange={set('type')}>{EQUIPMENT_TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}</select>
          </Field>
          <Field label="Model" error={submit.errors.model}><input value={form.model} onChange={set('model')} /></Field>
          <Field label="Serial number" error={submit.errors.serialNumber}><input value={form.serialNumber} onChange={set('serialNumber')} /></Field>
          <Field label="Status" error={submit.errors.status}>
            <select value={form.status} onChange={set('status')}>{EQUIPMENT_STATUSES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
          </Field>
          <Field label="Installed" error={submit.errors.installedAt}><input type="date" value={form.installedAt} onChange={set('installedAt')} /></Field>
          <div className="actions">
            <button className="btn btn-primary btn-small" disabled={submit.busy}>{submit.busy ? 'Adding…' : 'Add'}</button>
            <button type="button" className="btn btn-small" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}
      <ErrorMessage error={rowError} />
      {list.loading && !list.data && <Loading />}
      <ErrorMessage error={list.error} onRetry={list.reload} />
      {list.data && list.data.data.length === 0 && <p className="muted">No equipment installed.</p>}
      {list.data && list.data.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Type</th><th>Model</th><th>Serial</th><th>Status</th><th>Installed</th>{canEdit && <th />}</tr>
            </thead>
            <tbody>
              {list.data.data.map((item) => (
                <tr key={item.id}>
                  <td>{label(item.type)}</td>
                  <td>{item.model}</td>
                  <td><code>{item.serialNumber}</code></td>
                  <td>
                    {canEdit ? (
                      <select
                        className={`status-select badge-${item.status}`}
                        value={item.status}
                        onChange={(e) => rowAction(() => api(`/equipment/${item.id}`, { method: 'PATCH', body: { status: e.target.value } }))}
                      >
                        {EQUIPMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    ) : (
                      <Badge value={item.status} />
                    )}
                  </td>
                  <td>{formatDate(item.installedAt)}</td>
                  {canEdit && (
                    <td>
                      <button
                        type="button"
                        className="btn btn-small btn-danger"
                        onClick={() =>
                          window.confirm(`Remove ${item.model} (${item.serialNumber})?`) &&
                          rowAction(() => api(`/equipment/${item.id}`, { method: 'DELETE' }))
                        }
                      >
                        Remove
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function InspectionsSection({ siteId, canEdit, onChanged }) {
  const { user } = useAuth();
  const list = useFetch(`/sites/${siteId}/inspections?limit=100`);
  const blank = { inspector: user?.fullName || user?.username || '', inspectedAt: today(), result: 'passed', notes: '' };
  const [form, setForm] = useState(blank);
  const [adding, setAdding] = useState(false);
  const [rowError, setRowError] = useState(null);
  const refresh = () => {
    list.reload();
    onChanged();
  };
  const submit = useSubmit(() => {
    setAdding(false);
    refresh();
  });

  function add(e) {
    e.preventDefault();
    submit.run(() =>
      api(`/sites/${siteId}/inspections`, { method: 'POST', body: { ...form, notes: form.notes.trim() || null } })
    );
  }

  async function remove(item) {
    if (!window.confirm(`Delete the inspection from ${formatDate(item.inspectedAt)}?`)) return;
    setRowError(null);
    try {
      await api(`/inspections/${item.id}`, { method: 'DELETE' });
      refresh();
    } catch (err) {
      setRowError(err);
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <section className="card">
      <div className="section-head">
        <h2>Inspections</h2>
        {canEdit && !adding && (
          <button type="button" className="btn btn-small" onClick={() => { setForm(blank); setAdding(true); }}>+ Log inspection</button>
        )}
      </div>
      {adding && (
        <form onSubmit={add} className="inline-form" noValidate>
          <ErrorMessage error={submit.error && !submit.error.details.length ? submit.error : null} />
          <Field label="Inspector" error={submit.errors.inspector}><input value={form.inspector} onChange={set('inspector')} /></Field>
          <Field label="Date" error={submit.errors.inspectedAt}><input type="date" value={form.inspectedAt} onChange={set('inspectedAt')} /></Field>
          <Field label="Result" error={submit.errors.result}>
            <select value={form.result} onChange={set('result')}>{INSPECTION_RESULTS.map((r) => <option key={r} value={r}>{label(r)}</option>)}</select>
          </Field>
          <Field label="Notes" error={submit.errors.notes}><textarea rows="2" value={form.notes} onChange={set('notes')} /></Field>
          <div className="actions">
            <button className="btn btn-primary btn-small" disabled={submit.busy}>{submit.busy ? 'Saving…' : 'Save'}</button>
            <button type="button" className="btn btn-small" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}
      <ErrorMessage error={rowError} />
      {list.loading && !list.data && <Loading />}
      <ErrorMessage error={list.error} onRetry={list.reload} />
      {list.data && list.data.data.length === 0 && <p className="muted">No inspections yet.</p>}
      <ul className="timeline">
        {list.data?.data.map((item) => (
          <li key={item.id}>
            <div className="timeline-head">
              <Badge value={item.result} />
              <strong>{formatDate(item.inspectedAt)}</strong>
              <span className="muted">by {item.inspector}</span>
              {canEdit && (
                <button type="button" className="btn btn-small btn-link" onClick={() => remove(item)}>delete</button>
              )}
            </div>
            {item.notes && <p>{item.notes}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SiteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const site = useFetch(`/sites/${id}`);
  const watched = useWatchedIds();
  const [deleteError, setDeleteError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  if (site.loading && !site.data) return <Loading text="Loading site…" />;
  if (site.error) {
    return (
      <>
        <ErrorMessage error={site.error} onRetry={site.error.status === 404 ? undefined : site.reload} />
        <Link to="/">← Back to sites</Link>
      </>
    );
  }
  const s = site.data;

  async function deleteSite(force = false) {
    if (!window.confirm(force ? `Delete "${s.name}" together with all its equipment and inspections?` : `Delete "${s.name}"?`)) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api(`/sites/${s.id}${force ? '?force=true' : ''}`, { method: 'DELETE' });
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err);
      setDeleting(false);
    }
  }

  return (
    <>
      <Link to="/" className="back">← All sites</Link>
      <div className="page-head">
        <div>
          <h1>{s.name} <Badge value={s.status} /></h1>
          <p className="muted">
            {s.address || 'No address'} · {s.city ? `${s.city.name}, ${s.city.region || ''}` : 'no city'} ·{' '}
            {s.watcherCount} watcher{s.watcherCount === 1 ? '' : 's'}
          </p>
        </div>
        {isAuthenticated && (
          <div className="actions">
            {watched.ready && (
              <WatchButton
                siteId={s.id}
                watching={watched.ids.has(s.id)}
                onChange={(on) => {
                  watched.setWatching(s.id, on);
                  site.reload();
                }}
              />
            )}
            <Link to={`/sites/${s.id}/edit`} className="btn btn-small">Edit</Link>
            <button type="button" className="btn btn-small btn-danger" onClick={() => deleteSite(false)} disabled={deleting}>
              Delete
            </button>
          </div>
        )}
      </div>

      {deleteError && (
        <div className="alert alert-error" role="alert">
          <span>{deleteError.message}</span>
          {deleteError.status === 409 && (
            <button type="button" className="btn btn-small btn-danger" onClick={() => deleteSite(true)}>
              Delete everything
            </button>
          )}
        </div>
      )}

      {!isAuthenticated && (
        <p className="alert alert-info"><span><Link to="/login" state={{ from: `/sites/${s.id}` }}>Log in</Link> to edit this site, log inspections or watch it.</span></p>
      )}

      <div className="grid-2">
        <section className="card">
          <h2>Health</h2>
          <dl className="facts">
            <dt>Equipment</dt><dd>{s.equipmentCount} installed, {s.faultyEquipmentCount} faulty</dd>
            <dt>Inspections</dt><dd>{s.inspectionCount}</dd>
            <dt>Last inspection</dt>
            <dd>{s.lastInspection ? <><Badge value={s.lastInspection.result} /> {formatDate(s.lastInspection.inspectedAt)}</> : 'never'}</dd>
          </dl>
        </section>
        <LeaseSection site={s} canEdit={isAuthenticated} onChanged={site.reload} />
      </div>
      <EquipmentSection siteId={s.id} canEdit={isAuthenticated} onChanged={site.reload} />
      <InspectionsSection siteId={s.id} canEdit={isAuthenticated} onChanged={site.reload} />
    </>
  );
}
