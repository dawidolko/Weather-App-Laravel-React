/*
 * What the sky looks like: the kind of weather and the time of day behind a report, and the colour of the sky in one
 * hour of the forecast, mixed from how much of it is covered.
 */
const TWILIGHT = 40 * 60;

const KINDS = { "01": "clear", "02": "partly", "03": "cloudy", "04": "cloudy", "09": "rain", 10: "rain", 11: "storm", 13: "snow", 50: "fog" };

export const kindOf = (icon) => KINDS[icon.slice(0, 2)] ?? "cloudy";

export const timeOfDay = (now, sunrise, sunset, icon) => {
  if ([sunrise, sunset].some((time) => time && Math.abs(now - time) <= TWILIGHT)) return "twilight";
  return icon.endsWith("n") ? "night" : "day";
};

/* The name of the scene decides the colour of the first panel and its photograph. */
export const sceneOf = (icon, now, sunrise, sunset) => {
  const kind = kindOf(icon);
  const time = timeOfDay(now, sunrise, sunset, icon);
  if (["rain", "storm", "snow", "fog"].includes(kind)) return time === "night" && kind === "rain" ? "rain-night" : kind;
  if (time === "twilight") return "twilight";
  if (time === "night") return kind === "cloudy" ? "cloudy-night" : "clear-night";
  return kind;
};

const mix = (from, to, share) => from.map((channel, index) => Math.round(channel + (to[index] - channel) * share));

export const skyColour = (clouds, isDay) => {
  const share = Math.min(100, Math.max(0, clouds ?? 0)) / 100;
  const [red, green, blue] = isDay ? mix([92, 172, 232], [150, 160, 168], share) : mix([24, 38, 82], [72, 80, 92], share);
  return `rgb(${red} ${green} ${blue})`;
};
