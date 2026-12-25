/* The coming days, one row each, with the temperatures as bars on one shared scale. The name of a day opens its hours. */
import PropTypes from "prop-types";
import { LuNavigation } from "react-icons/lu";
import { useUnits } from "../Context/UnitsContext";
import { upper } from "../lib/place";
import { clock, dayName, shortDate } from "../lib/time";
import { speed, temp, water, windFrom } from "../lib/units";
import WeatherIcon from "./WeatherIcon";

export default function Days({ days, offset, now, onChoose }) {
  const { units } = useUnits();
  const low = Math.min(...days.map((day) => day.min));
  const high = Math.max(...days.map((day) => day.max));
  const share = (value) => ((value - low) / Math.max(high - low, 1)) * 100;
  const sunny = days.slice(1).some((day) => day.sunrise);

  return (
    <section aria-labelledby="days">
      <h2 id="days">The next days</h2>
      <table className="days" role="table">
        <thead role="rowgroup">
          <tr role="row">
            {["Day", "Weather", "Lowest and highest", "Rain", "Strongest wind", ...(sunny ? ["Sunrise and sunset"] : [])].map((name) => (
              <th key={name} role="columnheader" scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {days.map((day) => (
            <tr key={day.time} role="row">
              <th role="rowheader" scope="row">
                <button type="button" onClick={() => onChoose(Math.max(day.time, now))}>
                  {dayName(day.time, offset, now)}
                </button>
                <small>{shortDate(day.time, offset)}</small>
              </th>
              <td role="cell" className="days__kind">
                <WeatherIcon code={day.icon} />
                <span>{upper(day.description)}</span>
              </td>
              <td role="cell" className="days__range">
                <div>
                  <span>{temp(day.min, units)}</span>
                  <svg aria-hidden="true" height="10">
                    <line x1="0" x2="100%" y1="5" y2="5" />
                    <line className="is-range" x1={`${share(day.min)}%`} x2={`${Math.max(share(day.max), share(day.min) + 3)}%`} y1="5" y2="5" />
                  </svg>
                  <span>{temp(day.max, units)}</span>
                </div>
              </td>
              <td role="cell" className="days__rain">
                {day.water > 0 ? water(day.water, units) : "Dry"}
                {day.chance >= 10 && day.water > 0 && <small> {day.chance}%</small>}
              </td>
              <td role="cell" className="days__wind">
                {day.from !== null && <LuNavigation aria-hidden="true" style={{ rotate: `${day.from + 135}deg` }} />}
                {speed(day.wind, units)}
                {day.from !== null && <span className="quiet"> from the {windFrom(day.from)}</span>}
              </td>
              {sunny && (
                <td role="cell" className="days__sun">
                  {day.sunrise && day.sunset ? `${clock(day.sunrise, offset)} to ${clock(day.sunset, offset)}` : ""}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

Days.propTypes = {
  days: PropTypes.array.isRequired,
  offset: PropTypes.number.isRequired,
  now: PropTypes.number.isRequired,
  onChoose: PropTypes.func.isRequired,
};
