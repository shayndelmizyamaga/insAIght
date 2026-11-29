import ch1 from "../../assets/login/ch1.png";
import ch2 from "../../assets/login/ch2.png";
import ch3 from "../../assets/login/ch3.png";
import ch4 from "../../assets/login/ch4.png";

const sets = {
  forgot: [
    { src: ch1, name: "curious" },
    { src: ch4, name: "sleepy" },
  ],
  reset: [
    { src: ch2, name: "observant" },
    { src: ch3, name: "serious" },
  ],
};

const dialogue = {
  forgot: {
    default: ["Forgot something?", "Don't worry, we got you!"],
    typing: ["Is that your email?", "Double-check it!"],
    invalid: ["Hmm, something's off...", "Try again!"],
    loading: ["One moment...", "Almost there!"],
    success: ["Check your inbox!", "You've got this!"],
  },
  reset: {
    default: ["Let's make a new password!", "Make it a strong one!"],
    typing: ["No peeking!", "Your secret is safe."],
    mismatch: ["They don't match!", "Give it another try."],
    loading: ["Almost done!"],
    success: ["You did it!", "Welcome back!"],
  },
};

function RecoveryCharacters({ variant, typing = false, feedback = "", isDark = false }) {
  const state = feedback || (typing ? "typing" : "default");
  const lines = dialogue[variant][state] || dialogue[variant].default;
  return (
    <div className={`recovery-characters recovery-characters-${variant}${typing ? " is-typing" : ""}${feedback ? ` is-${feedback}` : ""}`} aria-hidden="true">
      {sets[variant].map(({ src, name }, index) => (
        <div className={`recovery-character-group recovery-character-group-${index + 1}`} key={name}>
          <div className={`recovery-character recovery-character-${index + 1}`}>
            <img src={src} alt="" draggable="false" />
          </div>
          <div className={`recovery-bubble recovery-bubble-${index + 1}${isDark ? " is-dark" : ""}`} key={`${variant}-${state}-${index}`}>
            <span>{lines[index] || lines[lines.length - 1]}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default RecoveryCharacters;
