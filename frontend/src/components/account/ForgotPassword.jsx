import { useState } from "react";
import "./account.css";
import { apiFetch } from "../../utils/api";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ForgotPassword({ onNavigate }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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
    <main className="auth-page">
      <section className="auth-panel">
        <h1>Forgot Password</h1>

        <p>
          Enter your registered email address to receive
          a password reset link.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="recovery-email">
            Email Address
          </label>

          <input
            id="recovery-email"
            type="email"
            autoComplete="email"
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

        <p>
          Remembered your password?{" "}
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

export default ForgotPassword;