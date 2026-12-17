import ErrorBox from './ErrorBox.jsx';

/** Standard loading / error wrapper for a useQuery result. */
export default function Loading({ query, children }) {
  if (query.loading && !query.data) return <div className="empty">Loading...</div>;
  if (query.error) return <ErrorBox error={query.error} />;
  return children;
}
