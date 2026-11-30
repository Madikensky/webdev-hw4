import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext';
import { Loading } from '../components/ui';

/** Renders child routes only for a logged-in user; otherwise sends them to /login and back. */
export default function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'checking') return <Loading text="Checking your session…" />;
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}
