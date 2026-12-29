import { GAME_TYPES, isGameStartable } from '../gameLogic.js'

function Team({ team, playersById }) {
  return (
    <span className="q-team">
      {team
        .map((id) => playersById[id]?.name ?? '?')
        .join(' / ')}
    </span>
  )
}

export default function QueuePanel({
  queue,
  playersById,
  paused,
  activeIds,
  onTogglePause,
  onRemove,
  onEdit,
}) {
  return (
    <section className="panel queue-panel">
      <div className="panel-head">
        <h2>
          Next Games {paused && <span className="paused-badge">paused</span>}
        </h2>
        <button
          className={`btn sm ${paused ? 'primary' : 'ghost'}`}
          onClick={onTogglePause}
          title={
            paused
              ? 'Resume automatic queueing'
              : 'Pause to change players or line-ups, then resume'
          }
        >
          {paused ? '▶ Resume queue' : '⏸ Pause queue'}
        </button>
      </div>

      {queue.length === 0 ? (
        <div className="queue-empty muted">
          {paused
            ? 'Queue paused. Resume to keep courts filled automatically.'
            : 'Games are generated automatically. Upcoming games appear here when there are spare players waiting.'}
        </div>
      ) : (
        <ol className="queue-list">
          {queue.map((game, i) => (
            <li key={game.id} className="queue-item">
              <span className="q-index">{i + 1}</span>
              <div className="q-body">
                <span className={`q-type ${game.type}`}>
                  {GAME_TYPES[game.type]?.label}
                  {game.requested &&
                    (isGameStartable(game, activeIds) ? (
                      <span className="q-requested ready">🎯 ready</span>
                    ) : (
                      <span className="q-requested">🎯 waiting</span>
                    ))}
                </span>
                <div className="q-matchup">
                  <Team team={game.teamA} playersById={playersById} />
                  <span className="q-vs">vs</span>
                  <Team team={game.teamB} playersById={playersById} />
                </div>
              </div>
              <div className="q-actions">
                <button className="link-btn" onClick={() => onEdit(game.id)}>
                  edit
                </button>
                <button className="link-btn danger" onClick={() => onRemove(game.id)}>
                  remove
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
