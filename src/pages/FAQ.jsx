import { CircleHelp } from "lucide-react";
import { games } from "../components/games/data/games";
import { staticMode } from "../config";
const available = games.filter((game) => game.status === "available");
const questions = [
  [
    "What is TOONIVERSE?",
    "A browser gaming platform with original cartoon-inspired adventures, puzzles, races, and more.",
  ],
  [
    "Do I need to download anything?",
    "No. Our games launch directly in your browser. You can use a keyboard or the on-screen controls.",
  ],
  [
    "Are all games available?",
    available.length === games.length
      ? "Yes. All " +
        available.length +
        " games in our current catalogue are playable. Future releases will be clearly marked Coming soon until ready."
      : available.length +
        " games are playable now. Future releases are clearly marked Coming soon.",
  ],
  [
    "Do I need an account?",
    staticMode
      ? "No. The GitHub Pages version uses guest saves in your browser. The full TOONIVERSE server is required for account-based saves."
      : "No. Guests can play and save progress in their browser. A player account allows you to save your library and progress to the server.",
  ],
  [
    "What happens if I clear my browser data?",
    "Guest progress is stored in the browser, so clearing its site data removes guest saves. Signed-in player progress is stored in the account database when the full server is available.",
  ],
  [
    "Can I play on mobile?",
    "Yes. Our games have responsive layouts and touch or on-screen controls. Landscape orientation offers the most room for action and racing games.",
  ],
  [
    "Is TOONIVERSE free?",
    "All available games are free to play. No purchases or subscriptions are implemented.",
  ],
];
export default function FAQ() {
  return (
    <main className="page shell">
      <p className="eyebrow">
        <CircleHelp size={16} /> HELP CENTER
      </p>
      <h1>Frequently asked questions</h1>
      <p>Everything you need to know before your next adventure.</p>
      <section className="panel">
        {questions.map(([question, answer]) => (
          <details className="faq-item" key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
