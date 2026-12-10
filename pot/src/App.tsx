import { useEffect, useState } from 'react';

import { ArrowRight, Check, Coins, Pencil, Plus, RotateCcw, X } from 'lucide-react';

import './App.css';

type PlayerData = { name: string; contributed: number; withdrawn: number };
type GameState = {
  players: PlayerData[];
  dealerIndex: number;
  currentTurn: number;
  pot: number;
  round: number;
  started: boolean;
};

const defaultState: GameState = {
  players: [],
  dealerIndex: 0,
  currentTurn: 0,
  pot: 0,
  round: 1,
  started: false,
};

export default function App() {
  const [state, setState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem('potGameState');
      return saved ? JSON.parse(saved) : defaultState;
    } catch (err) {
      console.error('Failed to load game state:', err);
      return defaultState;
    }
  });
  const [newPlayer, setNewPlayer] = useState('');
  const [bet, setBet] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editFields, setEditFields] = useState({ contributed: '', withdrawn: '', pot: '' });

  useEffect(() => {
    try {
      localStorage.setItem('potGameState', JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save game state:', err);
    }
  }, [state]);

  const updateState = (updates: Partial<GameState>) =>
    setState((prev) => ({ ...prev, ...updates }));

  const updatePlayers = (fn: (players: PlayerData[]) => PlayerData[]) =>
    setState((prev) => ({ ...prev, players: fn(prev.players) }));

  const addPlayer = () => {
    if (!newPlayer.trim()) return;
    updatePlayers((p) => [...p, { name: newPlayer.trim(), contributed: 0, withdrawn: 0 }]);
    setNewPlayer('');
  };

  const removePlayer = (index: number) => updatePlayers((p) => p.filter((_, i) => i !== index));

  const openEdit = (i: number) => {
    const p = state.players[i];
    setEditingIndex(i);
    setEditFields({
      contributed: String(p.contributed),
      withdrawn: String(p.withdrawn),
      pot: String(state.pot),
    });
  };

  const saveEdit = () => {
    if (editingIndex === null) return;
    const contributed = Math.max(0, Number(editFields.contributed) || 0);
    const withdrawn = Math.max(0, Number(editFields.withdrawn) || 0);
    const pot = Math.max(0, Number(editFields.pot) || 0);
    setState((prev) => ({
      ...prev,
      pot,
      players: prev.players.map((p, i) =>
        i === editingIndex ? { ...p, contributed, withdrawn } : p,
      ),
    }));
    setEditingIndex(null);
  };

  const startGame = () => {
    if (state.players.length < 2) {
      alert('You need at least 2 players to start.');
      return;
    }
    updateState({
      started: true,
      dealerIndex: 0,
      currentTurn: 1 % state.players.length,
      pot: state.players.length,
      players: state.players.map((p) => ({ ...p, contributed: 1 })),
    });
  };

  // All round endings (win, lose, new round) go through here.
  // Both dealer and current turn advance by 1 each round.
  const advanceRound = (potDelta: number, updatedPlayers: PlayerData[]) => {
    const nextDealer = (state.dealerIndex + 1) % state.players.length;
    const nextTurn = (nextDealer + 1) % state.players.length;
    updateState({
      pot: state.pot + potDelta,
      round: state.round + 1,
      dealerIndex: nextDealer,
      currentTurn: nextTurn,
      players: updatedPlayers,
    });
    setBet('');
  };

  const startNewRound = () => {
    advanceRound(
      state.players.length,
      state.players.map((p) => ({ ...p, contributed: p.contributed + 1 })),
    );
  };

  const playerWins = () => {
    const betAmount = Number(bet);
    if (!betAmount || betAmount <= 0) {
      alert('Enter a bet amount to win');
      return;
    }
    const winnings = betAmount * 2;
    advanceRound(
      -betAmount + state.players.length,
      state.players.map((p, i) => ({
        ...p,
        contributed: p.contributed + (i === state.currentTurn ? betAmount : 1),
        withdrawn: i === state.currentTurn ? p.withdrawn + winnings : p.withdrawn,
      })),
    );
  };

  const playerLoses = () => {
    const betAmount = Number(bet);
    if (!betAmount || betAmount <= 0 || betAmount > state.pot) return;
    advanceRound(
      betAmount + state.players.length,
      state.players.map((p, i) => ({
        ...p,
        contributed: p.contributed + (i === state.currentTurn ? betAmount + 1 : 1),
      })),
    );
  };

  const resetGame = () => {
    if (confirm('Reset the game? All progress will be lost.')) {
      setState(defaultState);
      localStorage.removeItem('potGameState');
    }
  };

  const currentPlayer = state.players[state.currentTurn]?.name ?? '—';
  const dealer = state.players[state.dealerIndex]?.name ?? '—';
  const getBalance = (p: PlayerData) => p.withdrawn - p.contributed;

  return (
    <div className="game-shell">
      <header className="game-header">
        <div className="game-brand">
          <span className="brand-icon">
            <Coins size={19} aria-hidden="true" />
          </span>
          <span>Pot Game</span>
        </div>
        {state.started && (
          <button type="button" className="quiet-button" onClick={resetGame}>
            <RotateCcw size={15} aria-hidden="true" /> Reset
          </button>
        )}
      </header>

      {!state.started ? (
        <main className="game-main">
          <div className="setup-intro">
            <div className="setup-art" aria-hidden="true">
              <Coins size={40} strokeWidth={1.25} />
            </div>
            <h1>Start a game</h1>
            <p>Everyone puts in £1 to open the pot.</p>
          </div>

          <section className="setup-card" aria-labelledby="players-heading">
            <div className="section-heading">
              <h2 id="players-heading">Players</h2>
              <span className="count">{state.players.length}</span>
            </div>
            <form
              className="add-player"
              onSubmit={(event) => {
                event.preventDefault();
                addPlayer();
              }}
            >
              <label className="sr-only" htmlFor="player-name">
                Player name
              </label>
              <input
                id="player-name"
                placeholder="Player name"
                value={newPlayer}
                onChange={(event) => setNewPlayer(event.target.value)}
              />
              <button type="submit" className="button button-secondary">
                <Plus size={17} aria-hidden="true" /> Add
              </button>
            </form>

            {state.players.length > 0 && (
              <ul className="setup-roster">
                {state.players.map((player, index) => (
                  <li key={index}>
                    <span>{player.name}</span>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Remove ${player.name}`}
                      onClick={() => removePlayer(index)}
                    >
                      <X size={17} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              className="button button-primary start-button"
              onClick={startGame}
              disabled={state.players.length < 2}
            >
              Start game <ArrowRight size={19} aria-hidden="true" />
            </button>
            {state.players.length < 2 && (
              <p className="setup-help">At least two players are needed.</p>
            )}
          </section>
        </main>
      ) : (
        <>
          <main className="game-main">
            <section className="pot-card" aria-labelledby="pot-heading">
              <div className="pot-top">
                <h1 id="pot-heading">Current pot</h1>
                <span className="round">Round {state.round}</span>
              </div>
              <p className="pot-value">£{state.pot}</p>
              <dl className="turn-grid">
                <div>
                  <dt>
                    <span className="indicator indicator-turn" /> Current turn
                  </dt>
                  <dd>{currentPlayer}</dd>
                </div>
                <div>
                  <dt>
                    <span className="indicator indicator-dealer" /> Dealer
                  </dt>
                  <dd>{dealer}</dd>
                </div>
              </dl>
            </section>

            <section className="roster" aria-labelledby="players-heading">
              <div className="section-heading">
                <h2 id="players-heading">Players</h2>
                <span className="count">{state.players.length}</span>
              </div>
              <ul className="player-list">
                {state.players.map((player, index) => {
                  const balance = getBalance(player);
                  const isCurrentPlayer = index === state.currentTurn;
                  const isDealer = index === state.dealerIndex;
                  const isEditing = editingIndex === index;

                  return (
                    <li
                      key={index}
                      className={isCurrentPlayer ? 'player-row player-current' : 'player-row'}
                    >
                      <div className="player-summary">
                        <div className="player-details">
                          <div className="player-name">
                            <strong>{player.name}</strong>
                            {isCurrentPlayer && (
                              <span className="role-tag role-turn">Current turn</span>
                            )}
                            {isDealer && <span className="role-tag role-dealer">Dealer</span>}
                          </div>
                          <div className="player-totals">
                            {player.contributed > 0 && (
                              <span>
                                In <b>£{player.contributed}</b>
                              </span>
                            )}
                            {player.withdrawn > 0 && (
                              <span>
                                Out <b>£{player.withdrawn}</b>
                              </span>
                            )}
                          </div>
                        </div>
                        {!isEditing && (
                          <>
                            <span className="balance" data-result={Math.sign(balance)}>
                              {balance < 0 ? '−' : balance > 0 ? '+' : ''}£{Math.abs(balance)}
                            </span>
                            <button
                              type="button"
                              className="icon-button"
                              onClick={() => openEdit(index)}
                              aria-label={`Edit ${player.name}`}
                            >
                              <Pencil size={16} aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>

                      {isEditing && (
                        <div className="edit-panel">
                          <div className="edit-fields">
                            {(
                              [
                                ['contributed', 'In (£)'],
                                ['withdrawn', 'Out (£)'],
                                ['pot', 'Pot (£)'],
                              ] as const
                            ).map(([field, label]) => (
                              <label key={field}>
                                {label}
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  value={editFields[field]}
                                  onChange={(event) =>
                                    setEditFields((fields) => ({
                                      ...fields,
                                      [field]: event.target.value,
                                    }))
                                  }
                                />
                              </label>
                            ))}
                          </div>
                          <div className="edit-actions">
                            <button
                              type="button"
                              className="button button-secondary"
                              onClick={() => setEditingIndex(null)}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="button button-primary"
                              onClick={saveEdit}
                            >
                              <Check size={17} aria-hidden="true" /> Save
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </main>

          <footer className="action-dock" aria-label="Round controls">
            <div className="dock-heading">
              <label htmlFor="bet-amount">Bet amount</label>
              <button type="button" className="quiet-button" onClick={startNewRound}>
                <Plus size={17} aria-hidden="true" /> New round
              </button>
            </div>
            <div className="bet-field">
              <span aria-hidden="true">£</span>
              <input
                id="bet-amount"
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={bet}
                max={state.pot}
                onChange={(event) => {
                  if (!event.target.value || Number(event.target.value) <= state.pot)
                    setBet(event.target.value);
                }}
              />
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setBet(String(state.pot))}
                aria-label={`Max bet £${state.pot}`}
              >
                Max
              </button>
            </div>
            <div className="outcomes">
              <button
                type="button"
                className="button button-lose"
                onClick={playerLoses}
                disabled={!bet || Number(bet) <= 0 || Number(bet) > state.pot}
              >
                <X size={20} aria-hidden="true" /> Lose
              </button>
              <button
                type="button"
                className="button button-primary"
                onClick={playerWins}
                disabled={!bet || Number(bet) <= 0}
              >
                <Check size={20} aria-hidden="true" /> Win
              </button>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
