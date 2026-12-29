import { useEffect, useState } from 'react'
import ImportHelp from './ImportHelp.jsx'
import { parsePlayerList, mergeParsedPlayers } from '../gameLogic.js'

function useIsMobile() {
  const query = '(max-width: 860px)'
  const [mobile, setMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const handler = (e) => setMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return mobile
}

export default function PlayersSidebar({
  players,
  statusById,
  onToggleCheckIn,
  onAddPlayer,
  onAddPlayers,
  onFixedPartner,
  onFixGame,
  onAddCourt,
  partnerNameById = {},
}) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [gender, setGender] = useState('M')
  const [notice, setNotice] = useState('')
  const [showImportHelp, setShowImportHelp] = useState(false)

  // On phones the player list collapses into a tappable dropdown so it doesn't
  // push the courts and queue off-screen.
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(!isMobile)
  useEffect(() => setOpen(!isMobile), [isMobile])
  const bodyVisible = !isMobile || open

  const checkedInCount = players.filter((p) => p.checkedIn).length

  // Stable alphabetical order. Checking a player in must NOT reorder the list,
  // otherwise the row jumps and the scroll position resets mid check-in.
  const sorted = [...players].sort((a, b) => a.name.localeCompare(b.name))

  function submitAdd() {
    const trimmed = name.trim()
    if (!trimmed) return
    if (players.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
      setNotice(`"${trimmed}" is already in the list.`)
      return
    }
    onAddPlayer(trimmed, gender)
    setName('')
    setAdding(false)
    setNotice('')
  }

  function importFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parsePlayerList(reader.result)
      const { toAdd, added, duplicates, over } = mergeParsedPlayers(
        players.map((p) => p.name),
        parsed,
        Infinity,
      )
      if (toAdd.length) onAddPlayers(toAdd)
      if (parsed.length === 0) {
        setNotice('No players found in that file.')
        return
      }
      const parts = [`Added ${added}`]
      if (duplicates) parts.push(`skipped ${duplicates} duplicate${duplicates > 1 ? 's' : ''}`)
      if (over) parts.push(`${over} over capacity`)
      setNotice(parts.join(', ') + '.')
    }
    reader.readAsText(file)
  }

  return (
    <aside className={`sidebar ${isMobile ? 'collapsible' : ''}`}>
      <div
        className="sidebar-head"
        onClick={isMobile ? () => setOpen((o) => !o) : undefined}
        role={isMobile ? 'button' : undefined}
      >
        <h2>Players</h2>
        <span className="sidebar-head-right">
          <span className="pill">{checkedInCount} checked in</span>
          {isMobile && <span className={`sidebar-chevron ${open ? 'open' : ''}`}>▾</span>}
        </span>
      </div>

      {bodyVisible && (
        <>
      <ul className="player-list">
        {sorted.map((p) => {
          const status = statusById[p.id] // 'playing' | 'queued' | undefined
          return (
            <li
              key={p.id}
              className={`player-card ${p.checkedIn ? 'in' : 'out'} ${status ? 'busy' : ''}`}
            >
              <div className="player-main">
                <span className={`gender-dot ${p.gender === 'M' ? 'male' : 'female'}`}>
                  {p.gender === 'M' ? '♂' : '♀'}
                </span>
                <div className="player-info">
                  <span className="player-name">
                    {p.name}
                    {partnerNameById[p.id] && (
                      <span className="fp-badge" title={`Fixed partner: ${partnerNameById[p.id]}`}>
                        🔗
                      </span>
                    )}
                  </span>
                  <span className="player-record">
                    <span className="w">{p.wins}W</span> ·{' '}
                    <span className="l">{p.losses}L</span>
                  </span>
                </div>
              </div>
              <div className="player-action">
                {status === 'playing' ? (
                  <span className="status-badge playing">Playing</span>
                ) : status === 'queued' ? (
                  <span className="status-badge queued">Queued</span>
                ) : (
                  <button
                    className={`check-btn ${p.checkedIn ? 'checked' : ''}`}
                    onClick={() => onToggleCheckIn(p.id)}
                    title={p.checkedIn ? 'Check out' : 'Check in'}
                  >
                    {p.checkedIn ? '✓ Ready' : 'Check in'}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {adding ? (
        <div className="add-player-inline">
          <input
            className="text-input"
            placeholder="Name"
            value={name}
            maxLength={30}
            autoFocus
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitAdd()}
          />
          <div className="gender-toggle small">
            <button
              className={`gender-btn ${gender === 'M' ? 'active male' : ''}`}
              onClick={() => setGender('M')}
              type="button"
            >
              ♂
            </button>
            <button
              className={`gender-btn ${gender === 'F' ? 'active female' : ''}`}
              onClick={() => setGender('F')}
              type="button"
            >
              ♀
            </button>
          </div>
          <div className="row-actions">
            <button className="btn primary sm" onClick={submitAdd} disabled={!name.trim()}>
              Add
            </button>
            <button className="btn ghost sm" onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="sidebar-add">
          <button className="btn fixed-partner wide" onClick={onFixedPartner}>
            🔗 Fixed Partner
          </button>
          <button className="btn fix-game wide" onClick={onFixGame}>
            🎯 Fix Game
          </button>
          <button className="btn ghost wide" onClick={onAddCourt}>
            ➕ Add Court
          </button>
          <button className="btn ghost wide" onClick={() => setAdding(true)}>
            + Add player
          </button>
          <div className="import-line">
            <label className="btn ghost">
              📄 Import players from text file
              <input type="file" accept=".txt,.csv,text/plain" hidden onChange={importFile} />
            </label>
            <button
              type="button"
              className="info-btn"
              onClick={() => setShowImportHelp((v) => !v)}
              title="How to format the file"
            >
              ⓘ
            </button>
          </div>
          {showImportHelp && <ImportHelp onClose={() => setShowImportHelp(false)} />}
        </div>
      )}

      {notice && <p className="notice">{notice}</p>}
        </>
      )}
    </aside>
  )
}
