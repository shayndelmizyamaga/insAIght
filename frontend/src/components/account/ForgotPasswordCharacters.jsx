import ch1 from "../../assets/login/ch1.png";
import ch4 from "../../assets/login/ch4.png";

const dialogue = {
  default: ["Forgot something?", "Don't worry, we got you!"],
  typing: ["Is that your email?", "Double-check it!"],
  invalid: ["Hmm, something's off...", "Try again!"],
  loading: ["One moment...", "Almost there!"],
  success: ["Check your inbox!", "You've got this!"],
};

function ForgotPasswordCharacters({ typing = false, feedback = "", isDark = false }) {
  const state = feedback || (typing ? "typing" : "default");
  const lines = dialogue[state] || dialogue.default;

  return (
    <div className={`fp-characters${typing ? " fp-is-typing" : ""}${feedback ? ` fp-is-${feedback}` : ""}`} aria-hidden="true">
      <div className="fp-character-group fp-character-group-ch1">
        <img className="fp-character fp-character-ch1" src={ch1} alt="" draggable="false" />
      </div>
      <div className="fp-character-group fp-character-group-ch4">
        <img className="fp-character fp-character-ch4" src={ch4} alt="" draggable="false" />
      </div>
      <div className="fp-bubbles">
        <div className={`fp-bubble fp-bubble-ch1${isDark ? " fp-dark" : ""}`}><span>{lines[0]}</span></div>
        <div className={`fp-bubble fp-bubble-ch4${isDark ? " fp-dark" : ""}`}><span>{lines[1]}</span></div>
      </div>
    </div>
  );
}

export default ForgotPasswordCharacters;
