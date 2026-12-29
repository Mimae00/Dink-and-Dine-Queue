import { GAME_TYPES, GAME_MINUTES, courtStatus } from '../gameLogic.js'

const RED_AFTER_MS = GAME_MINUTES * 60 * 1000 // over the target game length
const clock = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

function GameTimer({ startedAt, now }) {
  if (!startedAt) return null
  const elapsed = Math.max(0, now - startedAt)
  const totalSec = Math.floor(elapsed / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  const text = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  const overtime = elapsed >= RED_AFTER_MS
  return <span className={`game-timer ${overtime ? 'overtime' : ''}`}>⏱ {text}</span>
}

function TeamNames({ team, playersById }) {
  return (
    <div className="team-names">
      {team.map((id) => {
        const p = playersById[id]
        return (
          <span key={id} className="team-player">
            <span className={`gender-dot sm ${p?.gender === 'M' ? 'male' : 'female'}`}>
              {p?.gender === 'M' ? '♂' : '♀'}
            </span>
            <span className="team-player-info">
              <span className="team-player-name">{p?.name ?? 'Unknown'}</span>
              <span className="team-player-rec">
                {p?.wins ?? 0}W-{p?.losses ?? 0}L
              </span>
            </span>
          </span>
        )
      })}
    </div>
  )
}

export default function CourtsPanel({
  courts,
  activeGames,
  playersById,
  now,
  queueLength,
  canStartNext,
  onStartNext,
  onFinish,
  onEdit,
  onDisable,
  onDeleteCourt,
}) {
  const startLabel =
    queueLength === 0 ? 'No games queued' : canStartNext ? 'Start next game ▶' : 'Waiting for players'

  const BADGE = { open: 'Open', upcoming: 'Upcoming', closed: 'Closed', disabled: 'Disabled' }
  const BADGE_CLS = { open: 'open', upcoming: 'upcoming', closed: 'ended', disabled: 'ended' }

  return (
    <section className="panel courts-panel">
      <div className="panel-head">
        <h2>Courts</h2>
        <span className="muted">
          {courts.filter((c) => courtStatus(c, now).state === 'open').length} open
        </span>
      </div>

      <div className="court-grid">
        {courts.map((court) => {
          const game = activeGames[court.id]
          const status = courtStatus(court, now)
          const windowLabel = court.endsAt
            ? court.startsAt
              ? `${clock(court.startsAt)} – ${clock(court.endsAt)}`
              : `until ${clock(court.endsAt)}`
            : null
          const disableBtn = status.state !== 'closed' && (
            <button
              className="icon-btn edit-btn"
              onClick={() => onDisable(court.id)}
              title="Disable this court for a time"
            >
              ⏸
            </button>
          )
          if (!game) {
            return (
              <div
                key={court.id}
                className={`court-card free ${status.state !== 'open' ? 'closed' : ''} ${
                  status.state === 'upcoming' ? 'upcoming' : ''
                }`}
              >
                <div className="court-title">
                  <span>{court.name}</span>
                  <span className="court-title-right">
                    {disableBtn}
                    <span className={`court-state ${BADGE_CLS[status.state]}`}>
                      {BADGE[status.state]}
                    </span>
                  </span>
                </div>
                {windowLabel && <div className="court-until">{windowLabel}</div>}
                <div className="court-empty">
                  {status.state === 'open' ? (
                    <>
                      <p className="muted">No game in play</p>
                      <button
                        className="btn primary"
                        disabled={!canStartNext}
                        onClick={() => onStartNext(court.id)}
                      >
                        {startLabel}
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="muted">
                        {status.state === 'closed'
                          ? 'Court time has ended'
                          : status.state === 'upcoming'
                            ? `Starts at ${clock(court.startsAt)}`
                            : `Disabled until ${clock(status.until)}`}
                      </p>
                      <button className="btn ghost sm" onClick={() => onDeleteCourt(court.id)}>
                        🗑 Remove court
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          }
          return (
            <div key={court.id} className="court-card playing">
              <div className="court-title">
                <span>{court.name}</span>
                <span className="court-title-right">
                  {disableBtn}
                  <button
                    className="icon-btn edit-btn"
                    onClick={() => onEdit(court.id)}
                    title="Edit players"
                  >
                    ✎
                  </button>
                  <span className="court-state live">
                    <span className="live-dot" /> {GAME_TYPES[game.type]?.label}
                  </span>
                </span>
              </div>
              {windowLabel && <div className="court-until">{windowLabel}</div>}
              <div className="court-timer-row">
                <GameTimer startedAt={game.startedAt} now={now} />
              </div>
              <div className="matchup">
                <div className="team-box left">
                  <TeamNames team={game.teamA} playersById={playersById} />
                </div>
                <span className="vs">vs</span>
                <div className="team-box right">
                  <TeamNames team={game.teamB} playersById={playersById} />
                </div>
              </div>
              <button className="btn finish" onClick={() => onFinish(court.id)}>
                Finish &amp; enter score
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
