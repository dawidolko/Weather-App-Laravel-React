/* The arithmetic behind the pages: units, clocks of other zones, the colour and scene of the sky and the sentences. */
import assert from "node:assert/strict";
import test from "node:test";
import { cityOfZone, clock, dayName, span } from "../src/lib/time.js";
import { distance, pressure, speed, temp, water, windFrom, windName } from "../src/lib/units.js";
import { rangeSentence, wetSentence, yesterdaySentence } from "../src/lib/outlook.js";
import { sceneOf, skyColour } from "../src/lib/sky.js";
import { niceRange } from "../src/lib/scale.js";

const NOON = Date.UTC(2026, 11, 25, 12) / 1000;
const hours = (list, chance = 80, main = "Rain") =>
  list.map((amount, index) => ({ time: NOON + (index + 1) * 3600, water: amount, chance, main, temp: index }));

test("units", () => {
  assert.equal(temp(-0.4, "metric"), "0°");
  assert.equal(temp(-4.6, "metric"), "−5°");
  assert.equal(temp(0, "us"), "32°");
  assert.equal(speed(10, "metric"), "10 m/s");
  assert.equal(speed(10, "us"), "22 mph");
  assert.equal(water(0, "metric"), "0 mm");
  assert.equal(water(2.34, "metric"), "2.3 mm");
  assert.equal(water(0.1, "us"), "under 0.01 in");
  assert.equal(pressure(1013.25, "us"), "29.92 inHg");
  assert.equal(distance(38820, "metric"), "39 km");
  assert.equal(windFrom(350), "north");
  assert.equal(windFrom(225), "south-west");
  assert.equal(windName(0.2), "calm");
  assert.equal(windName(40), "hurricane force");
});

test("time of the place", () => {
  assert.equal(clock(NOON, 19800), "17:30");
  assert.equal(dayName(NOON + 86400, 0, NOON), "Tomorrow");
  assert.equal(dayName(NOON + 3 * 86400, 0, NOON), "Monday");
  assert.equal(dayName(NOON, 13 * 3600, NOON - 7200), "Tomorrow");
  assert.equal(span(29000), "8 h 3 min");
  assert.equal(cityOfZone("Europe/Warsaw"), "Warsaw");
  assert.equal(cityOfZone("America/New_York"), "New York");
  assert.equal(cityOfZone("America/Argentina/Buenos_Aires"), "Buenos Aires");
  assert.equal(cityOfZone("UTC"), "Warsaw");
});

test("rain in words", () => {
  const say = (list, chance, main) => wetSentence(hours(list, chance, main), NOON, 0, "metric");
  assert.equal(say(Array(24).fill(0)), "No rain or snow in the next 24 hours.");
  assert.equal(say(Array(24).fill(0.5), 20), "No rain or snow in the next 24 hours.");
  assert.equal(say([0, 0, 1, 1.5, 0, 0, 0]), "Rain from about 14:00 to 16:00, 2.5 mm in all.");
  assert.equal(say([1, 1, 0, 0, 0]), "Rain until about 14:00, 2.0 mm more.");
  assert.equal(say([1, 0, 1, 0, 0]), "Rain until about 15:00, 2.0 mm more.");
  assert.equal(say(Array(24).fill(1), 90, "Snow"), "Snow on and off for the next 24 hours, about 24 mm in all.");
  assert.equal(say([...Array(14).fill(0), 1, 1, 0, 0]), "Rain from about 02:00 to 04:00 tomorrow, 2.0 mm in all.");
  assert.equal(wetSentence([], NOON, 0, "metric"), "");
});

test("temperature in words", () => {
  assert.equal(rangeSentence(hours(Array(30).fill(0)), NOON, "metric"), "Temperatures from 0° to 23°.");
  assert.equal(yesterdaySentence(4, 6.2, "metric"), "2° colder than yesterday at this time.");
  assert.equal(yesterdaySentence(4, 4.3, "metric"), "About the same as yesterday at this time.");
  assert.equal(yesterdaySentence(4, null, "metric"), "");
});

test("the scene follows the weather and the sun", () => {
  const sunrise = NOON - 4 * 3600;
  const sunset = NOON + 4 * 3600;
  assert.equal(sceneOf("01d", NOON, sunrise, sunset), "clear");
  assert.equal(sceneOf("04d", NOON, sunrise, sunset), "cloudy");
  assert.equal(sceneOf("02d", sunset - 600, sunrise, sunset), "twilight");
  assert.equal(sceneOf("10n", NOON + 9 * 3600, sunrise, sunset), "rain-night");
  assert.equal(sceneOf("13n", NOON + 9 * 3600, sunrise, sunset), "snow");
  assert.equal(sceneOf("01n", NOON, null, null), "clear-night");
  assert.equal(skyColour(0, true), "rgb(92 172 232)");
  assert.equal(skyColour(null, false), "rgb(24 38 82)");
});

test("round axes", () => {
  assert.deepEqual(niceRange(3.2, 11.8, 5), { low: 2, high: 12, ticks: [2, 4, 6, 8, 10, 12] });
  assert.deepEqual(niceRange(4, 4, 5), { low: 4, high: 5, ticks: [4, 5] });
});
