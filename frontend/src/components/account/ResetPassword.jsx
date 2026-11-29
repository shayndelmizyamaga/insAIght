
import { useState } from "react";
import "./account.css";
import { apiFetch } from "../../utils/api";

function ResetPassword({ onNavigate }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const token = new URLSearchParams(
    window.location.search
  ).get("token");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("Invalid or missing password reset link.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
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
    <main className="auth-page">
      <section className="auth-panel">
        <h1>Reset Password</h1>

        <p>Enter your new password below.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="new-password">
            New Password
          </label>

          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <label htmlFor="confirm-password">
            Confirm Password
          </label>

          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) =>
              setConfirmPassword(event.target.value)
            }
            required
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
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p>
          <button
            className="auth-link"
            type="button"
            onClick={() => onNavigate("login")}
          >
            Back to Login
          </button>
        </p>
      </section>
    </main>
  );
}

export default ResetPassword;