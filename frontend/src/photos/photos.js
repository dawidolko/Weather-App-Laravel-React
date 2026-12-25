/*
 * The photographs of skies, one for each scene of lib/sky.js, all from Wikimedia Commons and made smaller for this site.
 * "at" is the part that stays in view when the frame is narrower than the picture. CREDITS.md repeats the sources.
 */
import clear from "./clear.webp";
import clearNight from "./clear-night.webp";
import cloudy from "./cloudy.webp";
import cloudyNight from "./cloudy-night.webp";
import fog from "./fog.webp";
import partly from "./partly.webp";
import rain from "./rain.webp";
import rainNight from "./rain-night.webp";
import snow from "./snow.webp";
import storm from "./storm.webp";
import twilight from "./twilight.webp";

const FILE = "https://commons.wikimedia.org/wiki/File:";

export default {
  clear: {
    src: clear,
    at: "50% 30%",
    alt: "Blue sky over a sea of cloud below the slopes of the Orotava valley on Tenerife",
    by: "Flocci Nivis",
    licence: "CC BY-SA 4.0",
    page: `${FILE}20250708_Valle_de_la_Orotava.jpg`,
  },
  partly: {
    src: partly,
    at: "50% 40%",
    alt: "Thin white clouds with a trace of rainbow colours in a blue sky over Angoulême",
    by: "JLPC",
    licence: "CC BY-SA 3.0",
    page: `${FILE}Angoul%C3%AAme_Nuages_iridescents_2013.jpg`,
  },
  cloudy: {
    src: cloudy,
    at: "60% 40%",
    alt: "Low grey clouds over a fjord and green fields in eastern Iceland",
    by: "Jakub Hałun",
    licence: "CC BY 4.0",
    page: `${FILE}Berufj%C3%B6r%C3%B0ur,_Eastern_Iceland,_20240718_1020_1938.jpg`,
  },
  rain: {
    src: rain,
    at: "70% 50%",
    alt: "Rain falling on a flat roof in Katowice, with grey blocks of flats behind",
    by: "Mike Peel (www.mikepeel.net)",
    licence: "CC BY-SA 4.0",
    page: `${FILE}At_Katowice_2024_161.jpg`,
  },
  storm: {
    src: storm,
    at: "80% 60%",
    alt: "Lightning striking behind the lights of a town at night",
    by: "Thomas Bresson",
    licence: "CC BY 3.0",
    page: `${FILE}2015-08-07_23-13-18_orage.jpg`,
  },
  snow: {
    src: snow,
    at: "50% 40%",
    alt: "Snow falling on a small tree and a street lamp that are already covered with it",
    by: "Editor at Large",
    licence: "CC BY-SA 2.5",
    page: "https://commons.wikimedia.org/w/index.php?curid=1415644",
  },
  fog: {
    src: fog,
    at: "50% 60%",
    alt: "Morning fog over a pond and pines in the Raganu bog in Latvia",
    by: "Karlis Ustups",
    licence: "CC BY-SA 4.0",
    page: `${FILE}20130519-01(S%C4%93ra_d%C4%AB%C4%B7i_Raganu_purv%C4%81).jpg`,
  },
  twilight: {
    src: twilight,
    at: "60% 40%",
    alt: "Pink clouds after sunset over the sea and a granite rock on La Digue in the Seychelles",
    by: "Giles Laurent",
    licence: "CC BY-SA 4.0",
    page: `${FILE}198_Granite_rock_in_La_Digue_Island_at_sunset_Photo_by_Giles_Laurent.jpg`,
  },
  "clear-night": {
    src: clearNight,
    at: "55% 50%",
    alt: "The Milky Way over snowy mountains and a lit tent at the Amphulaptsa base camp in Nepal",
    by: "Pravin Mishra",
    licence: "CC BY-SA 4.0",
    page: `${FILE}Milky_Way_Galaxy_As_Seen_From_Amphulaptsa_Base_Camp.jpg`,
  },
  "cloudy-night": {
    src: cloudyNight,
    at: "50% 40%",
    alt: "Clouds lit by the moon over the Athabasca Glacier in Canada",
    by: "Fresh.waffles",
    licence: "CC BY-SA 4.0",
    page: `${FILE}Athabasca_Glacier_and_Mt._Athabasca_in_the_Moonlight.jpg`,
  },
  "rain-night": {
    src: rainNight,
    at: "50% 60%",
    alt: "Traffic lights reflected in a wet crossing on a rainy night",
    by: "mirrors are more fun",
    licence: "CC BY-SA 2.0",
    page: `${FILE}54525452215_-_Flickr_-_mirrors_are_more_fun.jpg`,
  },
};
