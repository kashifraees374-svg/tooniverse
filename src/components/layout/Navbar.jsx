import { useState } from "react";
import { Gamepad2, Menu, X, UserRound, Bookmark } from "lucide-react";
import { Link, NavLink } from "react-router";
export default function Navbar({ user }) {
  const [open, setOpen] = useState(false);
  const links = [
    ["/", "Lounge"],
    ["/games", "Games"],
    ["/news", "News"],
    ["/faq", "FAQ"],
  ];
  return (
    <header className="topbar">
      <div className="shell nav-row">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-icon">
            <Gamepad2 size={25} />
          </span>
          <span>
            TOONI<span className="purple">VERSE</span>
            <small>YOUR GAMES. YOUR UNIVERSE.</small>
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className={open ? "nav-links open" : "nav-links"}
        >
          {links.map(([path, label]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              onClick={() => setOpen(false)}
            >
              {label}
            </NavLink>
          ))}
          <NavLink to="/library" onClick={() => setOpen(false)}>
            <Bookmark size={17} /> Library
          </NavLink>
        </nav>
        <div className="nav-actions">
          <Link
            className="button secondary account-link"
            to="/account"
            aria-label={
              user?.username ? "Account: " + user.username : "Player account"
            }
          >
            <UserRound size={18} />
            <span>{user?.username || "Sign in"}</span>
          </Link>
          <Link
            to="/play/skybound-islands"
            className="button primary desktop-play"
          >
            Play now
          </Link>
          <button
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
            className="icon-button mobile-menu"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
