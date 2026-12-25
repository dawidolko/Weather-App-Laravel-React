/* The first page and the page of every city: the search, the weather now, the hours, the days and the daylight. */
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import CitySearch from "../components/CitySearch";
import Days from "../components/Days";
import Meteogram from "../components/Meteogram";
import Now from "../components/Now";
import Sky from "../components/Sky";
import Sun from "../components/Sun";
import useNotice from "../components/useNotice";
import { useAuth } from "../Context/AuthContext";
import { useUnits } from "../Context/UnitsContext";
import { temp } from "../lib/units";
import useSaved from "../lib/useSaved";
import useTitle from "../lib/title";
import useWeather from "../lib/useWeather";

export default function Weather() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { units } = useUnits();
  const { token } = useAuth();
  const { report, guess, loading, error, missing, again } = useWeather({ id, name: search.get("q"), here: search.get("here") });
  const { cities, save, remove, canSave } = useSaved();
  const [notice, show] = useNotice();
  const [target, setTarget] = useState(null);
  const busy = useRef(false);
  const saved = Boolean(cities?.some((city) => city.openweather_city_id === report?.id));

  useTitle(report && !error ? `${report.name} ${temp(report.main.temp, units)}, ${report.weather[0].description}` : "");
  useEffect(() => setTarget(null), [report]);

  const toggle = async () => {
    if (busy.current) return;
    if (!canSave) {
      navigate("/login");
      return;
    }
    busy.current = true;
    try {
      if (saved) {
        await remove(report.id);
        show(`${report.name} is no longer among your cities.`);
      } else {
        await save(report.id);
        show(token ? `${report.name} is saved, with its last two days.` : `${report.name} is saved in a guest account made for you. It is deleted tonight.`, {
          label: "Saved cities",
          action: () => navigate("/my-cities"),
        });
      }
    } catch (problem) {
      show(problem.message, { bad: true });
    }
    busy.current = false;
  };

  return (
    <>
      <div className="seek">
        <div className="wrap">
          <CitySearch />
        </div>
      </div>

      {error && (
        <div className="trouble wrap invite">
          <div role="alert">
            <h1>{missing ? "City not found" : "No weather right now"}</h1>
            <p>{error}</p>
            {missing ? (
              <Link className="button" to="/">
                Back to your last city
              </Link>
            ) : (
              <button type="button" className="button" onClick={again}>
                Try again
              </button>
            )}
          </div>
          <Sky scene="fog" className="photo aside" />
        </div>
      )}

      {!report && !error && loading && (
        <div className="waiting" role="status">
          <span className="quiet">Loading the weather</span>
          <div />
          <div />
        </div>
      )}

      {report && !error && (
        <div className={loading ? "is-loading" : undefined}>
          <Now report={report} guess={guess} saved={saved} onSave={report.id ? toggle : undefined} busy={loading} />
          {report.hours.length > 1 && (
            <div className="wrap">
              <Meteogram hours={report.hours} offset={report.timezone} now={report.dt} target={target} />
            </div>
          )}
          {report.days.length > 0 && (
            <div className="later wrap">
              <Days days={report.days} offset={report.timezone} now={report.dt} onChoose={(time) => setTarget({ time })} />
              <Sun days={report.days} offset={report.timezone} now={report.dt} />
            </div>
          )}
        </div>
      )}
      {notice}
    </>
  );
}
