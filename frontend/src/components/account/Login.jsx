
import { useEffect, useRef, useState } from "react";
import "./account.css";
import "./login.css";
import LoginIllustration from "./LoginIllustration";
import LoginLamp from "./LoginLamp";
import LoginCharacters from "./LoginCharacters";
import LoginBackground from "./LoginBackground";
import { apiFetch } from "../../utils/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login({ onNavigate, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(() => {
    const registrationMessage = window.sessionStorage.getItem("insAIght-registration-message");
    if (registrationMessage) {
      window.sessionStorage.removeItem("insAIght-registration-message");
    }
    return registrationMessage || "";
  });
  const [loading, setLoading] = useState(false);
  const [isDark, setIsDark] = useState(() => window.localStorage.getItem("insAIght-theme") === "dark");
  const [characterFeedback, setCharacterFeedback] = useState("");
  const loginPageRef = useRef(null);

  useEffect(() => {
    const page = loginPageRef.current;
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
    let inactivityTimer;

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
      window.clearTimeout(inactivityTimer);
      if (isDark) {
        inactivityTimer = window.setTimeout(() => {
          targetOpacity = 0;
          schedule();
        }, 1800);
      }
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
      window.clearTimeout(inactivityTimer);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [isDark]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setCharacterFeedback("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Please enter a valid email address.");
      setCharacterFeedback("invalid-email");
      return;
    }

    setLoading(true);

    try {
      const response = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data?.error || `Login failed (HTTP ${response.status}).`
        );
      }

      setPassword("");
      setCharacterFeedback("success");
      onLogin({
        userId: data?.userId,
        name: data?.name || "Student",
        email: data?.email || email.trim(),
      });
    } catch (err) {
      setCharacterFeedback("failed-login");
      setError(
              err instanceof TypeError
                ? "Unable to reach the server. Check that the backend is running and try again."
                : err.message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main ref={loginPageRef} className={`auth-page study-login${isDark ? " is-dark" : ""}`}>
      <LoginBackground />
      <a className="login-brand" href="/" aria-label="InsAIght home"><span>ins</span><span className="login-brand-ai">AI</span><span>ght</span></a>
      <LoginLamp isOn={!isDark} onToggle={() => setIsDark((current) => {
        const next = !current;
        window.localStorage.setItem("insAIght-theme", next ? "dark" : "light");
        return next;
      })} />
      <LoginIllustration isDark={isDark} />
      <div className="login-card-stack">
        <LoginCharacters emailLength={email.length} passwordLength={password.length} isDark={isDark} feedback={characterFeedback} />
        <section className="auth-panel" aria-labelledby="login-heading">
          <div className="login-panel-content">
        <h1 id="login-heading">Welcome!</h1>
        <p className="login-subtitle">
          A little learning goes a long way.
        </p>

        <form onSubmit={handleSubmit} noValidate>
 
          {/* Email Address */}
          <label htmlFor="login-email">
            Email
          </label>

          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
              setMessage("");
            }}
          />

              {/* Password */}
          <label htmlFor="login-password">
            Password
          </label>

          <div className="login-password-field">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
                setMessage("");
              }}
            />
            <button
              className="login-password-toggle"
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {showPassword && <path d="m4 4 16 16" />}
              </svg>
            </button>
          </div>

          {/* Forgot Password Navigation */}
          <div className="auth-forgot-password">
            <button
              className="auth-link"
              type="button"
              onClick={() => onNavigate("/forgot-password")}
            >
              Forgot password?
            </button>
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
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="login-register-prompt">
          Don't have an account?{" "}
          <button
            className="auth-link"
            type="button"
            onClick={() => onNavigate("/register")}
          >
            Register
          </button>
        </p>
          </div>
        </section>
      </div>
    </main>
  );
}

async function readResponse(response) {
  const contentType =
    response.headers.get("content-type") || "";

  if (
    !contentType.includes("application/json") &&
    !contentType.includes("+json")
  ) {
    return null;
  }

  return await response.json();
}

export default Login;
