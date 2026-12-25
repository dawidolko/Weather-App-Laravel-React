/* Five days, each shown by the weather nearest to noon. */
import PropTypes from "prop-types";
import WeatherIcon from "../WeatherIcon/WeatherIcon";
import "./product.scss";

const fromNoon = (item) => Math.abs(Number(item.dt_txt.slice(11, 13)) - 12);

export default function ProductForecast({ list }) {
  const days = {};
  list.forEach((item) => {
    const date = item.dt_txt.slice(0, 10);
    if (!days[date] || fromNoon(item) < fromNoon(days[date])) days[date] = item;
  });

  return (
    <div className="product-forecast">
      <h3 className="forecast-title">5-Day Forecast</h3>
      <div className="forecast-container">
        {Object.entries(days)
          .slice(0, 5)
          .map(([date, day]) => (
            <div key={date} className="forecast-card">
              <p className="forecast-date">{date}</p>
              <div className="forecast-divider">
                <WeatherIcon
                  code={day.weather[0].icon}
                  description=""
                  className="forecast-icon"
                />
              </div>
              <p className="forecast-temp">{Math.round(day.main.temp)}°C</p>
              <p className="forecast-desc">{day.weather[0].description}</p>
              <p className="forecast-wind">💨 {day.wind.speed} m/s</p>
            </div>
          ))}
      </div>
    </div>
  );
}

ProductForecast.propTypes = {
  list: PropTypes.array.isRequired,
};
