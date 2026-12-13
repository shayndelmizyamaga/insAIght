import { useEffect, useRef, useState } from "react";
import "./account.css";
import "./login.css";
import "./registration.css";
import LoginIllustration from "./LoginIllustration";
import LoginLamp from "./LoginLamp";
import LoginCharacters from "./LoginCharacters";
import LoginBackground from "./LoginBackground";
import { apiFetch } from "../../utils/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Registration({ onNavigate }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  const [isDark, setIsDark] = useState(() => window.localStorage.getItem("insAIght-theme") === "dark");
  const [characterFeedback, setCharacterFeedback] = useState("");
  const registrationPageRef = useRef(null);

  useEffect(() => {
    const page = registrationPageRef.current;
    if (!page) return undefined;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touchDevice = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    if (motionPreference.matches || touchDevice) return undefined;

    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let opacity = 0;
    let targetOpacity = 0;

    const animate = () => {
      x += (targetX - x) * 0.11;
      y += (targetY - y) * 0.11;
      opacity += (targetOpacity - opacity) * 0.055;
      page.style.setProperty("--cursor-glow-x", `${x}px`);
      page.style.setProperty("--cursor-glow-y", `${y}px`);
      page.style.setProperty("--cursor-glow-opacity", opacity.toFixed(3));
      if (Math.abs(targetX - x) > 0.2 || Math.abs(targetY - y) > 0.2 || Math.abs(targetOpacity - opacity) > 0.005) {
        frame = window.requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(animate);
    };
    const onPointerMove = (event) => {
      const bounds = page.getBoundingClientRect();
      targetX = event.clientX - bounds.left;
      targetY = event.clientY - bounds.top;
      targetOpacity = 1;
      schedule();
    };
    const onPointerLeave = () => {
      targetOpacity = 0;
      schedule();
    };

    page.addEventListener("pointermove", onPointerMove, { passive: true });
    page.addEventListener("pointerleave", onPointerLeave, { passive: true });
    return () => {
      page.removeEventListener("pointermove", onPointerMove);
      page.removeEventListener("pointerleave", onPointerLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const toggleTheme = () => setIsDark((current) => {
    const next = !current;
    window.localStorage.setItem("insAIght-theme", next ? "dark" : "light");
    return next;
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setError("");
    setMessage("");
    setCharacterFeedback("");

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must be 72 UTF-8 bytes or fewer.");
      return;
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const response = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          password: password,
        }),
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(data?.error || `Registration failed (HTTP ${response.status}).`);
      }

      window.sessionStorage.setItem(
        "insAIght-registration-message",
        "Account created successfully! Please log in."
      );
      onNavigate("/login");

    } catch (err) {
      setError(err instanceof TypeError
        ? "Unable to reach the server. Check that the backend is running and try again."
        : err.message || "Registration failed. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const update = (setter) => (event) => {
    setter(event.target.value);
    setError("");
    setMessage("");
    setCharacterFeedback("");
  };

  const passwordsMatch = Boolean(password && confirmPassword && password === confirmPassword);

  const passwordToggle = (visible, setVisible, label) => (
    <button className="login-password-toggle" type="button" aria-label={`${visible ? "Hide" : "Show"} ${label}`} aria-pressed={visible} onClick={() => setVisible((current) => !current)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{visible && <path d="m4 4 16 16" />}
      </svg>
    </button>
  );

  return (
    <main ref={registrationPageRef} className={`auth-page study-login study-registration${isDark ? " is-dark" : ""}`}>
      <LoginBackground />
      <a className="login-brand" href="/" aria-label="InsAIght home"><span>ins</span><span className="login-brand-ai">AI</span><span>ght</span></a>
      <LoginLamp isOn={!isDark} onToggle={toggleTheme} />
      <LoginIllustration isDark={isDark} />
      <div className="login-card-stack registration-card-stack">
        <LoginCharacters registration nameLength={fullName.length} passwordLength={password.length} confirmationLength={confirmPassword.length} passwordsMatch={passwordsMatch} isDark={isDark} feedback={characterFeedback} />
        <section className="auth-panel registration-panel" aria-labelledby="register-heading">
          <div className="login-panel-content">
        <h1 id="register-heading">Join us!</h1>
        <p className="login-subtitle">Your smarter study journey starts here.</p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Enter your full name"
            value={fullName}
            onChange={update(setFullName)}
          />

          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={update(setEmail)}
          />

          <label htmlFor="register-password">Password</label>
          <div className="login-password-field">
            <input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Create a password" value={password} onChange={update(setPassword)} />
            {passwordToggle(showPassword, setShowPassword, "password")}
          </div>

          <label htmlFor="confirm-password">Confirm password</label>
          <div className="login-password-field">
            <input id="confirm-password" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Confirm your password" value={confirmPassword} onChange={update(setConfirmPassword)} onBlur={() => {
              if (confirmPassword && confirmPassword !== password) setCharacterFeedback("password-mismatch");
            }} />
            {passwordToggle(showConfirmPassword, setShowConfirmPassword, "confirm password")}
          </div>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
        </form>

        <p className="login-register-prompt">
          Already have an account?{" "}
          <button
            className="auth-link"
            type="button"
            onClick={() => onNavigate("login")}
          >
            Login
          </button>
        </p>
          </div>
        </section>
      </div>
    </main>
  );
}

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json") && !contentType.includes("+json")) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}

export default Registration;
