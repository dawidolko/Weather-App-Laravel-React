/* The temperature of the next 24 hours, a point every three hours. */
import PropTypes from "prop-types";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function ProductChart({ list }) {
  const points = list.slice(0, 8).map((item) => ({
    time: item.dt_txt.slice(11, 16),
    temp: Math.round(item.main.temp),
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={points} margin={{ left: 0, right: 20 }}>
        <XAxis dataKey="time" />
        <YAxis unit="°" width={45} domain={["dataMin - 1", "dataMax + 1"]} allowDecimals={false} />
        <Tooltip formatter={(value) => [`${value}°C`, "Temperature"]} />
        <Line type="monotone" dataKey="temp" stroke="#007bff" />
      </LineChart>
    </ResponsiveContainer>
  );
}

ProductChart.propTypes = {
  list: PropTypes.array.isRequired,
};
