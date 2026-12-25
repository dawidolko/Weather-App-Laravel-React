/*
 * The weather at the visitor's own position. The browser is asked after a click only, and the answer lives in the
 * memory of the page: it is gone after a reload and no address or storage holds it.
 */
import { api } from "../api";

let report = null;

export const weatherHere = () => report;

const REASONS = {
  1: "The browser did not allow the location. Allow it in the settings of the browser, or search for your city.",
  2: "The device does not know where it is. Search for your city instead.",
  3: "Finding the location took too long. Try again, or search for your city.",
};

const position = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) reject(new Error(REASONS[2]));
    else
      navigator.geolocation.getCurrentPosition(resolve, (error) => reject(new Error(REASONS[error.code] ?? REASONS[2])), {
        timeout: 10000,
        maximumAge: 600000,
      });
  });

export async function findHere() {
  const { coords } = await position();
  const round = (value) => Math.round(value * 100) / 100;
  report = await api("/weather/here", { body: { lat: round(coords.latitude), lon: round(coords.longitude) } });
}
