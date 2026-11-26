import studentWriting from "../../assets/login/student-writing.png";
import studentAnimated from "../../assets/login/student-animate.gif";

function LoginIllustration({ isDark = false }) {
  const colors = isDark
    ? { sky: "#303B40", sun: "#F4EEE8", hill: "#465341", frame: "#96A470", shade: "#3E493C" }
    : { sky: "#C7CFB5", sun: "#E9D99C", hill: "#96A470", frame: "#96A470", shade: "#3C5009" };

  return (
    <div className="login-illustration" aria-hidden="true">
      <svg viewBox="0 0 500 600" fill="none" role="presentation">
        <defs>
          <clipPath id="login-window-clip">
          <path d="M122 326V143a128 128 0 0 1 256 0v183H122Z" />
          </clipPath>
        </defs>
        <g className="login-window-scene" transform="translate(50 -25)" clipPath="url(#login-window-clip)">
          <rect x="118" y="12" width="264" height="320" fill={colors.sky} />
          <path className="login-window-sunbeam" d="M112 38h66l87 288h-92z" />
          {isDark ? (
            <g fill={colors.sun}>
              <path d="M310 61a37 37 0 1 0 35 49 31 31 0 0 1-35-49Z" />
              <path className="login-star login-star-one" d="m255 89 2.5 6 6.5.5-5 4 1.5 6-5.5-3.5-5.5 3.5 1.5-6-5-4 6.5-.5 2.5-6Z" />
              <path className="login-star login-star-two" d="m352 131 2 4.5 5 .5-4 3 1 5-4-2.5-4 2.5 1-5-4-3 5-.5 2-4.5Z" />
              <circle className="login-star login-star-three" cx="275" cy="126" r="2" />
              <circle className="login-star login-star-four" cx="231" cy="141" r="1.8" />
              <path className="login-shooting-star" d="m204 78 17-9" />
            </g>
          ) : (
            <g className="login-clouds" fill={colors.sun} opacity=".72">
              <path className="login-cloud login-cloud-one" d="M151 106c0-7 6-12 13-12 2-10 11-17 21-17 11 0 20 8 21 19 7 1 12 6 12 13h-67Z" />
              <path className="login-cloud login-cloud-two" d="M246 159c0-6 5-10 11-10 2-8 9-13 17-13 9 0 16 6 17 15 6 1 10 5 10 11h-55Z" />
              <path className="login-cloud login-cloud-three" d="M321 92c0-5 4-9 10-9 1-7 8-12 15-12 8 0 14 6 15 13 5 1 8 4 8 8h-48Z" />
            </g>
          )}
          {!isDark && <g className="login-birds" fill="none" stroke={colors.shade} strokeWidth="2.2" strokeLinecap="round"><path d="m0 0q5-5 10 0 5-5 10 0"/><path d="m0 0q4-4 8 0 4-4 8 0"/></g>}
          <path d="M98 284q64-90 132-29 61-78 132-15 40 35 75 15v91H98v-62Z" fill={colors.hill} />
          <path d="M110 306q74-63 151-23 67-40 146-2v65H110v-40Z" fill={colors.shade} opacity=".24" />
          <g className="login-landscape-trees" fill={colors.shade}>
            <path d="M155 262h4v42h-4zM147 268q-9-12 2-19-3-12 8-14 12 3 8 15 10 9 1 18-8 5-19 0Z" />
            <path d="M339 261h4v44h-4zM330 268q-8-11 2-18-2-11 8-14 11 3 8 14 9 8 1 17-8 5-19 1Z" opacity=".78" />
          </g>
          <g className="login-grass" stroke={colors.shade} strokeWidth="2" strokeLinecap="round">
            <path d="M128 315q-7-12-4-20m8 21q0-13 7-20m-3 21q7-12 13-13m183 11q-6-12-3-20m9 21q0-13 7-20m-1 20q7-11 13-13m20 13q-4-10 0-17m6 17q3-11 9-15" />
          </g>
          {!isDark ? (
            <g className="login-butterflies" fill={colors.shade}>
              <g className="login-butterfly butterfly-one"><path className="butterfly-wing butterfly-wing-left" d="M0 0C-15-15-23-5-15 3-8 10-3 6 0 0Z"/><path className="butterfly-wing butterfly-wing-right" d="M0 0C15-15 23-5 15 3 8 10 3 6 0 0Z"/><path d="M-1-2v9" stroke={colors.shade} strokeWidth="1.5"/></g>
              <g className="login-butterfly butterfly-two"><path className="butterfly-wing butterfly-wing-left" d="M0 0C-12-12-19-4-12 3-6 8-2 5 0 0Z"/><path className="butterfly-wing butterfly-wing-right" d="M0 0C12-12 19-4 12 3 6 8 2 5 0 0Z"/><path d="M-1-2v7" stroke={colors.shade} strokeWidth="1.4"/></g>
            </g>
          ) : (
            <g className="login-fireflies"><circle cx="187" cy="258" r="2.4"/><circle cx="306" cy="236" r="1.8"/><circle cx="356" cy="282" r="2"/></g>
          )}
        </g>
        <g className="login-window-frame" transform="translate(50 -25)">
          <path d="M122 326V143a128 128 0 0 1 256 0v183H122Z" stroke={colors.frame} strokeWidth="10" strokeLinejoin="round" />
          <path d="M250 16v310M122 190h256" stroke={colors.frame} strokeWidth="6" />
        </g>
      </svg>
      <div className="login-student">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet={studentWriting} />
          <img className="login-student-pose" src={studentAnimated} alt="" />
        </picture>
      </div>
      <svg className="login-bookshelf-overlay" viewBox="0 0 500 600" aria-hidden="true">
        <g className="room-bookshelf" transform="translate(-80 -155) translate(8 482) scale(1.4) translate(-8 -482)" strokeLinecap="round" strokeLinejoin="round">
          <path className="shelf-outline" d="M8 346h125v12H8zM16 358v112m117-112v112M8 470h125v12H8z" />
          <path className="shelf-book sage" d="M20 303h15v43H20zM22 309h11M22 338h11" />
          <path className="shelf-book cream" d="M39 294h14v52H39zM42 302h8" />
          <path className="shelf-book brown" d="M57 311h18v35H57zM60 317h12" />
          <path className="shelf-book sage" d="M78 299h14v47H78zM81 306h8" />
          <path className="shelf-book cream" d="M96 307h16v39H96zM99 314h10" />
          <path className="shelf-book brown" d="M116 292h15v54h-15zM119 301h9" />
          <path className="plant-pot" d="M101 427h32l-4 41h-24z" />
          <ellipse className="plant-soil" cx="117" cy="429" rx="15" ry="4" />
          <path className="plant-stem" d="M117 427v-46m0 33c-14-1-19-11-17-23 11 1 17 7 17 17m0-7c1-13 8-21 19-22 0 12-7 22-19 25" />
        </g>
      </svg>
    </div>
  );
}

export default LoginIllustration;
