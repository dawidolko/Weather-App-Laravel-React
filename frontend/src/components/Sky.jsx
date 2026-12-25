/* A photograph of a sky with its author and licence. It says that the picture was taken elsewhere, so nobody reads it as a camera. */
import PropTypes from "prop-types";
import photos from "../photos/photos";

export default function Sky({ scene, className, note }) {
  const photo = photos[scene];
  if (!photo) return null;

  return (
    <figure className={className}>
      <img key={photo.src} src={photo.src} alt={photo.alt} width="1400" height="1000" style={{ objectPosition: photo.at }} />
      <figcaption>
        {note}{" "}
        <a href={photo.page} target="_blank" rel="noreferrer">
          Photo: {photo.by}, {photo.licence}
        </a>
      </figcaption>
    </figure>
  );
}

Sky.propTypes = { scene: PropTypes.string.isRequired, className: PropTypes.string.isRequired, note: PropTypes.string };
