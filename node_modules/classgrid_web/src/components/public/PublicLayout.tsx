import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import BrandLogo from "../landing/BrandLogo";
import "./public-site.css";

const links = [
  ["/", "Home"],
  ["/features", "Features"],
  ["/demo", "Demo"],
  ["/about", "About"],
  ["/contact", "Contact"],
] as const;

export function PublicLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="public-site">
      <a className="public-skip" href="#public-main">
        Skip to content
      </a>
      <header className="public-header">
        <div className="public-header-inner">
          <Link
            to="/"
            className="public-brand"
            aria-label="ClassGrid home"
            onClick={() => setOpen(false)}
          >
            <BrandLogo className="public-logo" />
          </Link>
          <nav
            id="public-navigation"
            className={`public-nav${open ? " is-open" : ""}`}
            aria-label="Main navigation"
          >
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={() => setOpen(false)}
              >
                {label}
              </NavLink>
            ))}
            <Link
              className="public-mobile-login"
              to="/auth/login"
              onClick={() => setOpen(false)}
            >
              Sign in <ArrowRight size={16} />
            </Link>
          </nav>
          <Link className="public-signin" to="/auth/login">
            Sign in <ArrowRight size={15} />
          </Link>
          <button
            className="public-menu"
            type="button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="public-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>
      <div id="public-main">
        <Outlet />
      </div>
      <footer className="public-footer">
        <div className="public-footer-inner">
          <div>
            <Link to="/" aria-label="ClassGrid home">
              <BrandLogo className="public-logo" />
            </Link>
            <p>Bring the school day into focus.</p>
          </div>
          <nav aria-label="Footer navigation">
            {links.slice(1).map(([to, label]) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/auth/login">Sign in</Link>
          </nav>
          <small>© {new Date().getFullYear()} ClassGrid</small>
        </div>
      </footer>
    </div>
  );
}
