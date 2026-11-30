import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, fieldErrors } from '../api/client';
import { useFetch } from '../api/useFetch';
import { ErrorMessage, Field, Loading, label } from '../components/ui';

const STATUSES = ['active', 'inactive', 'under_construction', 'decommissioned'];
const EMPTY = { name: '', address: '', cityId: '', status: 'active' };

/** Create (/sites/new) or edit (/sites/:id/edit) a site. */
export default function SiteFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();

  const cities = useFetch('/cities?limit=100');
  const existing = useFetch(editing ? `/sites/${id}` : null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing.data) {
      const s = existing.data;
      setForm({ name: s.name, address: s.address || '', cityId: s.cityId ? String(s.cityId) : '', status: s.status });
    }
  }, [existing.data]);

  if (existing.loading || cities.loading) return <Loading />;
  if (existing.error) return <ErrorMessage error={existing.error} onRetry={existing.reload} />;

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      name: form.name,
      address: form.address.trim() || null,
      cityId: form.cityId ? Number(form.cityId) : null,
      status: form.status,
    };
    try {
      const saved = await api(editing ? `/sites/${id}` : '/sites', { method: editing ? 'PUT' : 'POST', body });
      navigate(`/sites/${saved.id}`);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  const errors = fieldErrors(error);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="card form-card">
      <h1>{editing ? `Edit ${existing.data?.name}` : 'New site'}</h1>
      <form onSubmit={onSubmit} noValidate>
        <ErrorMessage error={error} />
        <Field label="Name" error={errors.name}>
          <input value={form.name} onChange={set('name')} required autoFocus />
        </Field>
        <Field label="Address" error={errors.address}>
          <input value={form.address} onChange={set('address')} />
        </Field>
        <Field label="City" error={errors.cityId}>
          <select value={form.cityId} onChange={set('cityId')}>
            <option value="">— none —</option>
            {cities.data?.data.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        {cities.error && <ErrorMessage error={cities.error} onRetry={cities.reload} />}
        <Field label="Status" error={errors.status}>
          <select value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        </Field>
        <div className="actions">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          <Link to={editing ? `/sites/${id}` : '/'} className="btn">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
