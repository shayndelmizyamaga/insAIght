import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ch1 from "../../assets/login/ch1.png";
import ch2 from "../../assets/login/ch2.png";
import ch3 from "../../assets/login/ch3.png";
import ch4 from "../../assets/login/ch4.png";

const characterData = [
  { name: "curious", label: "Curious character", src: ch1, lines: ["Oh, you're here!", "Ready to learn something new?"] },
  { name: "observant", label: "Observant character", src: ch2, lines: ["I see you're getting ready!", "Double-check your email!"] },
  { name: "serious", label: "Serious character", src: ch3, lines: ["Don't worry, I'm not looking.", "Focus. You've got this."] },
  { name: "sleepy", label: "Sleepy character", src: ch4, lines: ["Is it study time already?", "Five more minutes..."] },
];

function LoginCharacters({ emailLength, passwordLength, isDark, feedback, registration = false, nameLength = 0, confirmationLength = 0, passwordsMatch = false }) {
  const [speech, setSpeech] = useState(null);
  const [animation, setAnimation] = useState("");
  const [sleeping, setSleeping] = useState(false);
  const [bubblePosition, setBubblePosition] = useState(null);
  const timers = useRef(new Set());
  const bubbleTimer = useRef(null);
  const characterRefs = useRef([]);
  const wasVisible = useRef([false, false, false, false]);
  const dialogIndexes = useRef([0, 0, 0, 0]);
  const sleepyClicks = useRef(0);
  const inactivityTimer = useRef(null);
  const lastTheme = useRef(isDark);

  const later = (fn, delay) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      fn();
    }, delay);
    timers.current.add(timer);
    return timer;
  };

  const speak = (index, text) => {
    if (bubbleTimer.current) {
      window.clearTimeout(bubbleTimer.current);
      timers.current.delete(bubbleTimer.current);
    }
    setSpeech({ index, text });
    bubbleTimer.current = later(() => {
      setSpeech((current) => current?.index === index && current?.text === text ? null : current);
      bubbleTimer.current = null;
    }, 3000);
  };

  const react = (index, movement, line) => {
    setAnimation({ index, movement });
    later(() => setAnimation(""), 1100);
    if (line) speak(index, line);
  };

  const wake = () => {
    setSleeping(false);
    if (inactivityTimer.current) {
      window.clearTimeout(inactivityTimer.current);
      timers.current.delete(inactivityTimer.current);
    }
    inactivityTimer.current = later(() => {
      setSleeping(true);
      if (isVisible(3)) speak(3, "Five more minutes...");
    }, 6500);
  };

  useEffect(() => {
    const reset = () => wake();
    inactivityTimer.current = later(() => {
      setSleeping(true);
      if (isVisible(3)) speak(3, "Five more minutes...");
    }, 6500);
    window.addEventListener("pointerdown", reset, { passive: true });
    window.addEventListener("keydown", reset);
    const activeTimers = timers.current;
    return () => {
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
      activeTimers.forEach(window.clearTimeout);
      activeTimers.clear();
      bubbleTimer.current = null;
    };
    // This listener is installed once; wake uses refs and stable browser APIs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (lastTheme.current === isDark) return;
    lastTheme.current = isDark;
    const timer = window.setTimeout(() => {
      if (isDark) {
        if (emailLength >= 5) react(1, "nod", "Time to focus.");
        if (passwordLength > 0) react(2, "tilt");
        if (passwordLength >= 5) react(3, "sleepy-move");
        react(0, "tilt", "Oh! Night study session?");
      } else {
        if (passwordLength > 0) react(3, "wake");
        else speak(0, "Good morning!");
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDark]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => {
      if (feedback === "invalid-email" && emailLength >= 5) speak(1, "Hmm... check your email again.");
      if (feedback === "failed-login" && passwordLength > 0) speak(2, "Try again. You can do it!");
      if (feedback === "success") {
        characterData.forEach((_, index) => {
          if (isVisible(index)) react(index, "celebrate");
        });
      }
      if (registration && feedback === "password-mismatch" && confirmationLength > 0) react(2, "wiggle", "Oops! Those passwords don't match yet.");
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback]);

  useEffect(() => {
    let revealTimer;
    const activeTimers = timers.current;
    const visibilityState = wasVisible.current;
    const visible = registration
      ? [true, nameLength > 0, passwordLength > 0, passwordsMatch]
      : [true, emailLength >= 5, passwordLength > 0, passwordLength >= 5];
    visible.forEach((nowVisible, index) => {
      if (nowVisible && !wasVisible.current[index]) {
        if (index === 0 && !registration) revealTimer = later(() => {
          revealTimer = null;
          speak(0, "Oh, you're here!");
        }, 450);
        if (index === 0 && registration) speak(0, "A new study buddy? Yay!");
        if (index === 1) speak(1, registration ? "Nice to meet you!" : "Double-check your email!");
        if (index === 2) speak(2, registration ? "Make it strong. No shortcuts!" : "Don't worry, I'm not looking.");
        if (index === 3) speak(3, registration ? "Finally! Can we nap now?" : "Is it study time already?");
      }
      wasVisible.current[index] = nowVisible;
    });
    return () => {
      if (revealTimer) {
        window.clearTimeout(revealTimer);
        activeTimers.delete(revealTimer);
        visibilityState[0] = false;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailLength >= 5, passwordLength > 0, passwordLength >= 5, registration, nameLength > 0, confirmationLength > 0, passwordsMatch]);

  useEffect(() => {
    if (!speech) return undefined;
    const placeBubble = () => {
      const rect = characterRefs.current[speech.index]?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(170, window.innerWidth - 24);
      const probe = document.createElement("span");
      probe.className = `login-character-bubble${isDark ? " is-dark" : ""}`;
      probe.textContent = speech.text;
      Object.assign(probe.style, { position: "fixed", left: "-10000px", top: "0", width: `${width}px`, visibility: "hidden" });
      document.body.appendChild(probe);
      const height = probe.getBoundingClientRect().height;
      probe.remove();
      const gap = 12;
      const leftSide = speech.index === 0 || speech.index === 2;
      const preferred = {
        left: leftSide ? rect.left - width - gap : rect.right + gap,
        top: rect.top + rect.height / 2 - height / 2,
        arrow: leftSide ? "right" : "left",
      };
      const candidates = [preferred];
      if (window.innerWidth <= 1100) {
        candidates.push(
          { left: rect.left + rect.width / 2 - width / 2, top: rect.top - height - gap, arrow: "bottom" },
          { left: rect.left + rect.width / 2 - width / 2, top: rect.bottom + gap, arrow: "top" },
        );
      }
      const obstacles = [".login-card-stack", ".login-illustration", ".login-lamp"]
        .map((selector) => document.querySelector(selector)?.getBoundingClientRect())
        .filter(Boolean);
      const fits = ({ left, top }) => left >= 12 && top >= 12 && left + width <= window.innerWidth - 12 && top + height <= window.innerHeight - 12;
      const clear = ({ left, top }) => !obstacles.some((obstacle) => left < obstacle.right && left + width > obstacle.left && top < obstacle.bottom && top + height > obstacle.top);
      const chosen = candidates.find((candidate) => fits(candidate) && clear(candidate))
        || candidates.find(fits)
        || candidates[0];
      const left = Math.max(12, Math.min(chosen.left, window.innerWidth - width - 12));
      const top = Math.max(12, Math.min(chosen.top, window.innerHeight - height - 12));
      setBubblePosition({ left, top, width, arrow: chosen.arrow });
    };
    placeBubble();
    window.addEventListener("resize", placeBubble);
    window.addEventListener("scroll", placeBubble, true);
    return () => {
      window.removeEventListener("resize", placeBubble);
      window.removeEventListener("scroll", placeBubble, true);
    };
  }, [speech, isDark]);

  function isVisible(index) {
    if (registration) return index === 0 || (index === 1 && nameLength > 0) || (index === 2 && passwordLength > 0) || (index === 3 && passwordsMatch);
    return index === 0 || (index === 1 && emailLength >= 5) || (index === 2 && passwordLength > 0) || (index === 3 && passwordLength >= 5);
  }

  const activate = (index) => {
    wake();
    if (index === 3) {
      sleepyClicks.current += 1;
      if (sleepyClicks.current === 4) {
        sleepyClicks.current = 0;
        react(3, "wiggle", "Okay, okay! I'll study now!");
        return;
      }
    } else {
      sleepyClicks.current = 0;
    }
    const lines = registration
      ? ["A new study buddy? Yay!", "Nice to meet you!", "Make it strong. No shortcuts!", "Finally! Can we nap now?"]
      : characterData[index].lines;
    const lineIndex = dialogIndexes.current[index];
    dialogIndexes.current[index] = (lineIndex + 1) % lines.length;
    speak(index, lines[lineIndex]);
  };

  return (
    <div className="login-characters" aria-label={registration ? "Interactive registration characters" : "Interactive login characters"}>
      {characterData.map(({ name, label, src }, index) => {
        const visible = isVisible(index);
        return (
          <div className={`login-character-wrap login-character-wrap-${name}${visible ? " is-visible" : ""}`} key={name}>
            <button
              ref={(element) => { characterRefs.current[index] = element; }}
              className={`login-character login-character-${name}${animation?.index === index ? ` is-${animation.movement}` : ""}${name === "sleepy" && sleeping ? " is-sleeping" : ""}`}
              type="button"
              aria-label={label}
              tabIndex={visible ? 0 : -1}
              onClick={() => activate(index)}
              onPointerEnter={wake}
            >
              <img src={src} alt="" draggable="false" />
            </button>
          </div>
        );
      })}
      {speech && isVisible(speech.index) && bubblePosition && createPortal(
        <span className={`login-character-bubble arrow-${bubblePosition.arrow}${isDark ? " is-dark" : ""}`} role="status" style={{ left: bubblePosition.left, top: bubblePosition.top, width: bubblePosition.width }}>{speech.text}</span>,
        document.body
      )}
    </div>
  );
}

export default LoginCharacters;
