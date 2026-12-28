import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Link, useLocation } from "react-router";
import "./App.css";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import GameSection from "./components/games/GameSection";
import Home from "./pages/Home";
import GameDetail from "./pages/GameDetail";
import News from "./pages/News";
import FAQ from "./pages/FAQ";
import Library from "./pages/Library";
import Account from "./pages/Account";
import usePlayer from "./state/usePlayer";
const Play = lazy(() => import("./pages/Play"));
function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
export default function App() {
  const player = usePlayer(),
    library = player.data.favorites,
    progress = player.data.progress;
  const shared = { library, onSave: player.toggleFavorite };
  return (
    <>
      <ScrollTop />
      <Navbar user={player.user} />
      {player.notice && (
        <div
          role="alert"
          className="shell notice error mt-3 flex justify-between gap-4"
        >
          {player.notice}
          <button className="text-button" onClick={player.dismiss}>
            Dismiss
          </button>
        </div>
      )}
      <Suspense
        fallback={
          <main className="page shell">
            <p>Loading your adventure…</p>
          </main>
        }
      >
        <Routes>
          <Route path="/" element={<Home {...shared} />} />
          <Route path="/games" element={<GameSection {...shared} />} />
          <Route
            path="/games/:id"
            element={<GameDetail {...shared} progress={progress} />}
          />
          <Route
            path="/play/:id"
            element={
              <Play progress={progress} onProgress={player.saveProgress} />
            }
          />
          <Route
            path="/library"
            element={
              <Library {...shared} progress={progress} user={player.user} />
            }
          />
          <Route path="/account" element={<Account player={player} />} />
          <Route path="/news" element={<News />} />
          <Route path="/faq" element={<FAQ />} />
          <Route
            path="*"
            element={
              <main className="page shell">
                <h1>Lost in the universe?</h1>
                <p>That page was not found.</p>
                <Link className="button primary" to="/">
                  Return home
                </Link>
              </main>
            }
          />
        </Routes>
      </Suspense>
      <Footer />
    </>
  );
}
