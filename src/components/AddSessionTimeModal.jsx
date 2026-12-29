// Extend the session by a fixed amount. Only two choices: 30 minutes or 1 hour.
export default function AddSessionTimeModal({ onAdd, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Add session time</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="muted">How much time to add to the session?</p>

        <div className="add-time-options">
          <button className="btn primary" onClick={() => onAdd(30)}>
            + 30 minutes
          </button>
          <button className="btn primary" onClick={() => onAdd(60)}>
            + 1 hour
          </button>
        </div>

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
