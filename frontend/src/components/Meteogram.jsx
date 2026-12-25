/*
 * The coming days hour by hour on one time axis: the sky, the temperature, the water and the wind, one under another.
 * It scrolls sideways. Pointing at an hour, or the arrow keys, read that hour out above the drawing, and the same
 * numbers are in a table below it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { useUnits } from "../Context/UnitsContext";
import { upper } from "../lib/place";
import { niceRange, scale } from "../lib/scale";
import { skyColour } from "../lib/sky";
import { clock, dayAndMonth, dayName, dayNumber, hourOf, shortDay } from "../lib/time";
import { degrees, speed, speedNumber, speedUnit, temp, water, waterNumber, waterUnit, windFrom } from "../lib/units";
import WeatherIcon from "./WeatherIcon";

const HOUR = 24;
const AXIS = 46;
const Y = {
  hours: 48,
  icons: 56,
  sky: 90,
  tempName: 112,
  temp: 146,
  tempEnd: 262,
  rainName: 282,
  chance: 322,
  rain: 332,
  rainEnd: 388,
  windName: 406,
  wind: 442,
  windEnd: 468,
  end: 480,
};

const isNight = (hour) => hour.icon.endsWith("n");

function useParts(hours, offset, units) {
  return useMemo(() => {
    const start = hours[0].time;
    const step = hours.length > 1 ? hours[1].time - start : 3600;
    const x = (time) => ((time - start) / 3600) * HOUR + HOUR / 2;
    const temps = hours.map((hour) => degrees(hour.temp, units));
    const range = niceRange(Math.min(...temps), Math.max(...temps), 4);
    const y = scale(range.low, range.high, Y.tempEnd, Y.temp);
    const most = Math.max(units === "us" ? 2.54 : 2, ...hours.map((hour) => hour.water));
    const rain = scale(0, most, 0, Y.rainEnd - Y.rain);

    const days = [];
    hours.forEach((hour, index) => {
      const day = dayNumber(hour.time, offset);
      if (days.at(-1)?.day !== day) days.push({ day, first: index, time: hour.time });
      days.at(-1).last = index;
    });
    const nights = [];
    hours.forEach((hour, index) => {
      if (!isNight(hour)) return;
      if (nights.at(-1)?.last === index - 1) nights.at(-1).last = index;
      else nights.push({ first: index, last: index });
    });
    const peaks = [];
    days.forEach(({ first, last }) => {
      if ((last - first) * step < 6 * 3600) return;
      const day = temps.slice(first, last + 1);
      [Math.max(...day), Math.min(...day)].forEach((value, low) => {
        const index = first + day.indexOf(value);
        if (peaks.some((peak) => Math.abs(peak.index - index) * step < 4 * 3600)) return;
        peaks.push({ index, low: low === 1 });
      });
    });

    return { step, x, y, temps, range, most, rain, days, nights, peaks, width: x(hours.at(-1).time) + HOUR / 2 };
  }, [hours, offset, units]);
}

export default function Meteogram({ hours, offset, now, target }) {
  const { units } = useUnits();
  const scroller = useRef(null);
  const [chosen, setChosen] = useState(null);
  const [table, setTable] = useState(false);
  const { step, x, y, temps, range, most, rain, days, nights, peaks, width } = useParts(hours, offset, units);
  const nearest = hours.reduce((best, hour, index) => (Math.abs(hour.time - now) < Math.abs(hours[best].time - now) ? index : best), 0);
  const index = Math.min(chosen ?? nearest, hours.length - 1);
  const hour = hours[index];

  useEffect(() => {
    setChosen(null);
    if (scroller.current) scroller.current.scrollLeft = 0;
  }, [hours]);

  const smooth = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

  useEffect(() => {
    if (!target) return;
    const first = hours.findIndex((item) => dayNumber(item.time, offset) === dayNumber(target.time, offset));
    if (first === -1) return;
    scroller.current.scrollTo({ left: x(hours[first].time) - HOUR / 2, behavior: smooth() });
    const noon = hours.findIndex((item, place) => place >= first && hourOf(item.time, offset) >= 12);
    setChosen(noon === -1 ? first : noon);
    scroller.current.focus({ preventScroll: true });
    scroller.current.closest("section").scrollIntoView({ behavior: smooth() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const point = (event) => {
    const { left } = scroller.current.getBoundingClientRect();
    if (event.clientX - left < AXIS) return;
    const across = event.clientX - left + scroller.current.scrollLeft - AXIS;
    setChosen(Math.min(hours.length - 1, Math.max(0, Math.round((across - HOUR / 2) / ((step / 3600) * HOUR)))));
  };

  const press = (event) => {
    const day = Math.round(86400 / step);
    const next = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      PageDown: index - day,
      PageUp: index + day,
      Home: 0,
      End: hours.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const place = Math.min(hours.length - 1, Math.max(0, next));
    setChosen(place);
    const box = scroller.current;
    const at = x(hours[place].time);
    if (at < box.scrollLeft + 60 || at > box.scrollLeft + box.clientWidth - AXIS - 60) box.scrollLeft = at - (box.clientWidth - AXIS) / 2;
  };

  const turn = (direction) => scroller.current.scrollBy({ left: direction * 24 * HOUR, behavior: smooth() });

  const reading = [
    ["Temperature", `${temp(hour.temp, units)}, feels ${temp(hour.feels, units)}`],
    [hour.main === "Snow" ? "Snow, melted" : "Rain", `${water(hour.water, units)}${hour.chance === null ? "" : `, chance ${hour.chance}%`}`],
    ["Wind", `${speed(hour.wind, units)} from the ${windFrom(hour.from)}${hour.gust ? `, gusts ${speedNumber(hour.gust, units)}` : ""}`],
  ];
  const when = `${dayName(hour.time, offset, now)}, ${clock(hour.time, offset)}`;
  const every = (item) => hourOf(item.time, offset) % 3 === 0;
  const bar = (step / 3600) * HOUR;

  return (
    <section className="hours" aria-labelledby="hours">
      <div className="hours__head">
        <h2 id="hours">Hour by hour</h2>
        <div className="hours__turn">
          <button type="button" className="tool" onClick={() => turn(-1)} aria-label="A day back">
            <LuChevronLeft aria-hidden="true" />
          </button>
          <button type="button" className="tool" onClick={() => turn(1)} aria-label="A day on">
            <LuChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="reading" aria-hidden="true">
        <p>
          <WeatherIcon code={hour.icon} />
          <span>
            <strong>{when}</strong>
            {upper(hour.description)}
          </span>
        </p>
        {reading.map(([name, value]) => (
          <p key={name}>
            <span>
              <strong>{name}</strong>
              {value}
            </span>
          </p>
        ))}
      </div>

      <div
        ref={scroller}
        className="chart"
        role="slider"
        tabIndex={0}
        aria-label="Hour of the forecast"
        aria-valuemin={0}
        aria-valuemax={hours.length - 1}
        aria-valuenow={index}
        aria-valuetext={`${when}: ${hour.description}. ${reading.map(([name, value]) => `${name} ${value}`).join(". ")}.`}
        onKeyDown={press}
        onPointerMove={(event) => event.pointerType === "mouse" && point(event)}
        onClick={point}>
        <div className="chart__track" style={{ width: AXIS + width, height: Y.end }}>
          <div className="chart__axis" style={{ width: AXIS }}>
            {range.ticks.map((tick) => (
              <span key={tick} style={{ top: y(tick) }}>
                {String(tick).replace("-", "\u2212")}°
              </span>
            ))}
            <span style={{ top: Y.rain }}>{waterNumber(most, units)}</span>
            <span style={{ top: Y.rainEnd }}>0</span>
          </div>

          {days.map(({ day, first, last, time }) => (
            <div
              key={day}
              className="chart__day"
              style={{ left: AXIS + x(hours[first].time) - HOUR / 2, width: x(hours[last].time) - x(hours[first].time) + HOUR }}>
              <span>
                {last - first > 5 ? dayName(time, offset, now) : shortDay(time, offset)}
                {last - first > 11 && <small> {dayAndMonth(time, offset)}</small>}
              </span>
            </div>
          ))}
          {[
            [Y.tempName, "Temperature", `°${units === "us" ? "F" : "C"}`],
            [Y.rainName, "Rain, snow", `${waterUnit(units)} in ${step === 3600 ? "an hour" : "three hours"}, chance`],
            [Y.windName, "Wind", speedUnit(units)],
          ].map(([top, name, unit]) => (
            <div key={name} className="chart__name" style={{ top, left: AXIS }}>
              <span>
                {name} <small>{unit}</small>
              </span>
            </div>
          ))}

          <svg width={width} height={Y.end} style={{ left: AXIS }} aria-hidden="true">
            {nights.map(({ first, last }) => (
              <rect
                key={first}
                className="chart__night"
                x={x(hours[first].time) - bar / 2}
                y={Y.hours + 4}
                width={(last - first + 1) * bar}
                height={Y.end - Y.hours - 4}
              />
            ))}
            {range.ticks.map((tick) => (
              <line key={tick} className="chart__grid" x1="0" x2={width} y1={y(tick)} y2={y(tick)} />
            ))}
            <line className="chart__base" x1="0" x2={width} y1={Y.rainEnd} y2={Y.rainEnd} />
            {days.slice(1).map(({ day, first }) => (
              <line key={day} className="chart__midnight" x1={x(hours[first].time) - HOUR / 2} x2={x(hours[first].time) - HOUR / 2} y1="0" y2={Y.end} />
            ))}

            <line className="chart__cursor" x1={x(hour.time)} x2={x(hour.time)} y1={Y.hours + 4} y2={Y.end} />

            {hours.map((item) => (
              <rect key={item.time} x={x(item.time) - bar / 2 - 0.25} y={Y.sky} width={bar + 0.5} height="10" fill={skyColour(item.clouds, !isNight(item))} />
            ))}
            {hours.filter(every).map((item) => (
              <g key={item.time}>
                <text className="chart__hour" x={x(item.time)} y={Y.hours - 4}>
                  {clock(item.time, offset).slice(0, 2)}
                </text>
                <WeatherIcon code={item.icon} x={x(item.time) - 18} y={Y.icons - 4} size="36" className="chart__icon" />
                {item.chance >= 10 && (
                  <text className="chart__chance" x={x(item.time)} y={Y.chance}>
                    {item.chance}%
                  </text>
                )}
                <path className="chart__arrow" d="M0 -8 5 6 0 3 -5 6Z" transform={`translate(${x(item.time)} ${Y.wind}) rotate(${item.from + 180})`} />
                <text className="chart__wind" x={x(item.time)} y={Y.windEnd}>
                  {speedNumber(item.wind, units)}
                </text>
              </g>
            ))}

            {hours.map((item) => {
              const height = Math.max(rain(item.water), 2);
              return item.water > 0 ? (
                <rect key={item.time} className="chart__rain" x={x(item.time) - bar + 1} y={Y.rainEnd - height} width={bar - 2} height={height} rx="2" />
              ) : null;
            })}

            <path
              className="chart__temp"
              d={hours.map((item, place) => `${place ? "L" : "M"}${x(item.time).toFixed(1)} ${y(temps[place]).toFixed(1)}`).join("")}
            />
            {peaks.map(({ index: place, low }) => (
              <text key={place} className="chart__peak" x={Math.min(width - 14, Math.max(16, x(hours[place].time)))} y={y(temps[place]) + (low ? 19 : -9)}>
                {temp(hours[place].temp, units)}
              </text>
            ))}
            <circle className="chart__dot" cx={x(hour.time)} cy={y(temps[index])} r="5" />
          </svg>
        </div>
      </div>

      <details className="as-table" onToggle={(event) => setTable(event.currentTarget.open)}>
        <summary>The same hours as a table</summary>
        {table && (
          <div className="as-table__box" tabIndex={0} role="region" aria-label="Hours as a table">
            <table>
              <thead>
                <tr>
                  {["Time", "Weather", "Temperature", "Feels like", `Rain, ${waterUnit(units)}`, "Chance", `Wind, ${speedUnit(units)}`, "From the"].map(
                    (name) => (
                      <th key={name} scope="col">
                        {name}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {hours.map((item) => (
                  <tr key={item.time}>
                    <th scope="row">
                      {dayName(item.time, offset, now)}, {clock(item.time, offset)}
                    </th>
                    <td>{upper(item.description)}</td>
                    <td>{temp(item.temp, units)}</td>
                    <td>{temp(item.feels, units)}</td>
                    <td>{item.water > 0 ? waterNumber(item.water, units) : "0"}</td>
                    <td>{item.chance === null ? "" : `${item.chance}%`}</td>
                    <td>{speedNumber(item.wind, units)}</td>
                    <td>{windFrom(item.from)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </section>
  );
}

Meteogram.propTypes = {
  hours: PropTypes.array.isRequired,
  offset: PropTypes.number.isRequired,
  now: PropTypes.number.isRequired,
  target: PropTypes.object,
};
