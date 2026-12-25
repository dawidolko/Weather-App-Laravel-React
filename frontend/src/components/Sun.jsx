/* The daylight of today as a part of the twenty-four hours, with the moment of the reading. */
import PropTypes from "prop-types";
import { clock, span } from "../lib/time";

const DAY = 86400;

const compare = (today, tomorrow) => {
  if (!tomorrow?.sunrise || !tomorrow.sunset) return "";
  const change = Math.round((tomorrow.sunset - tomorrow.sunrise - (today.sunset - today.sunrise)) / 60);
  if (change === 0) return "Tomorrow is about as long.";
  return `Tomorrow has ${Math.abs(change)} min ${change > 0 ? "more" : "less"}.`;
};

export default function Sun({ days, offset, now }) {
  const [today, tomorrow] = days;
  if (!today?.sunrise || !today.sunset || today.sunset <= today.sunrise) return null;
  const at = (time) => `${Math.min(100, Math.max(0, ((time - today.time) / DAY) * 100))}%`;

  return (
    <section aria-labelledby="sun" className="sun">
      <h2 id="sun">Daylight today</h2>
      <p className="sun__long">{span(today.sunset - today.sunrise)}</p>
      <svg height="34" aria-hidden="true">
        <line className="sun__night" x1="0" x2="100%" y1="20" y2="20" />
        <line className="sun__day" x1={at(today.sunrise)} x2={at(today.sunset)} y1="20" y2="20" />
        <line className="sun__now" x1={at(now)} x2={at(now)} y1="4" y2="34" />
      </svg>
      <dl>
        <div>
          <dt>Sunrise</dt>
          <dd>{clock(today.sunrise, offset)}</dd>
        </div>
        <div>
          <dt>Sunset</dt>
          <dd>{clock(today.sunset, offset)}</dd>
        </div>
        {today.uv !== null && (
          <div>
            <dt>Highest UV index</dt>
            <dd>{today.uv.toFixed(1)}</dd>
          </div>
        )}
      </dl>
      <p>{compare(today, tomorrow)}</p>
    </section>
  );
}

Sun.propTypes = { days: PropTypes.array.isRequired, offset: PropTypes.number.isRequired, now: PropTypes.number.isRequired };
