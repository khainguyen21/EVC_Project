"use client";

import { useEffect, useState } from "react";
import styles from "./ScrollToTop.module.css";

const ScrollToTop = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    // Every time the window is scrolled, call the toggleVisibility function
    window.addEventListener("scroll", toggleVisibility);

    // When the component unmounts, remove the event listener, prevents memory leaks
    // The "cleanup" function (the return inside useEffect) runs when the component unmounts.
    return () => {
      window.removeEventListener("scroll", toggleVisibility);
    };
  }, []); // Only run once

  // Function to scroll to the top of the page
  // window.scrollTo is a built-in browser command (not specific to React)
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <button
      type="button"
      // ${}: Anything inside these brackets is treated as code.
      className={`${styles.sign} ${isVisible ? styles.shown : ""}`}
      onClick={scrollToTop}
      aria-label="Scroll to top"
    >
      {/* A highway-sign arrow: a wide head on a thick shaft. */}
      <svg className={styles.arrow} viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 1l9 9.5h-5.5V19h-7v-8.5H1z" fill="currentColor" />
      </svg>
      <span className={styles.word}>Top</span>
    </button>
  );
};

export default ScrollToTop;
