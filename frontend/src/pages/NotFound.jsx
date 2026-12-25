/* An address that leads nowhere. */
import { Link } from "react-router-dom";
import Sky from "../components/Sky";
import useTitle from "../lib/title";

export default function NotFound() {
  useTitle("Page not found");
  return (
    <div className="page wrap">
      <div className="invite">
        <div>
          <h1>There is no page here</h1>
          <p className="lead">The address may be old or mistyped.</p>
          <p>
            <Link className="button button--main" to="/">
              Show the weather
            </Link>
          </p>
        </div>
        <Sky scene="fog" className="photo aside" />
      </div>
    </div>
  );
}
