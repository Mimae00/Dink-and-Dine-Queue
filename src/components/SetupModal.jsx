import { useState } from 'react'
import BrandLogo from './BrandLogo.jsx'
import ImportHelp from './ImportHelp.jsx'
import { parsePlayerList, mergeParsedPlayers } from '../gameLogic.js'

// "HH:MM" -> minutes since midnight, or null if invalid
function parseHM(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s || '')
  if (!m) return null
  const h = +m[1]
  const min = +m[2]
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

// sensible defaults: this hour, to two hours later
function defaultTimes() {
  const start = new Date()
  start.setMinutes(0, 0, 0)
  const end = new Date(start)
  end.setHours(end.getHours() + 2)
  const f = (d) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return { start: f(start), end: f(end) }
}

export default function SetupModal({ onComplete, theme, onToggleTheme }) {
  const [step, setStep] = useState(1)
  const [courtCount, setCourtCount] = useState(2)
  const [startInput, setStartInput] = useState(() => defaultTimes().start)
  const [endInput, setEndInput] = useState(() => defaultTimes().end)
  const [players, setPlayers] = useState([])
  const [name, setName] = useState('')
  const [gender, setGender] = useState('M')
  const [notice, setNotice] = useState('')
  const [showImportHelp, setShowImportHelp] = useState(false)

  const startMin = parseHM(startInput)
  const endMin = parseHM(endInput)
  let durationMin = null
  if (startMin != null && endMin != null) {
    durationMin = endMin - startMin
    if (durationMin <= 0) durationMin += 24 * 60 // end past midnight
  }
  const timeValid = durationMin != null && durationMin >= 15
  const durationLabel =
    durationMin == null
      ? ''
      : durationMin >= 60
        ? `${Math.floor(durationMin / 60)}h ${durationMin % 60 ? `${durationMin % 60}m` : ''}`.trim()
        : `${durationMin}m`

  function changeCourts(delta) {
    setCourtCount((c) => Math.max(1, Math.min(20, c + delta)))
  }

  function isDuplicate(n) {
    return players.some((p) => p.name.toLowerCase() === n.trim().toLowerCase())
  }

  function addPlayer() {
    const trimmed = name.trim()
    if (!trimmed) return
    if (isDuplicate(trimmed)) {
      setNotice(`"${trimmed}" is already in the list.`)
      return
    }
    setPlayers((p) => [...p, { name: trimmed, gender }])
    setName('')
    setNotice('')
  }

  function importFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // let the same file be chosen again later
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parsePlayerList(reader.result)
      const { toAdd, added, duplicates, over } = mergeParsedPlayers(
        players.map((p) => p.name),
        parsed,
        Infinity,
      )
      if (toAdd.length) setPlayers((p) => [...p, ...toAdd])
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

  function removePlayer(index) {
    setPlayers((p) => p.filter((_, i) => i !== index))
  }

  function finish() {
    if (players.length < 4) {
      if (!confirm('You have fewer than 4 players, so no game can start yet. Continue anyway? You can add more players later.')) {
        return
      }
    }
    const start = new Date()
    start.setHours(Math.floor(startMin / 60), startMin % 60, 0, 0)
    const end = new Date()
    end.setHours(Math.floor(endMin / 60), endMin % 60, 0, 0)
    if (end.getTime() <= start.getTime()) end.setDate(end.getDate() + 1)
    onComplete({
      courtCount,
      sessionStart: start.getTime(),
      sessionEnd: end.getTime(),
      players,
    })
  }

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <button
          className="btn ghost theme-toggle setup-toggle"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
        <div className="brand center">
          <BrandLogo big />
          <h1>OOO Dropouts</h1>
          <p className="muted">Pickleball Queue System</p>
        </div>

        {step === 1 && (
          <div className="setup-step">
            <h2>How many courts?</h2>
            <p className="muted">More courts, more players.</p>
            <div className="court-picker">
              <button className="btn round" onClick={() => changeCourts(-1)}>
                −
              </button>
              <div className="court-count">{courtCount}</div>
              <button className="btn round" onClick={() => changeCourts(1)}>
                +
              </button>
            </div>

            <div className="per-court">
              <label>Game time (real clock)</label>
              <div className="time-range">
                <input
                  className="text-input time-input"
                  type="time"
                  value={startInput}
                  onChange={(e) => setStartInput(e.target.value)}
                />
                <span className="muted">to</span>
                <input
                  className="text-input time-input"
                  type="time"
                  value={endInput}
                  onChange={(e) => setEndInput(e.target.value)}
                />
              </div>
              {timeValid ? (
                <p className="muted">{durationLabel} session · counts down in real time</p>
              ) : (
                <p className="warn">Set a start and end time at least 15 minutes apart.</p>
              )}
            </div>

            <button
              className="btn primary wide"
              onClick={() => setStep(2)}
              disabled={!timeValid}
            >
              Next: Add Players
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="setup-step">
            <h2>Add players</h2>
            <p className="muted">{players.length} players added</p>

            <div className="add-player-row">
              <input
                className="text-input"
                placeholder="Player name"
                value={name}
                maxLength={30}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
              />
              <div className="gender-toggle">
                <button
                  className={`gender-btn ${gender === 'M' ? 'active male' : ''}`}
                  onClick={() => setGender('M')}
                  type="button"
                >
                  ♂ Male
                </button>
                <button
                  className={`gender-btn ${gender === 'F' ? 'active female' : ''}`}
                  onClick={() => setGender('F')}
                  type="button"
                >
                  ♀ Female
                </button>
              </div>
              <button className="btn primary" onClick={addPlayer} disabled={!name.trim()}>
                Add
              </button>
            </div>

            <div className="import-row">
              <label className="btn ghost sm">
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

            {notice && <p className="notice">{notice}</p>}

            <ul className="setup-player-list">
              {players.map((p, i) => (
                <li key={i} className="setup-player">
                  <span className={`gender-dot ${p.gender === 'M' ? 'male' : 'female'}`}>
                    {p.gender === 'M' ? '♂' : '♀'}
                  </span>
                  <span className="pname">{p.name}</span>
                  <button className="link-btn" onClick={() => removePlayer(i)}>
                    remove
                  </button>
                </li>
              ))}
              {players.length === 0 && <li className="muted empty">No players yet.</li>}
            </ul>

            <div className="setup-actions">
              <button className="btn ghost" onClick={() => setStep(1)}>
                Back
              </button>
              <button className="btn primary" onClick={finish}>
                Start Queue
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
