import "./Map.scss";

const Map = () => {
  return (
    <div className="map">
      <iframe
        className="map__frame"
        src="https://www.openstreetmap.org/export/embed.html?bbox=21.93%2C50.00%2C22.07%2C50.08&amp;layer=mapnik"
        width="600"
        height="450"
        allowFullScreen=""
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        title="Map of Rzeszów"></iframe>
    </div>
  );
};

export default Map;
