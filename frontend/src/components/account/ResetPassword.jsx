
import { useState } from "react";
import "./account.css";
import "./login.css";
import "./password-recovery.css";
import LoginBackground from "./LoginBackground";
import LoginLamp from "./LoginLamp";
import RecoveryCharacters from "./RecoveryCharacters";
import { apiFetch } from "../../utils/api";

function ResetPassword({ onNavigate }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isDark, setIsDark] = useState(() => window.localStorage.getItem("insAIght-theme") === "dark");
  const [characterFeedback, setCharacterFeedback] = useState("");

  const token = new URLSearchParams(
    window.location.search
  ).get("token");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setCharacterFeedback("");

    if (!token) {
      setError("Invalid or missing password reset link.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setCharacterFeedback("mismatch");
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await apiFetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          newPassword: password,
        }),
      });

      if (!response.ok) {
        throw new Error(
          "Unable to reset password. The link may be invalid or expired."
        );
      }

      setPassword("");
      setConfirmPassword("");
      setMessage(
        "Password successfully reset! You can now log in."
      );
      setCharacterFeedback("success");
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
    <main className={`auth-page study-login study-recovery${isDark ? " is-dark" : ""}`}>
      <LoginBackground />
      <a className="login-brand" href="/" aria-label="InsAIght home"><span>ins</span><span className="login-brand-ai">AI</span><span>ght</span></a>
      <LoginLamp isOn={!isDark} onToggle={() => setIsDark((current) => {
        const next = !current;
        window.localStorage.setItem("insAIght-theme", next ? "dark" : "light");
        return next;
      })} />
      <div className="recovery-stack">
        <RecoveryCharacters variant="reset" isDark={isDark} typing={password.length > 0 || confirmPassword.length > 0} feedback={loading ? "loading" : characterFeedback} />
        <section className="auth-panel" aria-labelledby="reset-heading">
          <div className="recovery-heading-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/><path d="M12 14v3"/></svg></div>
          <h1 id="reset-heading">Reset Password</h1>
          <p className="login-subtitle">Choose a new password for your InsAIght account.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="new-password">
            New Password
          </label>

          <div className="recovery-password-field">
          <input
            id="new-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => { setPassword(event.target.value); setError(""); setMessage(""); setCharacterFeedback(""); }}
            required
          />
          <button className="recovery-password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}><PasswordEye visible={showPassword} /></button>
          </div>

          <label htmlFor="confirm-password">
            Confirm Password
          </label>

          <div className="recovery-password-field">
          <input
            id="confirm-password"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(event) => { setConfirmPassword(event.target.value); setError(""); setMessage(""); setCharacterFeedback(""); }}
            required
          />
          <button className="recovery-password-toggle" type="button" aria-label={showConfirmPassword ? "Hide password" : "Show password"} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword((visible) => !visible)}><PasswordEye visible={showConfirmPassword} /></button>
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
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <button className="recovery-back" type="button" onClick={() => onNavigate("/login")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/><path d="M9 12h11"/></svg>Back to Login</button>
        </section>
      </div>
    </main>
  );
}

function PasswordEye({ visible }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible && <path d="m4 4 16 16"/>}</svg>;
}

export default ResetPassword;
