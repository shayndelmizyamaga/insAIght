function LoginBackground() {
  return (
    <div className="login-background" aria-hidden="true">
      <div className="login-ambient-light" />
      <div className="login-cursor-glow" />
      <svg className="login-room-decor" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
        <path className="room-floor" d="M0 744H1440V900H0z" />
        <path className="room-floor-line" d="M0 744.5h1440" />

        <g className="room-clock" strokeLinecap="round" strokeLinejoin="round">
          <circle className="clock-face" cx="1198" cy="226" r="42" />
          <path className="clock-tick" d="M1198 191v5m0 60v5m35-35h-5m-60 0h-5" />
          <path className="clock-hand clock-hand-hour" d="M1198 226v-21" />
          <path className="clock-hand clock-hand-minute" d="M1198 226l17 8" />
          <circle className="clock-pin" cx="1198" cy="226" r="3" />
        </g>
        <g className="room-dust">
          <circle cx="364" cy="204" r="2"/><circle cx="425" cy="281" r="1.5"/>
          <circle cx="517" cy="171" r="1.8"/><circle cx="965" cy="328" r="1.6"/>
          <circle cx="1080" cy="414" r="2"/><circle cx="367" cy="517" r="1.4"/>
        </g>
      </svg>
    </div>
  );
}

export default LoginBackground;
