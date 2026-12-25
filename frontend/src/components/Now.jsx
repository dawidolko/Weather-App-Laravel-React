/*
 * The first panel: the weather of this moment in numbers and in sentences, on the flat colour of the sky outside, next
 * to a photograph of such a sky.
 */
import PropTypes from "prop-types";
import { LuBookmark, LuBookmarkCheck, LuNavigation } from "react-icons/lu";
import { useUnits } from "../Context/UnitsContext";
import { rangeSentence, wetSentence, yesterdaySentence } from "../lib/outlook";
import { placeOf, upper } from "../lib/place";
import { sceneOf } from "../lib/sky";
import { clock, dayAndMonth, weekday } from "../lib/time";
import { distance, pressure, speed, temp, windFrom, windName } from "../lib/units";
import Sky from "./Sky";
import WeatherIcon from "./WeatherIcon";

export default function Now({ report, guess, saved, onSave, busy }) {
  const { units } = useUnits();
  const { main, wind, hours, days, timezone: offset } = report;
  const [weather] = report.weather;
  const now = report.dt;
  const scene = sceneOf(weather.icon, now, days[0]?.sunrise, days[0]?.sunset);

  return (
    <section className="now" data-scene={scene} aria-labelledby="place" aria-busy={busy}>
      <div className="now__text">
        <div className="now__place">
          <div>
            <h1 id="place">{report.name}</h1>
            <p>{placeOf(report.state, report.sys?.country) || "Your position to about a kilometre. It is saved nowhere."}</p>
          </div>
          {onSave && (
            <button type="button" className="button button--on-sky" aria-pressed={saved} onClick={onSave}>
              {saved ? <LuBookmarkCheck aria-hidden="true" /> : <LuBookmark aria-hidden="true" />}
              {saved ? "Saved" : "Save city"}
            </button>
          )}
        </div>

        <div className="now__main">
          <p className="now__temp">
            {temp(main.temp, units)}
            <span className="quiet">{units === "us" ? "Fahrenheit" : "Celsius"}</span>
          </p>
          <div>
            <p className="now__kind">
              <WeatherIcon code={weather.icon} />
              {upper(weather.description)}
            </p>
            <p>Feels like {temp(main.feels_like, units)}</p>
          </div>
        </div>

        <p className="now__outlook">
          {[wetSentence(hours, now, offset, units), rangeSentence(hours, now, units), yesterdaySentence(main.temp, report.yesterday, units)]
            .filter(Boolean)
            .join(" ")}
        </p>

        <dl className="now__facts">
          <div>
            <dt>Wind</dt>
            <dd>
              <LuNavigation aria-hidden="true" style={{ rotate: `${wind.deg + 135}deg` }} /> {speed(wind.speed, units)}
              <span>{wind.speed < 0.5 ? "calm" : `${windName(wind.speed)} from the ${windFrom(wind.deg)}`}</span>
            </dd>
          </div>
          <div>
            <dt>Humidity</dt>
            <dd>{main.humidity}%</dd>
          </div>
          <div>
            <dt>Pressure</dt>
            <dd>{pressure(main.pressure, units)}</dd>
          </div>
          {report.visibility !== null && report.visibility !== undefined && (
            <div>
              <dt>Visibility</dt>
              <dd>{distance(report.visibility, units)}</dd>
            </div>
          )}
        </dl>

        <p className="now__source">
          {report.stale && <strong>No fresh weather right now, so this is the last answer kept. </strong>}
          {weekday(now, offset)} {dayAndMonth(now, offset)}, {clock(now, offset)} local time. Data:{" "}
          <a href={report.credit.url} target="_blank" rel="noreferrer">
            {report.credit.name}
          </a>
          .{guess && ` ${report.name} comes first because your device is set to its time zone.`}
        </p>
      </div>

      <Sky scene={scene} className="photo now__photo" note="A sky like this one, taken elsewhere." />
    </section>
  );
}

Now.propTypes = {
  report: PropTypes.object.isRequired,
  guess: PropTypes.bool,
  saved: PropTypes.bool,
  onSave: PropTypes.func,
  busy: PropTypes.bool,
};
