import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useFetch } from '../api/useFetch';
import { useWatchedIds } from '../api/useWatchedIds';
import { Badge, ErrorMessage, Loading, WatchButton, formatDate } from '../components/ui';

function Overview() {
  const { data, error, loading, reload } = useFetch('/stats/overview');
  if (loading) return <Loading text="Loading overview…" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  const tiles = [
    ['Sites', data.sites.total, `${data.sites.byStatus.active} active`],
    ['Need attention', data.sites.needingAttention, 'active sites with faults or bad inspections'],
    ['Equipment', data.equipment.total, `${data.equipment.byStatus.faulty} faulty`],
    [
      'Inspections (30 days)',
      Object.values(data.inspectionsLast30Days).reduce((a, b) => a + b, 0),
      `${data.inspectionsLast30Days.failed} failed`,
    ],
  ];
  return (
    <div className="tiles">
      {tiles.map(([title, value, sub]) => (
        <div key={title} className="tile">
          <div className="tile-title">{title}</div>
          <div className="tile-value">{value}</div>
          <div className="tile-sub">{sub}</div>
        </div>
      ))}
    </div>
  );
}

export default function SitesPage() {
  const { isAuthenticated } = useAuth();
  const { data, error, loading, reload, setData } = useFetch('/sites?limit=100&sort=name');
  const watched = useWatchedIds();

  return (
    <>
      <div className="page-head">
        <h1>Telecom sites</h1>
        {isAuthenticated ? (
          <Link to="/sites/new" className="btn btn-primary">+ New site</Link>
        ) : (
          <span className="muted"><Link to="/login">Log in</Link> to add sites and build a watchlist.</span>
        )}
      </div>

      <Overview />

      {loading && <Loading text="Loading sites…" />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && data.data.length === 0 && <p className="muted">No sites yet.</p>}
      {data && data.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Site</th>
                <th>City</th>
                <th>Status</th>
                <th>Equipment</th>
                <th>Last inspection</th>
                <th title="Users watching this site">Watchers</th>
                {isAuthenticated && <th />}
              </tr>
            </thead>
            <tbody>
              {data.data.map((site) => (
                <tr key={site.id}>
                  <td>
                    <Link to={`/sites/${site.id}`}>{site.name}</Link>
                    <div className="muted small">{site.address || 'no address'}</div>
                  </td>
                  <td>{site.city?.name || <span className="muted">—</span>}</td>
                  <td><Badge value={site.status} /></td>
                  <td>
                    {site.equipmentCount}
                    {site.faultyEquipmentCount > 0 && (
                      <span className="badge badge-faulty">{site.faultyEquipmentCount} faulty</span>
                    )}
                  </td>
                  <td>
                    {site.lastInspection ? (
                      <>
                        <Badge value={site.lastInspection.result} />{' '}
                        <span className="muted small">{formatDate(site.lastInspection.inspectedAt)}</span>
                      </>
                    ) : (
                      <span className="muted">never</span>
                    )}
                  </td>
                  <td>{site.watcherCount}</td>
                  {isAuthenticated && (
                    <td>
                      {watched.ready && <WatchButton
                        siteId={site.id}
                        watching={watched.ids.has(site.id)}
                        onChange={(on) => {
                          watched.setWatching(site.id, on);
                          setData((d) => ({
                            ...d,
                            data: d.data.map((s) =>
                              s.id === site.id ? { ...s, watcherCount: s.watcherCount + (on ? 1 : -1) } : s
                            ),
                          }));
                        }}
                      />}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
