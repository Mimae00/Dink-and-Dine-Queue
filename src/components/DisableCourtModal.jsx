import { useState } from 'react'

const clock = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

function startOfHour(ts) {
  const d = new Date(ts)
  d.setMinutes(0, 0, 0)
  return d.getTime()
}
function nextHour(ts) {
  const s = startOfHour(ts)
  return s === ts ? s : s + 3600000
}

// Disable a court — either instantly (for the rest of its time) or for a chosen
// hourly window within the session / the court's own window.
export default function DisableCourtModal({ court, now, sessionEnd, onAdd, onRemove, onClose }) {
  const ends = [court.endsAt, sessionEnd].filter((v) => v != null)
  const top = ends.length ? Math.min(...ends) : startOfHour(now) + 8 * 3600000

  const earliest = Math.max(nextHour(now), court.startsAt ?? 0)
  const marks = []
  for (let t = earliest; t <= top; t += 3600000) marks.push(t)
  const startMarks = marks.filter((m) => m < top)

  const [start, setStart] = useState(startMarks[0] ?? earliest)
  const [end, setEnd] = useState((startMarks[0] ?? earliest) + 3600000)

  const endMarks = marks.filter((m) => m > start)
  const effEnd = endMarks.includes(end) ? end : endMarks[0] ?? null
  const noRoom = startMarks.length === 0 || endMarks.length === 0
  const canDisableNow = top > now

  const existing = court.disabled || []

  function changeStart(v) {
    const sv = Number(v)
    setStart(sv)
    if (!(end > sv)) setEnd(sv + 3600000)
  }

  function disableWindow() {
    if (noRoom || effEnd == null) return
    onAdd(court.id, { startsAt: start, endsAt: effEnd })
    onClose()
  }

  function disableNow() {
    if (!canDisableNow) return
    onAdd(court.id, { startsAt: now, endsAt: top })
    onClose()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Disable {court.name}</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="muted">Take this court out — now, or for a set window. It won't take games.</p>

        <button className="btn finish wide" onClick={disableNow} disabled={!canDisableNow}>
          ⏸ Disable now (until {clock(top)})
        </button>

        <p className="disable-or muted">or disable for a window</p>

        {noRoom ? (
          <p className="warn">No full hour left to schedule a window.</p>
        ) : (
          <div className="per-court">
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
            <button className="btn ghost" onClick={disableWindow}>
              Disable this window
            </button>
          </div>
        )}

        {existing.length > 0 && (
          <ul className="fp-list">
            {existing.map((w, i) => (
              <li key={i} className="fp-item">
                <span>
                  ⏸ {clock(w.startsAt)} – {clock(w.endsAt)}
                </span>
                <button className="link-btn danger" onClick={() => onRemove(court.id, i)}>
                  remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
