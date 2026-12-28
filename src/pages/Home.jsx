import Hero from "../components/home/Hero";
import GameSection from "../components/games/GameSection";
export default function Home({ library, onSave }) {
  return (
    <>
      <Hero />
      <div className="brand-banner">
        <strong>
          TOONI<span className="purple">VERSE</span>
        </strong>
        <p>YOUR CHILDHOOD. YOUR GAMES. YOUR UNIVERSE.</p>
      </div>
      <GameSection library={library} onSave={onSave} />
    </>
  );
}
