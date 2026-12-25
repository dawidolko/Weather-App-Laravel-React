/*
 * The forecast in plain sentences, worked out from the hours the service gives. The water of an hour is what falls in
 * the sixty minutes before it, so rain that shows at 15:00 begins at about 14:00.
 */
import { clock, dayName } from "./time.js";
import { temp, water } from "./units.js";

const DAY = 24;
const isWet = (hour) => hour.water >= 0.1 && (hour.chance === null || hour.chance >= 40);
const nameOf = (hours) => {
  const snowy = hours.filter((hour) => hour.main === "Snow").length;
  if (snowy === 0) return "Rain";
  return snowy === hours.length ? "Snow" : "Rain and snow";
};

export function wetSentence(allHours, now, offset, units) {
  const step = allHours.length > 1 ? allHours[1].time - allHours[0].time : 3600;
  const hours = allHours.filter((hour) => hour.time > now && hour.time <= now + DAY * 3600);
  const first = hours.findIndex(isWet);
  if (hours.length === 0) return "";
  if (first === -1) return "No rain or snow in the next 24 hours.";

  let last = first;
  while (last + 1 < hours.length && (isWet(hours[last + 1]) || (hours[last + 2] && isWet(hours[last + 2])))) last += 1;
  const spell = hours.slice(first, last + 1);
  const amount = water(
    spell.reduce((sum, hour) => sum + hour.water, 0),
    units,
  );
  const at = (time) => (dayName(time, offset, now) === "Today" ? clock(time, offset) : `${clock(time, offset)} tomorrow`);
  const name = nameOf(spell.filter(isWet));
  const begins = hours[first].time - step;

  if (begins <= now) {
    return last === hours.length - 1
      ? `${name} on and off for the next 24 hours, about ${amount} in all.`
      : `${name} until about ${at(hours[last].time)}, ${amount} more.`;
  }
  return last === hours.length - 1
    ? `${name} from about ${at(begins)}, ${amount} by this time tomorrow.`
    : `${name} from about ${dayName(begins, offset, now) === dayName(hours[last].time, offset, now) ? clock(begins, offset) : at(begins)} to ${at(hours[last].time)}, ${amount} in all.`;
}

export function rangeSentence(allHours, now, units) {
  const temps = allHours.filter((hour) => hour.time > now && hour.time <= now + DAY * 3600).map((hour) => hour.temp);
  if (temps.length === 0) return "";
  const low = temp(Math.min(...temps), units);
  const high = temp(Math.max(...temps), units);
  return low === high ? `The temperature stays around ${low}.` : `Temperatures from ${low} to ${high}.`;
}

export function yesterdaySentence(current, yesterday, units) {
  if (yesterday === null || yesterday === undefined) return "";
  const change = Math.round((current - yesterday) * (units === "us" ? 1.8 : 1));
  if (change === 0) return "About the same as yesterday at this time.";
  return `${Math.abs(change)}\u00b0 ${change > 0 ? "warmer" : "colder"} than yesterday at this time.`;
}
