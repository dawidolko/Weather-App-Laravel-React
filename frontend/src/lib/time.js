/* Clock and calendar of a place: every time is a Unix time and the offset of the place from UTC in seconds.
   cityOfZone: The largest city of the time zone the device is set to, or Warsaw when the zone names no city. */
const shifted = (time, offset) => new Date((time + offset) * 1000);
const format = (options) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
  return (time, offset) => formatter.format(shifted(time, offset));
};

export const clock = format({ hour: "2-digit", minute: "2-digit" });
export const weekday = format({ weekday: "long" });
export const shortDay = format({ weekday: "short" });
export const dayAndMonth = format({ day: "numeric", month: "long" });
export const shortDate = format({ day: "numeric", month: "short" });

export const hourOf = (time, offset) => shifted(time, offset).getUTCHours();
export const dayNumber = (time, offset) => Math.floor((time + offset) / 86400);

export const dayName = (time, offset, now) => {
  const away = dayNumber(time, offset) - dayNumber(now, offset);
  if (away === 0) return "Today";
  if (away === 1) return "Tomorrow";
  if (away === -1) return "Yesterday";
  return weekday(time, offset);
};

export const span = (seconds) => {
  const minutes = Math.round(seconds / 60);
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

export const cityOfZone = (zone = Intl.DateTimeFormat().resolvedOptions().timeZone) => {
  const parts = (zone ?? "").split("/");
  if (parts.length < 2 || parts[0] === "Etc") return "Warsaw";
  return { Kolkata: "Kolkata", Calcutta: "Kolkata", Saigon: "Ho Chi Minh City" }[parts.at(-1)] ?? parts.at(-1).replaceAll("_", " ");
};
