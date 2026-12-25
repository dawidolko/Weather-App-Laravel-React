/*
 * The search field: places are suggested while the visitor types, the arrows and Enter choose one. When the
 * suggestions do not come, Enter still looks up the typed name.
 */
import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuLocateFixed, LuSearch } from "react-icons/lu";
import { api } from "../api";
import { findHere } from "../lib/here";

const PAUSE = 300;
const known = new Map();

const suggest = async (name) => {
  const key = name.toLowerCase();
  if (!known.has(key)) known.set(key, await api(`/places?q=${encodeURIComponent(key)}`));
  return known.get(key);
};

export default function CitySearch() {
  const navigate = useNavigate();
  const list = useId();
  const box = useRef(null);
  const [text, setText] = useState("");
  const [places, setPlaces] = useState([]);
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [finding, setFinding] = useState(false);
  const name = text.trim();

  useEffect(() => {
    setActive(-1);
    setPlaces([]);
    setMessage("");
    if (name.length < 2) return undefined;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const found = await suggest(name);
        if (!current) return;
        setPlaces(found);
        setMessage(found.length === 0 ? `No place called \u201c${name}\u201d. Check the spelling.` : "");
      } catch (error) {
        if (current) setMessage(error.message);
      }
    }, PAUSE);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [name]);

  useEffect(() => {
    const leave = (event) => {
      if (!box.current?.contains(event.target)) setOpen(false);
    };
    addEventListener("pointerdown", leave);
    return () => removeEventListener("pointerdown", leave);
  }, []);

  const go = (address) => {
    setOpen(false);
    setText("");
    navigate(address);
  };

  const choose = (place) => go(place.id ? `/city/${place.id}` : `/?q=${encodeURIComponent([place.name, place.country].filter(Boolean).join(","))}`);

  const send = (event) => {
    event.preventDefault();
    if (name.length < 2) {
      setMessage("Type at least two letters of the name.");
      setOpen(true);
    } else if (places.length > 0) choose(places[Math.max(active, 0)]);
    else go(`/?q=${encodeURIComponent(name)}`);
  };

  const press = (event) => {
    if (event.key === "Escape") {
      if (open) event.preventDefault();
      setOpen(false);
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key) || places.length === 0) return;
    event.preventDefault();
    setOpen(true);
    const step = event.key === "ArrowDown" ? 1 : -1;
    setActive((before) => (before === -1 && step === -1 ? places.length - 1 : (before + step + places.length) % places.length));
  };

  const locate = async () => {
    setFinding(true);
    try {
      await findHere();
      go(`/?here=${Date.now()}`);
    } catch (error) {
      setPlaces([]);
      setMessage(error.message);
      setOpen(true);
    }
    setFinding(false);
  };

  const showList = open && places.length > 0;

  return (
    <form className="search" role="search" onSubmit={send} ref={box}>
      <div className="search__field">
        <LuSearch aria-hidden="true" />
        <input
          type="text"
          role="combobox"
          aria-label="City"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={list}
          aria-activedescendant={showList && active >= 0 ? `${list}-${active}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck="false"
          enterKeyHint="search"
          maxLength={80}
          placeholder="Search for a city"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={(event) => {
            if (event.relatedTarget && !box.current.contains(event.relatedTarget)) setOpen(false);
          }}
          onKeyDown={press}
        />
        <ul id={list} role="listbox" aria-label="Places" hidden={!showList} className="search__list">
          {places.map((place, index) => (
            <li
              key={place.id ?? index}
              id={`${list}-${index}`}
              role="option"
              aria-selected={index === active}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(place)}>
              <strong>{place.name}</strong> <span>{[place.state, place.country].filter(Boolean).join(", ")}</span>
            </li>
          ))}
        </ul>
        <p role="status" className={open && message ? "search__message" : "quiet"}>
          {open && message}
        </p>
      </div>
      <button type="button" className="button" onClick={locate} disabled={finding}>
        <LuLocateFixed aria-hidden="true" />
        {finding ? "Finding you" : "Where I am"}
      </button>
    </form>
  );
}
