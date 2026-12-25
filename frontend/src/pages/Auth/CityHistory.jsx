/* The weather collected for a saved city since it was added, as a chart and a list. */
import { useState, useEffect } from "react";
import { useAuth } from "../../Context/AuthContext";
import {
  LineChart,
  Line,
  Legend,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import WeatherIcon from "../../components/WeatherIcon/WeatherIcon";
import { api } from "../../api";
import "./CityHistory.scss";

const icons = {
  Clear: "01d",
  Clouds: "03d",
  Rain: "09d",
  Drizzle: "09d",
  Thunderstorm: "11d",
  Snow: "13d",
};

const lines = [
  ["temperature", "Temperature (°C)", "#007bff", "left"],
  ["humidity", "Humidity (%)", "#2e8b57", "left"],
  ["pressure", "Pressure (hPa)", "#d95f02", "right"],
];

const clock = (time) =>
  new Date(time).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function CityHistory() {
  const { token } = useAuth();
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeRecord, setActiveRecord] = useState(null);
  const [loadingCities, setLoadingCities] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/user/cities", { token })
      .then(setCities)
      .catch((err) => setError(err.message))
      .finally(() => setLoadingCities(false));
  }, [token]);

  const chooseCity = async (id) => {
    const city = cities.find((c) => String(c.id) === id) ?? null;
    setSelectedCity(city);
    setActiveRecord(null);
    setHistory([]);
    setError("");
    if (!city) return;
    setLoadingHistory(true);
    try {
      setHistory(await api(`/city-history/${city.id}`, { token }));
    } catch (err) {
      setError(err.message);
    }
    setLoadingHistory(false);
  };

  const removeCity = async () => {
    try {
      await api("/user/remove-city", {
        token,
        body: { city_id: selectedCity.openweather_city_id },
      });
      setCities(cities.filter((city) => city.id !== selectedCity.id));
      chooseCity("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="city-history">
      <h2>City Weather History</h2>
      {loadingCities ? (
        <p>Loading cities...</p>
      ) : (
        <select
          aria-label="City"
          value={selectedCity ? selectedCity.id : ""}
          onChange={(e) => chooseCity(e.target.value)}>
          <option value="">Select a city</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}, {city.country_code}
            </option>
          ))}
        </select>
      )}
      {selectedCity && (
        <>
          <button onClick={removeCity} className="remove-city-btn">
            Remove City
          </button>
          {loadingHistory && <p>Loading history...</p>}
          {!loadingHistory && history.length === 0 && (
            <p>No weather history available for this city.</p>
          )}
          {history.length > 0 && (
            <>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={history}
                  onMouseMove={(state) => {
                    if (state.activePayload?.length > 0) {
                      setActiveRecord(state.activePayload[0].payload);
                    }
                  }}>
                  <XAxis
                    dataKey="forecast_time"
                    tickFormatter={(tick) =>
                      new Date(tick).toLocaleTimeString("en-GB", { timeStyle: "short" })
                    }
                  />
                  <YAxis yAxisId="left" width={35} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    width={50}
                    domain={["dataMin - 5", "dataMax + 5"]}
                    allowDecimals={false}
                  />
                  <Tooltip labelFormatter={clock} />
                  <Legend />
                  {lines.map(([key, name, color, axis]) => (
                    <Line
                      key={key}
                      yAxisId={axis}
                      type="monotone"
                      dataKey={key}
                      name={name}
                      stroke={color}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
              {activeRecord && (
                <div className="detail-card">
                  <WeatherIcon
                    code={icons[activeRecord.weather_main] ?? "50d"}
                    description={activeRecord.weather_main}
                    className="weather-icon"
                  />
                  <div className="detail-info">
                    <p>
                      <strong>Time: </strong>
                      {clock(activeRecord.forecast_time)}
                    </p>
                    <p>
                      <strong>Temperature: </strong>
                      {activeRecord.temperature}°C
                    </p>
                    <p>
                      <strong>Pressure: </strong>
                      {activeRecord.pressure} hPa
                    </p>
                    <p>
                      <strong>Humidity: </strong>
                      {activeRecord.humidity}%
                    </p>
                    <p>
                      <strong>Weather: </strong>
                      {activeRecord.weather_main} (
                      {activeRecord.weather_description})
                    </p>
                  </div>
                </div>
              )}
              <div className="history-list">
                <h3>Detailed History</h3>
                <ul>
                  {history.map((record) => (
                    <li key={record.id}>
                      <strong>{clock(record.forecast_time)}:</strong> Temp:{" "}
                      {record.temperature}°C, Humidity: {record.humidity}%,
                      Pressure: {record.pressure} hPa, Weather:{" "}
                      {record.weather_main} ({record.weather_description})
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
