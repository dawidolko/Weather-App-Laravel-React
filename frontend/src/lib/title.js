/* The title of the tab, one per page. */
import { useEffect } from "react";

export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | WeatherApp` : "WeatherApp, the week's weather hour by hour";
  }, [title]);
}
