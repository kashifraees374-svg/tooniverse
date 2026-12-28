import GameCard from "./GameCard";
export default function GameGrid({ filteredGames, library, onSave }) {
  return filteredGames.length ? (
    <div className="game-grid">
      {filteredGames.map((game) => (
        <GameCard
          key={game.id}
          game={game}
          saved={library.includes(game.id)}
          onSave={onSave}
        />
      ))}
    </div>
  ) : (
    <div className="empty">
      <h3>No games found</h3>
      <p>Try changing your filters or searching for a different game.</p>
    </div>
  );
}
