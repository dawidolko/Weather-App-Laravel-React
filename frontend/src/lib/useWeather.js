/*
 * The weather behind an address: a city by its id, a typed name, the visitor's position, or nothing at all. Then it is
 * the city seen last on this device or, on the first visit, the city of the device's time zone.
 */
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { weatherHere } from "./here";
import { cityOfZone } from "./time";

const read = () => {
  try {
    return Number(localStorage.getItem("city")) || null;
  } catch {
    return null;
  }
};

const keep = (id) => {
  try {
    if (id) localStorage.setItem("city", id);
    else localStorage.removeItem("city");
  } catch {
    /* The next visit then starts with the city of the time zone. */
  }
};

const byName = (name) => api(`/weather?q=${encodeURIComponent(name)}`);

async function load({ id, name, here }) {
  if (here && weatherHere()) return { report: weatherHere(), passing: true };
  if (id) return { report: await api(`/weather/city/${encodeURIComponent(id)}`) };
  if (name) return { report: await byName(name) };
  const last = read();
  if (last) {
    try {
      return { report: await api(`/weather/city/${last}`) };
    } catch (error) {
      if (error.status !== 404) throw error;
      keep(null);
    }
  }
  const zone = cityOfZone();
  try {
    return { report: await byName(zone), guess: true };
  } catch (error) {
    if (error.status !== 404) throw error;
    return { report: await byName("Warsaw") };
  }
}

export default function useWeather({ id, name, here }) {
  const [state, setState] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState((before) => ({ ...before, loading: true, error: null }));
    load({ id, name, here })
      .then(({ report, guess, passing }) => {
        if (!current) return;
        if (!guess && !passing) keep(report.id);
        setState({ loading: false, report, guess });
      })
      .catch((error) => {
        if (!current) return;
        const missing = error.status === 404;
        const unknown = name
          ? `There is no city called \u201c${name}\u201d. Check the spelling, or pick a place from the list while you type.`
          : "There is no city at this address. Search for its name.";
        setState({ loading: false, error: missing ? unknown : error.message, missing });
      });
    return () => {
      current = false;
    };
  }, [id, name, here, attempt]);

  return { ...state, again: useCallback(() => setAttempt((count) => count + 1), []) };
}
