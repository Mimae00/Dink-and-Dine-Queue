import { useState } from 'react'

// Set two players as fixed partners. They'll always be put on the same team
// whenever both are generated into a game.
export default function FixedPartnerModal({ players, fixedPairs, onAdd, onRemove, onClose }) {
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')

  const byId = {}
  players.forEach((p) => (byId[p.id] = p))
  const pairedIds = new Set(fixedPairs.flat())
  const available = players.filter((p) => !pairedIds.has(p.id))
  const canAdd = p1 && p2 && p1 !== p2

  function add() {
    if (!canAdd) return
    onAdd(p1, p2)
    setP1('')
    setP2('')
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Fixed partners</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="muted">
          Two players set as fixed partners always play on the same team in every game.
        </p>

        <div className="fp-add">
          <select className="select" value={p1} onChange={(e) => setP1(e.target.value)}>
            <option value="">— player —</option>
            {available
              .filter((p) => p.id !== p2)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
          <span className="fp-amp">+</span>
          <select className="select" value={p2} onChange={(e) => setP2(e.target.value)}>
            <option value="">— player —</option>
            {available
              .filter((p) => p.id !== p1)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
          <button className="btn primary" onClick={add} disabled={!canAdd}>
            Pair
          </button>
        </div>

        <ul className="fp-list">
          {fixedPairs.length === 0 && <li className="muted empty">No fixed partners yet.</li>}
          {fixedPairs.map(([a, b], i) => (
            <li key={i} className="fp-item">
              <span className="fp-names">
                🔗 {byId[a]?.name ?? '?'} <span className="muted">&amp;</span> {byId[b]?.name ?? '?'}
              </span>
              <button className="link-btn danger" onClick={() => onRemove(i)}>
                remove
              </button>
            </li>
          ))}
        </ul>

        <div className="modal-actions">
          <button className="btn primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
