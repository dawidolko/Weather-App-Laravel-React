/*
 * The picture of a weather, drawn from the Weather Icons set in react-icons, so no other server is asked for it. The
 * code is the one OpenWeather uses: two digits and d for day or n for night.
 */
import PropTypes from "prop-types";
import {
  WiCloud,
  WiCloudy,
  WiDayCloudy,
  WiDayRain,
  WiDaySunny,
  WiFog,
  WiNightAltCloudy,
  WiNightAltRain,
  WiNightClear,
  WiShowers,
  WiSnow,
  WiThunderstorm,
} from "react-icons/wi";

const icons = {
  "01d": [WiDaySunny, "#d98200"],
  "01n": [WiNightClear, "#5b6b8c"],
  "02d": [WiDayCloudy, "#d98200"],
  "02n": [WiNightAltCloudy, "#5b6b8c"],
  "03": [WiCloud, "#6b7f94"],
  "04": [WiCloudy, "#6b7f94"],
  "09": [WiShowers, "#2f78b7"],
  "10d": [WiDayRain, "#2f78b7"],
  "10n": [WiNightAltRain, "#2f78b7"],
  11: [WiThunderstorm, "#7a5bb0"],
  13: [WiSnow, "#3d8fc4"],
  50: [WiFog, "#7d8790"],
};

export default function WeatherIcon({ code, description, className }) {
  const [Icon, color] = icons[code] ?? icons[code.slice(0, 2)] ?? icons["50"];

  return (
    <Icon
      className={className}
      color={color}
      role="img"
      aria-label={description}
    />
  );
}

WeatherIcon.propTypes = {
  code: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  className: PropTypes.string,
};
