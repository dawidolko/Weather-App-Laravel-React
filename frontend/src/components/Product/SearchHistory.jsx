import PropTypes from "prop-types";
import "./product.scss";

export default function SearchHistory({ history, onSelectCity, onRemoveCity }) {
  return (
    <div className="search-history">
      <h3 className="history-title">Saved Cities</h3>
      <ul>
        {history.map((city) => (
          <li key={city.id} className="history-item">
            <button className="city-name" onClick={() => onSelectCity(city.name)}>
              {city.name}, {city.country_code}
            </button>
            <button
              className="remove-city-button"
              aria-label={`Remove ${city.name}`}
              onClick={() => onRemoveCity(city)}>
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

SearchHistory.propTypes = {
  history: PropTypes.array.isRequired,
  onSelectCity: PropTypes.func.isRequired,
  onRemoveCity: PropTypes.func.isRequired,
};
