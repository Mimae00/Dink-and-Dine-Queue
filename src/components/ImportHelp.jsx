// Popup explaining the import file format, with step-by-step guides per device.
export default function ImportHelp({ onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal import-help-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>How to import players</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <p className="muted">
          The file is plain text — one player per line: their <b>name</b>, then <b>M</b> or <b>F</b>{' '}
          (or “male” / “female”). A space or a comma between them is fine, no gender defaults to
          Male, and duplicate names are skipped.
        </p>
        <div className="import-help-ex">
          <code>Michael M</code>
          <code>mae, F</code>
          <code>Mary Jane female</code>
        </div>

        <h3>💻 PC or laptop</h3>
        <ol className="import-steps">
          <li>Open <b>Notepad</b> (or any text editor).</li>
          <li>Type one player per line, e.g. <code>Michael M</code>.</li>
          <li>
            <b>Save As…</b> and name it something like <code>players.txt</code>.
          </li>
          <li>Click <b>Import players from text file</b> and choose it.</li>
        </ol>

        <h3>🤖 Android phone</h3>
        <ol className="import-steps">
          <li>Open an AI app (ChatGPT, Gemini, Copilot…).</li>
          <li>
            List the players and ask it to make a downloadable text file — e.g. “Put these in a
            .txt file, one per line: <i>Michael M, Mae F, Ahl M</i>”.
          </li>
          <li>Download the <code>.txt</code> (it goes to Files / Downloads).</li>
          <li>Tap <b>Import players from text file</b> and pick it.</li>
        </ol>

        <h3>🍎 iPhone</h3>
        <ol className="import-steps">
          <li>Open an AI app (ChatGPT, Gemini…).</li>
          <li>Ask it to export your player list as a <code>.txt</code> file.</li>
          <li>Save the file to the <b>Files</b> app.</li>
          <li>Tap <b>Import players from text file</b> and choose it from Files.</li>
        </ol>

        <div className="modal-actions">
          <button className="btn primary" onClick={onClose}>
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
