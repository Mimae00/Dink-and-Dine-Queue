import { useState } from 'react'

const clock = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

function startOfHour(ts) {
  const d = new Date(ts)
  d.setMinutes(0, 0, 0)
  return d.getTime()
}

// Add a court by picking a start and end time, on the hour, within the session.
// A court whose start time hasn't arrived yet stays disabled until then.
export default function AddCourtModal({ now, sessionStart, sessionEnd, onAdd, onClose }) {
  const earliest = Math.max(startOfHour(now), sessionStart ? startOfHour(sessionStart) : 0)
  const top = sessionEnd ?? earliest + 8 * 3600000
  const marks = []
  for (let t = earliest; t <= top; t += 3600000) marks.push(t)
  const startMarks = marks.filter((m) => m < top)

  const [start, setStart] = useState(startMarks[0] ?? earliest)
  const [end, setEnd] = useState((startMarks[0] ?? earliest) + 3600000)

  const endMarks = marks.filter((m) => m > start)
  const effEnd = endMarks.includes(end) ? end : endMarks[0] ?? null
  const tooLate = startMarks.length === 0 || endMarks.length === 0
  const notYet = start > now

  function changeStart(v) {
    const sv = Number(v)
    setStart(sv)
    if (!(end > sv)) setEnd(sv + 3600000)
  }

  function add() {
    if (tooLate || effEnd == null) return
    onAdd({ startsAt: start, endsAt: effEnd })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Add a court</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="muted">Pick when this court runs — on the hour, within the session.</p>

        {tooLate ? (
          <p className="warn">No full hour left in the session to add a court.</p>
        ) : (
          <>
            <div className="per-court">
              <label>Court time</label>
              <div className="time-range">
                <select
                  className="select time-input"
                  value={start}
                  onChange={(e) => changeStart(e.target.value)}
                >
                  {startMarks.map((m) => (
                    <option key={m} value={m}>
                      {clock(m)}
                    </option>
                  ))}
                </select>
                <span className="muted">to</span>
                <select
                  className="select time-input"
                  value={effEnd ?? ''}
                  onChange={(e) => setEnd(Number(e.target.value))}
                >
                  {endMarks.map((m) => (
                    <option key={m} value={m}>
                      {clock(m)}
                    </option>
                  ))}
                </select>
              </div>
              {notYet ? (
                <p className="muted">Disabled until it starts at {clock(start)}.</p>
              ) : (
                <p className="muted">Open now until {clock(effEnd)}.</p>
              )}
            </div>
          </>
        )}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={add} disabled={tooLate}>
            Add court
          </button>
        </div>
      </div>
    </div>
  )
}
