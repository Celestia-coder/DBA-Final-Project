// Shows the database's own message. Stays visible until dismissed.
export default function ErrorBox({ error, onClose }) {
  if (!error) return null;
  return (
    <div className="error-box" role="alert">
      <div>
        <strong>{error.code ? `Error ${error.code}` : 'Error'}</strong>
        <div className="error-message">{error.message}</div>
        {error.hint && <div className="error-hint">{error.hint}</div>}
      </div>
      {onClose && (
        <button className="btn btn-small btn-ghost" onClick={onClose} aria-label="Dismiss error">
          Dismiss
        </button>
      )}
    </div>
  );
}
