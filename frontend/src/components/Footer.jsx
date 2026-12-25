/* Where the data, the pictures and the code come from, and how to support the author. */
import { Link } from "react-router-dom";
import { DEMO } from "../api";

const SOURCE = "https://github.com/dawidolko/Weather-App-Laravel-React";

/* eslint-disable react/prop-types */
const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot__in wrap">
        <p>
          Weather data by <Out href="https://open-meteo.com/">Open-Meteo.com</Out>, <Out href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Out>.
          Places by <Out href="https://www.geonames.org/">GeoNames</Out>.{DEMO && " This is a demo: saved cities are deleted every night."}
        </p>
        <ul>
          <li>
            <Link to="/about">About the data</Link>
          </li>
          <li>
            <Out href={SOURCE}>Source on GitHub</Out>
          </li>
          <li>
            <Out href={`${SOURCE}/blob/main/CREDITS.md`}>Credits</Out>
          </li>
          <li>
            Support: <Out href="https://github.com/sponsors/dawidolko">GitHub Sponsors</Out> or <Out href="https://buycoffee.to/dawidolko">buycoffee.to</Out>
          </li>
        </ul>
        <p>
          Made by <Out href="https://dawidolko.pl">Dawid Olko</Out>
        </p>
      </div>
    </footer>
  );
}
