import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="card center">
      <h1>Page not found</h1>
      <p className="muted">There is nothing at this address.</p>
      <Link to="/" className="btn btn-primary">Back to sites</Link>
    </div>
  );
}
