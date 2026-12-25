/*
 * Where the numbers come from and how to read them. It took the place of the old pages "About", "FAQ" and "Blog", and
 * says only what the code does: check it here when the cache, the limits or the service change.
 */
import { DEMO } from "../api";
import useTitle from "../lib/title";

/* eslint-disable react/prop-types */
const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

const Part = ({ id, title, children }) => (
  <section id={id} className="part">
    <h2>{title}</h2>
    <div>{children}</div>
  </section>
);
/* eslint-enable react/prop-types */

export default function About() {
  useTitle("About the data");

  return (
    <div className="page wrap">
      <h1>About the data</h1>
      <p className="lead">Where the numbers come from, how old they are and what they mean.</p>

      <Part title="Who makes the forecast">
        <p>
          <Out href="https://open-meteo.com/">Open-Meteo</Out>, a free service that combines the models of national weather services. This site asks it for the
          weather and draws the answer; it computes no forecast of its own. The data is under the licence{" "}
          <Out href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Out>. The places come from <Out href="https://www.geonames.org/">GeoNames</Out>.
        </p>
      </Part>
      <Part title="How old it can be">
        <p>
          The time under the weather is the time of the reading, in the zone of the city. An answer is kept for half an hour and then asked for again. When no
          fresh answer comes, the page shows the last one of the past twelve hours and says so.
        </p>
      </Part>
      <Part title="Rain, chance and millimetres">
        <p>
          A bar is the water of the hour before it: the bar at 15:00 fell between 14:00 and 15:00. One millimetre is one litre on a square metre. Snow is
          counted as the water it melts to. The percentage is how likely any rain is in that hour, not how strong it will be.
        </p>
        <p>
          The sentence at the top speaks of rain only when at least 0.1 mm is expected and the chance is 40% or more, so weaker signs show in the drawing alone.
        </p>
      </Part>
      <Part title="Wind">
        <p>
          The arrows point where the wind blows to; the words say where it comes from. The speed is the average ten metres above the ground, and the gusts are
          the strongest moments of the hour.
        </p>
      </Part>
      <Part title="Which city comes first">
        <p>
          The one you looked at last on this device. On the first visit it is the city your time zone is named after, because that needs no question about where
          you are. &ldquo;Where I am&rdquo; asks the browser for your position.
        </p>
      </Part>
      <Part title="Your position">
        <p>
          It is asked for only after you press the button. It is rounded to about a kilometre and sent to Open-Meteo without your address, by this server. It is
          saved nowhere, and after a reload the page has forgotten it.
        </p>
      </Part>
      <Part title="Saved cities and their history">
        <p>
          Saving a city keeps its readings from two days before that moment on. A new one is added when somebody opens the city or its history, at most once in
          half an hour, so there can be gaps, and the line is broken where nothing was read for more than seven hours. One account holds up to ten cities.
        </p>
      </Part>
      {DEMO && (
        <Part id="demo" title="This is a demo">
          <p>
            Guest accounts take no name, address or password, and all of them are deleted every night. To stay within the free use of Open-Meteo, the number of
            requests per day is limited, for the whole site and for one network. The number a network has used is kept for a day under a scrambled form of its
            address.
          </p>
        </Part>
      )}
      <Part title="How it is built">
        <p>
          A Laravel application talks to the weather service, keeps the readings and answers the pages, which are drawn by React. The code is open on{" "}
          <Out href="https://github.com/dawidolko/Weather-App-Laravel-React">GitHub</Out>.
        </p>
      </Part>
    </div>
  );
}
