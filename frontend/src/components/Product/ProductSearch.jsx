/* The weather of a city by its name or, after a click, of the place where the visitor is. The position goes to the
   server once, rounded to about a kilometre, and is kept nowhere. */
import { useState, useEffect } from "react";
import { FaLocationArrow } from "react-icons/fa";
import ProductCard from "./ProductCard";
import SearchHistory from "./SearchHistory";
import { api } from "../../api";
import { useAuth } from "../../Context/AuthContext";
import useNotice from "../../hooks/useNotice";
import "./product.scss";

const round = (degrees) => Math.round(degrees * 100) / 100;

const position = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This browser cannot tell the location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({ lat: round(coords.latitude), lon: round(coords.longitude) }),
      () => reject(new Error("The location is not available. Enter a city instead.")),
      { timeout: 10000, maximumAge: 600000 }
    );
  });

export default function ProductSearch() {
  const { user, token } = useAuth();
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState([]);
  const [notice, showNotice] = useNotice();

  useEffect(() => {
    if (!user || !token) {
      setSaved([]);
      return;
    }
    api("/user/cities", { token })
      .then(setSaved)
      .catch((err) => setError(err.message));
  }, [user, token]);

  const load = async (ask) => {
    setLoading(true);
    setError(null);
    try {
      setWeather(await ask());
    } catch (err) {
      setError(err.message);
      setWeather(null);
    }
    setLoading(false);
  };

  const search = (name) =>
    name.trim() && load(() => api(`/weather?q=${encodeURIComponent(name.trim())}`));

  const searchHere = () =>
    load(async () => api("/weather/here", { body: await position() }));

  const change = async (path, id, message) => {
    if (!token) {
      showNotice("You must be logged in to save a city!", "error");
      return;
    }
    try {
      await api(path, { token, body: { city_id: id } });
      setSaved(await api("/user/cities", { token }));
      showNotice(message);
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  const add = (id) =>
    change("/user/add-city", id, "City added successfully. Check your saved cities.");
  const remove = (id) =>
    change("/user/remove-city", id, "City removed successfully. Your saved cities list is updated.");

  return (
    <div className="weather-container">
      {user && saved.length > 0 && (
        <SearchHistory
          history={saved}
          onSelectCity={search}
          onRemoveCity={(city) => remove(city.openweather_city_id)}
        />
      )}

      <div className="product-search">
        <h2 className="weather__title">Check Weather</h2>
        <form
          className="search-bar"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            search(query);
          }}>
          <input
            type="text"
            placeholder="Enter city name..."
            aria-label="City name"
            maxLength={80}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" aria-label="Search" disabled={loading}>
            &#128269;
          </button>
        </form>
        <button
          type="button"
          className="here-button"
          onClick={searchHere}
          disabled={loading}>
          <FaLocationArrow aria-hidden="true" /> Use my location
        </button>
        <p className="here-note">
          The browser asks you first. Your location is not saved.
        </p>

        <div aria-live="polite">
          {loading && <p>Loading...</p>}
          {error && <p className="error-message">{error}</p>}
        </div>
        {weather && !loading && (
          <ProductCard
            key={weather.id ?? "here"}
            weather={weather}
            added={saved.some(
              (city) => Number(city.openweather_city_id) === weather.id
            )}
            onAdd={weather.id ? () => add(weather.id) : null}
            onRemove={() => remove(weather.id)}
          />
        )}
      </div>
      {notice}
    </div>
  );
}
