/*
 * The cities somebody saved, each with its last reading, the line of the last two days and, when opened, everything
 * kept for it. Without an account the page says what it is for and, in the demo, opens a guest account by one click.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LuChartLine, LuTrash2 } from "react-icons/lu";
import { api, DEMO } from "../api";
import History from "../components/History";
import Sky from "../components/Sky";
import WeatherIcon from "../components/WeatherIcon";
import useNotice from "../components/useNotice";
import { useAuth } from "../Context/AuthContext";
import { useUnits } from "../Context/UnitsContext";
import { placeOf, upper } from "../lib/place";
import { scale } from "../lib/scale";
import { clock, dayName } from "../lib/time";
import useSaved from "../lib/useSaved";
import useTitle from "../lib/title";
import { temp } from "../lib/units";

const ICONS = { Clear: "01", Clouds: "03", Rain: "09", Drizzle: "09", Thunderstorm: "11", Snow: "13" };
const MOST = 10;
const seconds = (time) => Date.parse(time) / 1000;

/* eslint-disable react/prop-types */
const Spark = ({ readings }) => {
  if (!readings || readings.length < 2) return null;
  const temps = readings.map((item) => item.temperature);
  const across = scale(seconds(readings[0].forecast_time), seconds(readings.at(-1).forecast_time), 0, 100);
  const down = scale(Math.min(...temps), Math.max(...temps, Math.min(...temps) + 1), 90, 10);
  return (
    <svg className="spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path
        d={readings.map((item, index) => `${index ? "L" : "M"}${across(seconds(item.forecast_time)).toFixed(1)} ${down(item.temperature).toFixed(1)}`).join("")}
      />
    </svg>
  );
};

const City = ({ city, open, onOpen, onRemove }) => {
  const { units } = useUnits();
  const last = city.latest_weather;
  const temps = city.weather_data.map((item) => item.temperature);
  const time = last && seconds(last.forecast_time);
  const offset = city.timezone ?? 0;

  return (
    <li className="city">
      <div className="city__row">
        <div className="city__name">
          <h2>
            <Link to={`/city/${city.openweather_city_id}`}>{city.name}</Link>
          </h2>
          <p>{placeOf(city.state, city.country_code)}</p>
        </div>
        {last ? (
          <div className="city__now">
            <WeatherIcon code={ICONS[last.weather_main] ?? "50"} />
            <strong>{temp(last.temperature, units)}</strong>
            <p>
              {upper(last.weather_description)}
              <small>
                {dayName(time, offset, Date.now() / 1000)}, {clock(time, offset)} there
              </small>
            </p>
          </div>
        ) : (
          <p className="city__now">No reading yet.</p>
        )}
        <div className="city__past">
          <Spark readings={city.weather_data} />
          {temps.length > 1 && (
            <p>
              {temp(Math.min(...temps), units)} to {temp(Math.max(...temps), units)} in two days
            </p>
          )}
        </div>
        <div className="city__tools">
          <button type="button" className="button" aria-expanded={open} onClick={onOpen}>
            <LuChartLine aria-hidden="true" />
            History<span className="quiet"> of {city.name}</span>
          </button>
          <button type="button" className="tool" onClick={onRemove} aria-label={`Remove ${city.name}`} title={`Remove ${city.name}`}>
            <LuTrash2 aria-hidden="true" />
          </button>
        </div>
      </div>
      {open && <History city={city} />}
    </li>
  );
};
/* eslint-enable react/prop-types */

export default function MyCities() {
  const { token, signIn } = useAuth();
  const { cities, error, load, save, remove } = useSaved();
  const [open, setOpen] = useState(null);
  const [entering, setEntering] = useState(false);
  const [notice, show] = useNotice();
  const heading = useRef(null);
  useTitle("Saved cities");

  useEffect(() => {
    if (!token) return;
    api("/user/update-weather", { token })
      .then(() => load(token))
      .catch(() => {});
  }, [token, load]);

  const enter = async () => {
    setEntering(true);
    try {
      await signIn("/demo/login");
    } catch (problem) {
      show(problem.message, { bad: true });
    }
    setEntering(false);
  };

  const drop = async (city) => {
    try {
      await remove(city.openweather_city_id);
      heading.current.focus();
      show(`${city.name} is removed.`, {
        label: "Undo",
        action: () => save(city.openweather_city_id).catch((problem) => show(problem.message, { bad: true })),
      });
    } catch (problem) {
      show(problem.message, { bad: true });
    }
  };

  return (
    <div className="page wrap">
      <h1 ref={heading} tabIndex={-1}>
        Saved cities
      </h1>
      {!token && (
        <div className="invite">
          <div>
            <p>
              Save up to {MOST} cities and see them side by side. For each one the site keeps its readings, so you can look back at how the temperature, the
              humidity and the pressure went.
            </p>
            {DEMO ? (
              <>
                <button type="button" className="button button--main" onClick={enter} disabled={entering}>
                  {entering ? "Opening" : "Open a guest account with three cities"}
                </button>
                <p className="hint">One click, no name, address or password. The account is yours alone and is deleted tonight.</p>
              </>
            ) : (
              <Link className="button button--main" to="/login">
                Sign in
              </Link>
            )}
          </div>
          <Sky scene="twilight" className="photo aside" />
        </div>
      )}
      {token && (
        <>
          <p className="lead">
            {cities ? `${cities.length} of ${MOST} places taken. ` : ""}
            {DEMO && "This is a guest account, deleted tonight. "}
            <Link to="/">Search for a city</Link> to add one.
          </p>
          {error && (
            <p className="problem" role="alert">
              {error}{" "}
              <button type="button" className="text-button" onClick={() => load()}>
                Try again
              </button>
            </p>
          )}
          {!cities && !error && (
            <div className="rows-waiting" role="status">
              <span className="quiet">Loading your cities</span>
              <div />
              <div />
              <div />
            </div>
          )}
          {cities?.length === 0 && <p>No city is saved yet. Open the weather of a city and press Save city.</p>}
          <ul className="cities">
            {cities?.map((city) => (
              <City key={city.id} city={city} open={open === city.id} onOpen={() => setOpen(open === city.id ? null : city.id)} onRemove={() => drop(city)} />
            ))}
          </ul>
        </>
      )}
      {notice}
    </div>
  );
}
