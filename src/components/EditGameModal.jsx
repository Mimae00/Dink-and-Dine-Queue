import { useState } from 'react'
import { GAME_TYPES, deriveGameType } from '../gameLogic.js'

// Edit the line-up of an ongoing or queued game. You can check a player out
// (they leave and become unavailable), fill the empty spot from the available
// players, or regenerate just the vacated spots while keeping everyone else.
export default function EditGameModal({
  title,
  game,
  playersById,
  freePlayers,
  onSave,
  onCancelGame,
  onClose,
}) {
  const [slots, setSlots] = useState(() =>
    [
      { key: 'a0', team: 'A', id: game.teamA[0] },
      { key: 'a1', team: 'A', id: game.teamA[1] },
      { key: 'b0', team: 'B', id: game.teamB[0] },
      { key: 'b1', team: 'B', id: game.teamB[1] },
    ].map((s) => ({ ...s, preferGender: playersById[s.id]?.gender })),
  )
  const [checkedOut, setCheckedOut] = useState([])

  const usedIds = slots.filter((s) => s.id).map((s) => s.id)

  // players that can fill a slot: free players plus anyone just checked out
  // here (so a mistaken checkout can be undone)
  function optionsFor(slot) {
    const chosen = usedIds.filter((id) => id !== slot.id)
    const base = [...freePlayers, ...checkedOut.map((id) => playersById[id])].filter(Boolean)
    const seen = new Set()
    const list = base.filter((p) => {
      if (!p || chosen.includes(p.id) || seen.has(p.id)) return false
      seen.add(p.id)
      return true
    })
    const g = slot.preferGender
    return list.sort(
      (a, b) => (a.gender === g ? 0 : 1) - (b.gender === g ? 0 : 1) || a.name.localeCompare(b.name),
    )
  }

  function checkOut(key) {
    const slot = slots.find((s) => s.key === key)
    if (!slot || !slot.id) return
    const id = slot.id
    setCheckedOut((co) => [...new Set([...co, id])])
    setSlots((prev) => prev.map((s) => (s.key === key ? { ...s, id: null } : s)))
  }

  function assign(key, playerId) {
    setSlots((prev) => prev.map((s) => (s.key === key ? { ...s, id: playerId || null } : s)))
    if (playerId) setCheckedOut((co) => co.filter((id) => id !== playerId))
  }

  // fill every empty slot from available players, preferring the gender that
  // was there before so the game type is kept where possible
  function fillEmpties(current) {
    const taken = new Set(current.filter((s) => s.id).map((s) => s.id))
    const avail = freePlayers
      .filter((p) => !taken.has(p.id))
      .sort((a, b) => a.gamesPlayed - b.gamesPlayed || Math.random() - 0.5)
    return current.map((s) => {
      if (s.id) return s
      let idx = avail.findIndex((p) => p.gender === s.preferGender)
      if (idx === -1) idx = avail.length ? 0 : -1
      if (idx === -1) return s
      const chosen = avail.splice(idx, 1)[0]
      taken.add(chosen.id)
      return { ...s, id: chosen.id }
    })
  }

  function regenerate() {
    setSlots((prev) => fillEmpties(prev))
  }

  const emptyCount = slots.filter((s) => !s.id).length
  const teamA = slots.filter((s) => s.team === 'A')
  const teamB = slots.filter((s) => s.team === 'B')
  const previewType =
    emptyCount === 0 ? deriveGameType(slots.map((s) => s.id), playersById) : game.type

  // how many ready players are left to fill the open spots
  const spareCount = freePlayers.filter((p) => !usedIds.includes(p.id)).length
  const canComplete = emptyCount <= spareCount

  // Save fills any spots you left empty with random ready players.
  function save() {
    const finalSlots = fillEmpties(slots)
    if (finalSlots.some((s) => !s.id)) return
    onSave(
      {
        teamA: finalSlots.filter((s) => s.team === 'A').map((s) => s.id),
        teamB: finalSlots.filter((s) => s.team === 'B').map((s) => s.id),
      },
      checkedOut,
    )
  }

  function renderSlot(slot, side) {
    const p = slot.id ? playersById[slot.id] : null
    if (p) {
      return (
        <div key={slot.key} className={`edit-slot ${side}`}>
          <span className="edit-player">
            <span className={`gender-dot sm ${p.gender === 'M' ? 'male' : 'female'}`}>
              {p.gender === 'M' ? '♂' : '♀'}
            </span>
            {p.name}
          </span>
          <button className="link-btn danger" onClick={() => checkOut(slot.key)}>
            check out
          </button>
        </div>
      )
    }
    const opts = optionsFor(slot)
    return (
      <div key={slot.key} className={`edit-slot empty ${side}`}>
        <select
          className="select"
          value=""
          onChange={(e) => assign(slot.key, e.target.value)}
        >
          <option value="">— pick player —</option>
          {opts.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} ({o.gender})
            </option>
          ))}
        </select>
      </div>
    )
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Edit game · {title}</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="muted center">{GAME_TYPES[previewType]?.label}</p>

        <div className="edit-teams">
          <div className="edit-team left">
            <h3>Team A</h3>
            {teamA.map((s) => renderSlot(s, 'left'))}
          </div>
          <span className="vs">vs</span>
          <div className="edit-team right">
            <h3>Team B</h3>
            {teamB.map((s) => renderSlot(s, 'right'))}
          </div>
        </div>

        {emptyCount > 0 && (
          <p className="muted center edit-hint">
            {canComplete
              ? `${emptyCount} open spot${emptyCount > 1 ? 's' : ''} — pick players, or Save to fill them randomly.`
              : 'Not enough ready players to fill the open spots. Check more players in, or cancel this game.'}
          </p>
        )}

        <div className="edit-actions">
          <button className="link-btn danger" onClick={onCancelGame}>
            cancel this game
          </button>
          <div className="edit-actions-main">
            <button className="btn ghost" onClick={regenerate} disabled={emptyCount === 0 || spareCount === 0}>
              ↻ Regenerate open spots
            </button>
            <button className="btn primary" onClick={save} disabled={!canComplete}>
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
