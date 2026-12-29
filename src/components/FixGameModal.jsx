import { useState } from 'react'
import { GAME_TYPES, typeFromTeams } from '../gameLogic.js'

// Build a specific matchup by hand (Team A vs Team B) and add it to the queue.
// It waits there and only starts on a court once all four players are free.
export default function FixGameModal({ players, playersById, onAdd, onClose }) {
  const [sel, setSel] = useState({ a0: '', a1: '', b0: '', b1: '' })

  const ids = [sel.a0, sel.a1, sel.b0, sel.b1]
  const chosen = ids.filter(Boolean)
  const complete = chosen.length === 4 && new Set(chosen).size === 4
  const eligible = players.filter((p) => p.checkedIn)
  const type = complete ? typeFromTeams([sel.a0, sel.a1], [sel.b0, sel.b1], playersById) : null

  function optionsFor(slot) {
    return eligible.filter((p) => p.id === sel[slot] || !chosen.includes(p.id))
  }

  function renderSlot(slot, side) {
    return (
      <div className={`edit-slot empty ${side}`}>
        <select
          className="select"
          value={sel[slot]}
          onChange={(e) => setSel((s) => ({ ...s, [slot]: e.target.value }))}
        >
          <option value="">— pick player —</option>
          {optionsFor(slot).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.gender})
            </option>
          ))}
        </select>
      </div>
    )
  }

  function add() {
    if (!complete) return
    onAdd({ teamA: [sel.a0, sel.a1], teamB: [sel.b0, sel.b1] })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Fix a game</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="muted">
          Choose the four players and their teams. The game joins the queue and starts once all
          four are free.
        </p>
        <p className="muted center">{type ? GAME_TYPES[type]?.label : 'Pick 4 players'}</p>

        {eligible.length < 4 && (
          <p className="warn">Check in at least 4 players to fix a game.</p>
        )}

        <div className="edit-teams">
          <div className="edit-team left">
            <h3>Team A</h3>
            {renderSlot('a0', 'left')}
            {renderSlot('a1', 'left')}
          </div>
          <span className="vs">vs</span>
          <div className="edit-team right">
            <h3>Team B</h3>
            {renderSlot('b0', 'right')}
            {renderSlot('b1', 'right')}
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={add} disabled={!complete}>
            Add to queue
          </button>
        </div>
      </div>
    </div>
  )
}
