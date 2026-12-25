import PropTypes from "prop-types";
import { motion, useInView } from "framer-motion";
import AnimationVariants from "../AnimationVariants/AnimationVariants";
import { useRef } from "react";

const MainBackgroundItem = ({
  item = {
    img: "",
    alt: "Background Image",
    title: "Default Title",
    text: "Default Text",
  },
  currentSlide = 0,
}) => {
  const ref = useRef();
  const isInView = useInView(ref, { once: true });

  return (
    <div
      className="mainBackground__slider"
      style={{ transform: `translateX(-${currentSlide * 100}vw)` }}>
      <div className="mainBackground__img">
        <img className="mainBackground__image" src={item.img} alt={item.alt} loading={item.id === 1 ? "eager" : "lazy"} />
      </div>
      <div className="mainBackground__content" ref={ref}>
        <motion.h1
          variants={AnimationVariants.fadeIn}
          initial="initial"
          animate={isInView ? "animate" : "initial"}
          className="mainBackground__title">
          {item.title}
        </motion.h1>
        <motion.p
          variants={AnimationVariants.fadeIn2}
          initial="initial"
          animate={isInView ? "animate" : "initial"}
          className="mainBackground__text">
          {item.text}
        </motion.p>
      </div>
    </div>
  );
};

MainBackgroundItem.propTypes = {
  item: PropTypes.shape({
    img: PropTypes.string.isRequired,
    alt: PropTypes.string,
    title: PropTypes.string,
    text: PropTypes.string,
  }),
  currentSlide: PropTypes.number,
};

export default MainBackgroundItem;
