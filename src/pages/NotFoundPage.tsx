import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="page">
      <div className="empty-state panel">
        <h1>Page not found</h1>
        <p>The page you were looking for does not exist.</p>
        <Link className="btn btn-primary" to="/">
          Back to spots
        </Link>
      </div>
    </div>
  );
}
