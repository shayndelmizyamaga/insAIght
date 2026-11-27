import { useState, useEffect, useRef } from "react";
import fullHeader from "../../assets/dashboard/header-full.webp";
import "./Header.css";

function Header({ isDashboard = false }) {

  const [manualCollapse, setManualCollapse] = useState(false);
  const [scrollCollapse, setScrollCollapse] = useState(false);
  const bannerRef = useRef(null);
  const leftEyeRef = useRef(null);
  const rightEyeRef = useRef(null);

  // Reset when changing pages
  useEffect(() => {
    setManualCollapse(false);
    setScrollCollapse(false);
  }, [isDashboard]);

  // Automatic collapse when scrolling
  useEffect(() => {
    if (!isDashboard) return;

    const handleScroll = () => {
      const scrollY = window.scrollY;

      if (scrollY > 30) {
        setScrollCollapse(true);
      } else if (scrollY < 10) {
        setScrollCollapse(false);
      }
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isDashboard]);

  // Determine header state
  const isCollapsed =
    !isDashboard || manualCollapse || scrollCollapse;

  // Manual expand or collapse
  const handleToggle = () => {
    if (isCollapsed) {
      setManualCollapse(false);
      setScrollCollapse(false);
    } else {
      setManualCollapse(true);
    }
  };

    // Cat eye tracking
    useEffect(() => {
    const handleMouseMove = (event) => {
        const svg = bannerRef.current;

        if (!svg) return;

        const matrix = svg.getScreenCTM();

        if (!matrix) return;

        const point = svg.createSVGPoint();

        point.x = event.clientX;
        point.y = event.clientY;

        const cursor = point.matrixTransform(matrix.inverse());

        const moveEye = (eye, centerX, centerY) => {
            if (!eye.current) return;

            const dx = cursor.x - centerX;
            const dy = cursor.y - centerY;

            const angle = Math.atan2(dy, dx);
            const distance = Math.min(Math.hypot(dx, dy), 100) / 100;

            const moveX = Math.cos(angle) * 6 * distance;
            const moveY = Math.sin(angle) * (dy > 0 ? 8 : 2) * distance;

            eye.current.setAttribute(
                "transform",
                `translate(${moveX}, ${moveY})`
            );
        };

        moveEye(leftEyeRef, 1065, 100);
        moveEye(rightEyeRef, 1150, 100);
    };

    window.addEventListener("pointermove", handleMouseMove);

    return () => {
        window.removeEventListener("pointermove", handleMouseMove);
    };
    }, []);

  return (
    <header
      className={`study-header ${isCollapsed ? "collapsed" : ""}`}
    >
        <svg
        ref={bannerRef}
        className="header-image"
        viewBox="0 0 2611 402"
        preserveAspectRatio="xMidYMin slice"
        aria-hidden="true"
        >
        <image
            href={fullHeader}
            width="2611"
            height="402"
        />

        {/* Left pupil */}
        <g ref={leftEyeRef} className="cat-pupil">
            <ellipse
            cx="1065"
            cy="100"
            rx="8"
            ry="10"
            fill="#25291A"
            />
        </g>

        {/* Right pupil */}
        <g ref={rightEyeRef} className="cat-pupil">
            <ellipse
            cx="1150"
            cy="100"
            rx="8"
            ry="10"
            fill="#25291A"
            />
        </g>
        </svg>

      {isDashboard && (
        <button
          type="button"
          className="header-toggle"
          onClick={handleToggle}
          aria-expanded={!isCollapsed}
          aria-label={
            isCollapsed ? "Expand header" : "Collapse header"
          }
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 15 6-6 6 6" />
          </svg>
        </button>
      )}
    </header>
  );
}

export default Header;