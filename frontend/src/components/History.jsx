/*
 * The readings kept for a saved city: temperature, humidity and pressure one under another on one time axis, each on a
 * scale of its own. Pointing or the arrow keys read one moment out; the table holds them all.
 */
import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { api } from "../api";
import { useAuth } from "../Context/AuthContext";
import { useUnits } from "../Context/UnitsContext";
import { upper } from "../lib/place";
import { niceRange, scale } from "../lib/scale";
import { clock, shortDate, shortDay } from "../lib/time";
import { degrees, pressure, temp } from "../lib/units";

const GAP = 7 * 3600;

const lineOf = (points) =>
  points.map(({ x, y, time }, index) => `${index === 0 || time - points[index - 1].time > GAP ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}h.01`).join("");

export default function History({ city }) {
  const { token } = useAuth();
  const { units } = useUnits();
  const [readings, setReadings] = useState(null);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState(null);
  const offset = city.timezone ?? 0;

  useEffect(() => {
    let current = true;
    api(`/city-history/${city.id}`, { token })
      .then((list) => current && setReadings(list.map((item) => ({ ...item, time: Date.parse(item.forecast_time) / 1000 }))))
      .catch((problem) => current && setError(problem.message));
    return () => {
      current = false;
    };
  }, [city.id, token]);

  if (error)
    return (
      <p className="problem" role="alert">
        {error}
      </p>
    );
  if (!readings) return <p role="status">Loading the readings</p>;
  if (readings.length < 2) return <p>There is one reading so far. Come back later and it becomes a line.</p>;

  const first = readings[0].time;
  const last = readings.at(-1).time;
  const across = scale(first, last, 0, 100);
  const index = Math.min(chosen ?? readings.length - 1, readings.length - 1);
  const one = readings[index];
  const stamp = (time) => `${shortDay(time, offset)} ${shortDate(time, offset)}, ${clock(time, offset)}`;
  const rows = [
    ["Temperature", "is-warm", (item) => degrees(item.temperature, units), (value) => `${String(value).replace("-", "\u2212")}°`, temp(one.temperature, units)],
    ["Humidity", "is-wet", (item) => item.humidity, (value) => `${value}%`, `${one.humidity}%`],
    ["Pressure", "is-plain", (item) => (units === "us" ? item.pressure * 0.02953 : item.pressure), (value) => value, pressure(one.pressure, units)],
  ];
  const text = `${stamp(one.time)}: ${one.weather_description}, ${rows.map(([name, , , , value]) => `${name.toLowerCase()} ${value}`).join(", ")}`;

  const point = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const time = first + ((event.clientX - box.left) / box.width) * (last - first);
    setChosen(readings.reduce((best, item, place) => (Math.abs(item.time - time) < Math.abs(readings[best].time - time) ? place : best), 0));
  };
  const press = (event) => {
    const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: readings.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setChosen(Math.min(readings.length - 1, Math.max(0, next)));
  };

  return (
    <div className="history">
      <p className="history__one" aria-hidden="true">
        <strong>{stamp(one.time)}</strong> {upper(one.weather_description)}
      </p>
      <div
        className="history__rows"
        role="slider"
        tabIndex={0}
        aria-label={`Kept readings of ${city.name}`}
        aria-valuemin={0}
        aria-valuemax={readings.length - 1}
        aria-valuenow={index}
        aria-valuetext={text}
        onKeyDown={press}>
        {rows.map(([name, look, value, label, current]) => {
          const values = readings.map(value);
          const range = niceRange(Math.min(...values), Math.max(...values), 3);
          const down = scale(range.low, range.high, 94, 6);
          return (
            <div key={name} className="history__row">
              <p>
                {name}
                <strong>{current}</strong>
              </p>
              <div className="history__ticks">
                <span>{label(range.high)}</span>
                <span>{label(range.low)}</span>
              </div>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" onPointerMove={point} onClick={point}>
                <rect width="100" height="100" fill="transparent" />
                {[6, 94].map((y) => (
                  <line key={y} className="chart__grid" x1="0" x2="100" y1={y} y2={y} />
                ))}
                <line className="chart__cursor" x1={across(one.time)} x2={across(one.time)} y1="0" y2="100" />
                <path
                  className={`history__line ${look}`}
                  d={lineOf(readings.map((item, place) => ({ time: item.time, x: across(item.time), y: down(values[place]) })))}
                />
              </svg>
            </div>
          );
        })}
      </div>
      <p className="history__ends" aria-hidden="true">
        <span>{stamp(first)}</span>
        <span>{stamp(last)}</span>
      </p>
      <details className="as-table">
        <summary>All {readings.length} readings as a table</summary>
        <div className="as-table__box" tabIndex={0} role="region" aria-label={`Readings of ${city.name} as a table`}>
          <table>
            <thead>
              <tr>
                {["Time", "Weather", "Temperature", "Humidity", "Pressure"].map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...readings].reverse().map((item) => (
                <tr key={item.id}>
                  <th scope="row">{stamp(item.time)}</th>
                  <td>{upper(item.weather_description)}</td>
                  <td>{temp(item.temperature, units)}</td>
                  <td>{item.humidity}%</td>
                  <td>{pressure(item.pressure, units)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

History.propTypes = { city: PropTypes.object.isRequired };
