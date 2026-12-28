import { Gamepad2 } from "lucide-react";
import { Link } from "react-router";
export default function Footer() {
  return (
    <footer className="footer">
      <div className="shell footer-row">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Gamepad2 size={22} />
          </span>
          <span>
            TOONI<span className="purple">VERSE</span>
          </span>
        </Link>
        <p>Original adventures for every kind of player.</p>
        <nav>
          <Link to="/games">Games</Link>
          <Link to="/news">News</Link>
          <Link to="/faq">Help & FAQ</Link>
        </nav>
      </div>
      <div className="shell footer-bottom">
        © 2026 TOONIVERSE. All rights reserved.
      </div>
    </footer>
  );
}
