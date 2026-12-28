import { ArrowRight, Gamepad2, Sparkles } from "lucide-react";
import { Link } from "react-router";
import { games } from "../games/data/games";
export default function Hero() {
  const featured = games[0];
  return (
    <section className="hero">
      <div
        className="hero-art"
        style={{ backgroundImage: "url(" + featured.image + ")" }}
      />
      <div className="hero-shade" />
      <div className="shell hero-inner">
        <div className="hero-copy">
          <span className="eyebrow">
            <Sparkles size={15} /> THE NEXT ADVENTURE STARTS HERE
          </span>
          <h1>
            Discover your next <span>adventure.</span>
          </h1>
          <p>
            Explore colorful worlds, challenge yourself and rediscover the joy
            of play. A new universe of original games awaits.
          </p>
          <div className="hero-actions">
            <Link className="button primary large" to="/play/skybound-islands">
              <Gamepad2 size={21} /> Play Skybound Islands{" "}
              <ArrowRight size={19} />
            </Link>
            <Link className="button glass" to="/games">
              Explore games
            </Link>
          </div>
          <div className="hero-note">
            <i /> Free to play · No downloads · Play in your browser
          </div>
        </div>
        <div className="hero-previews" aria-label="Featured games">
          {games.slice(0, 3).map((game, index) => (
            <Link
              key={game.id}
              className={"hero-preview preview-" + index}
              to={"/games/" + game.id}
            >
              <img src={game.image} alt="" />
              <div>
                <small>
                  {game.status === "available" ? "PLAY NOW" : "COMING SOON"}
                </small>
                <strong>{game.title}</strong>
              </div>
              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
