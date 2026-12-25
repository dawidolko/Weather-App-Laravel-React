/*
 * The picture of a weather from the Weather Icons set in react-icons, so no other server is asked for it. The code is
 * the one OpenWeather uses: two digits and d for day or n for night. Without a description it is decoration.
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
  "01d": WiDaySunny,
  "01n": WiNightClear,
  "02d": WiDayCloudy,
  "02n": WiNightAltCloudy,
  "03": WiCloud,
  "04": WiCloudy,
  "09": WiShowers,
  "10d": WiDayRain,
  "10n": WiNightAltRain,
  11: WiThunderstorm,
  13: WiSnow,
  50: WiFog,
};

export default function WeatherIcon({ code, description, ...rest }) {
  const Icon = icons[code] ?? icons[code.slice(0, 2)] ?? WiCloud;
  return <Icon {...rest} {...(description ? { role: "img", "aria-label": description } : { "aria-hidden": true })} />;
}

WeatherIcon.propTypes = { code: PropTypes.string.isRequired, description: PropTypes.string };
