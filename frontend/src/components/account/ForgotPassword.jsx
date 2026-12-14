import { useState } from "react";
import "./account.css";
import "./login.css";
import "./password-recovery.css";
import "./forgot-password.css";
import LoginBackground from "./LoginBackground";
import LoginLamp from "./LoginLamp";
import ForgotPasswordCharacters from "./ForgotPasswordCharacters";
import { apiFetch } from "../../utils/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ForgotPassword({ onNavigate }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDark, setIsDark] = useState(() => window.localStorage.getItem("insAIght-theme") === "dark");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to process your request. Please try again.");
      }

      setMessage(
        "If an account exists with this email, a password reset link will be sent."
      );
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Unable to reach the server. Please try again later."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={`forgot-password-page auth-page study-login study-recovery${isDark ? " is-dark" : ""}`}>
      <LoginBackground />
      <a className="login-brand" href="/" aria-label="InsAIght home"><span>ins</span><span className="login-brand-ai">AI</span><span>ght</span></a>
      <LoginLamp isOn={!isDark} onToggle={() => setIsDark((current) => {
        const next = !current;
        window.localStorage.setItem("insAIght-theme", next ? "dark" : "light");
        return next;
      })} />
      <div className="recovery-stack">
        <ForgotPasswordCharacters typing={email.length > 0} feedback={loading ? "loading" : message ? "success" : error && email ? "invalid" : ""} isDark={isDark} />
        <section className="auth-panel" aria-labelledby="recovery-heading">
          <div className="recovery-heading-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg></div>
          <h1 id="recovery-heading">Forgot Password?</h1>
          <p className="login-subtitle">Enter your email and we’ll send you a link to reset your password.</p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="recovery-email">
            Email Address
          </label>

          <input
            id="recovery-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
              setMessage("");
            }}
          />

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
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <button className="recovery-back" type="button" onClick={() => onNavigate("/login")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/><path d="M9 12h11"/></svg>
          Back to Login
        </button>
        </section>
      </div>
    </main>
  );
}

export default ForgotPassword;
