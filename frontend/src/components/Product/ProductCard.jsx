import { useState } from "react";
import PropTypes from "prop-types";
import ProductChart from "./ProductChart";
import ProductDetails from "./ProductDetails";
import ProductForecast from "./ProductForecast";
import WeatherIcon from "../WeatherIcon/WeatherIcon";
import "./product.scss";

export default function ProductCard({ weather, added, onAdd, onRemove }) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="product-card">
      <h2>{[weather.name, weather.sys.country].filter(Boolean).join(", ")}</h2>
      <div className="current-weather">
        <WeatherIcon
          code={weather.weather[0].icon}
          description={weather.weather[0].description}
          className="weather-icon"
        />
        <p className="temperature">{Math.round(weather.main.temp)}°C</p>
        <p className="humidity">Humidity: {weather.main.humidity}%</p>
      </div>

      <button
        className="details-toggle"
        aria-expanded={showDetails}
        onClick={() => setShowDetails(!showDetails)}>
        {showDetails ? "Hide details" : "Show details"}
      </button>

      {showDetails && (
        <div className="details-container">
          <ProductDetails weather={weather} />
          <ProductChart list={weather.list} />
          <ProductForecast list={weather.list} />
        </div>
      )}

      {onAdd &&
        (added ? (
          <button className="remove-button" onClick={onRemove}>
            Remove city
          </button>
        ) : (
          <button className="add-button" onClick={onAdd}>
            Add city
          </button>
        ))}

      <p className="weather-credit">
        Weather data by{" "}
        <a href={weather.credit.url} target="_blank" rel="noreferrer">
          {weather.credit.name}
        </a>
      </p>
    </div>
  );
}

ProductCard.propTypes = {
  weather: PropTypes.object.isRequired,
  added: PropTypes.bool.isRequired,
  onAdd: PropTypes.func,
  onRemove: PropTypes.func.isRequired,
};
