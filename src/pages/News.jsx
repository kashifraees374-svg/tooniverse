import { Sparkles, Gamepad2 } from "lucide-react";
import { Link } from "react-router";
import { games } from "../components/games/data/games";

export default function News() {
  const available = games.filter((game) => game.status === "available");
  return (
    <main className="page shell">
      <p className="eyebrow">
        <Sparkles size={16} /> STUDIO UPDATES
      </p>
      <h1>News & updates</h1>
      <p className="page-intro">
        Discover the latest TOONIVERSE releases, and find your next adventure.
      </p>
      <section className="panel mb-6">
        <p className="eyebrow">
          <Gamepad2 size={16} /> GAME LIBRARY
        </p>
        <h2>
          {available.length} original{" "}
          {available.length === 1 ? "game" : "games"} ready to play
        </h2>
        <p>
          Discover a different world in each game. Play directly in your
          browser, on your computer or phone.
        </p>
        <Link to="/games" className="button primary mt-4">
          Explore all games
        </Link>
      </section>
      <div className="news-grid">
        {available.map((game) => (
          <article className="panel" key={game.id}>
            <img
              className="rounded-xl mb-5 w-full aspect-[1.65] object-cover"
              src={game.image}
              alt={game.title + " artwork"}
            />
            <small>RELEASE · {game.genre.toUpperCase()}</small>
            <h2>{game.title}</h2>
            <p>{game.description}</p>
            <div className="flex flex-wrap gap-3 mt-5">
              <Link to={"/play/" + game.id} className="button primary">
                Play now
              </Link>
              <Link to={"/games/" + game.id} className="button secondary">
                Game details
              </Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
