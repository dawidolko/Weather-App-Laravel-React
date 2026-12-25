/* eslint-disable react-refresh/only-export-components */
/* Celsius with metres per second, or Fahrenheit with miles per hour. The choice stays on the device. */
import { createContext, useContext, useState } from "react";
import PropTypes from "prop-types";

const UnitsContext = createContext("metric");

const read = () => {
  try {
    return localStorage.getItem("units") === "us" ? "us" : "metric";
  } catch {
    return "metric";
  }
};

export function UnitsProvider({ children }) {
  const [units, setUnits] = useState(read);

  const choose = (next) => {
    setUnits(next);
    try {
      localStorage.setItem("units", next);
    } catch {
      /* The choice then lasts until the page is closed. */
    }
  };

  return <UnitsContext.Provider value={{ units, choose }}>{children}</UnitsContext.Provider>;
}

UnitsProvider.propTypes = { children: PropTypes.node.isRequired };

export const useUnits = () => useContext(UnitsContext);
