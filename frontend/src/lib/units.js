/*
 * Numbers for people. The API answers in Celsius, metres per second, millimetres, hPa and metres; "us" turns them into
 * Fahrenheit, miles per hour, inches, inches of mercury and miles.
 */
const MINUS = "\u2212";

const signed = (text) => (/^-0(\.0+)?$/.test(text) ? text.slice(1) : text.replace("-", MINUS));

export const degrees = (celsius, units) => (units === "us" ? celsius * 1.8 + 32 : celsius);

export const temp = (celsius, units) => `${signed(String(Math.round(degrees(celsius, units))))}\u00b0`;

export const speedUnit = (units) => (units === "us" ? "mph" : "m/s");
export const speedNumber = (speed, units) => String(Math.round(units === "us" ? speed * 2.23694 : speed));
export const speed = (value, units) => `${speedNumber(value, units)} ${speedUnit(units)}`;

export const waterUnit = (units) => (units === "us" ? "in" : "mm");
export const waterNumber = (mm, units) => {
  if (units === "us") return mm > 0 && mm < 0.254 ? "under 0.01" : (mm / 25.4).toFixed(2);
  return mm < 10 ? mm.toFixed(1) : String(Math.round(mm));
};
export const water = (mm, units) => (mm > 0 ? `${waterNumber(mm, units)} ${waterUnit(units)}` : `0 ${waterUnit(units)}`);

export const pressure = (hpa, units) => (units === "us" ? `${(hpa * 0.02953).toFixed(2)} inHg` : `${Math.round(hpa)} hPa`);

export const distance = (metres, units) => {
  const value = units === "us" ? metres / 1609.344 : metres / 1000;
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units === "us" ? "mi" : "km"}`;
};

const POINTS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
export const windFrom = (angle) => POINTS[Math.round(angle / 45) % 8];

/* Names after the Beaufort scale. */
const FORCE = [
  [0.5, "calm"],
  [3.4, "light wind"],
  [5.5, "gentle breeze"],
  [8, "moderate breeze"],
  [10.8, "fresh breeze"],
  [13.9, "strong breeze"],
  [17.2, "near gale"],
  [20.8, "gale"],
  [24.5, "strong gale"],
  [32.7, "storm"],
];
export const windName = (value) => FORCE.find(([below]) => value < below)?.[1] ?? "hurricane force";
