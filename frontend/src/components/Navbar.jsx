/* The bar that stays at the top: the pages, the units, the theme and, on a phone, the menu. */
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { LuMenu, LuX } from "react-icons/lu";
import { DEMO } from "../api";
import { useAuth } from "../Context/AuthContext";
import { useUnits } from "../Context/UnitsContext";
import ThemeButton from "./ThemeButton";

const Units = () => {
  const { units, choose } = useUnits();
  return (
    <fieldset className="units">
      <legend className="quiet">Units</legend>
      {[
        ["metric", "°C", "Celsius, metres per second and millimetres"],
        ["us", "°F", "Fahrenheit, miles per hour and inches"],
      ].map(([value, short, long]) => (
        <label key={value} title={long}>
          <input type="radio" name="units" value={value} checked={units === value} onChange={() => choose(value)} />
          <span aria-hidden="true">{short}</span>
          <span className="quiet">{long}</span>
        </label>
      ))}
    </fieldset>
  );
};

export default function Navbar() {
  const { token, signOut } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const button = useRef(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const rest = document.querySelectorAll("main, footer");
    rest.forEach((part) => (part.inert = open));
    document.documentElement.classList.toggle("is-held", open);
    if (!open) return undefined;
    const close = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current.focus();
    };
    const wide = matchMedia("(min-width: 921px)");
    const widen = () => setOpen(false);
    addEventListener("keydown", close);
    wide.addEventListener("change", widen);
    return () => {
      removeEventListener("keydown", close);
      wide.removeEventListener("change", widen);
    };
  }, [open]);

  const weather = pathname === "/" || pathname.startsWith("/city/");

  return (
    <header className="bar">
      <div className="bar__in wrap">
        <Link to="/" className="logo">
          <img src="/weather.svg" alt="" width="32" height="32" />
          WeatherApp
        </Link>
        {DEMO && (
          <Link to="/about#demo" className="chip">
            Demo
          </Link>
        )}
        <nav id="menu" className={open ? "links is-open" : "links"} aria-label="Pages">
          <Link to="/" aria-current={weather ? "page" : undefined}>
            Weather
          </Link>
          <NavLink to="/my-cities">Saved cities</NavLink>
          <NavLink to="/about">About the data</NavLink>
          {!DEMO && !token && <NavLink to="/login">Sign in</NavLink>}
          {!DEMO && token && <NavLink to="/settings">Account</NavLink>}
          {token && (
            <button type="button" onClick={signOut}>
              Sign out
            </button>
          )}
        </nav>
        <Units />
        <ThemeButton />
        <button
          ref={button}
          type="button"
          className="tool bar__menu"
          aria-expanded={open}
          aria-controls="menu"
          aria-label="Menu"
          onClick={() => setOpen(!open)}>
          {open ? <LuX aria-hidden="true" /> : <LuMenu aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
