import { useState } from "react";

function LoginLamp({ isOn, onToggle }) {
  const [swinging, setSwinging] = useState(false);
  const handleClick = () => {
    setSwinging(false);
    requestAnimationFrame(() => setSwinging(true));
    onToggle();
  };
  return (
    <button
      className={`login-lamp${isOn ? " is-on" : " is-off"}${swinging ? " is-swinging" : ""}`}
      type="button"
      onClick={handleClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleClick();
        }
      }}
      aria-label={`Turn ${isOn ? "off" : "on"} the room light`}
      aria-pressed={isOn}
    >
      <svg viewBox="0 0 140 210" role="img" aria-hidden="true">
        <defs>
          <radialGradient id="lamp-glow" cx="50%" cy="0%" r="100%">
            <stop offset="0%" stopColor="#F7D98A" stopOpacity=".42" />
            <stop offset="100%" stopColor="#F7D98A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse className="lamp-glow" cx="70" cy="147" rx="66" ry="55" fill="url(#lamp-glow)" />
        <g className="lamp-swing" onAnimationEnd={() => setSwinging(false)}>
          <path className="lamp-wire" d="M70 0v55" />
          <path className="lamp-shade" d="M38 55h64l18 34H20l18-34Z" />
          <path className="lamp-rim" d="M20 89h100" />
          <path className="lamp-bulb" d="M60 90v11q0 10 10 10t10-10V90" />
          <path className="lamp-cord" d="M70 89v38" />
          <circle className="lamp-cord-end" cx="70" cy="130" r="4" />
        </g>
      </svg>
    </button>
  );
}

export default LoginLamp;
