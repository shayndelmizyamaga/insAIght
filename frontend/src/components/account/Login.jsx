
import { useState } from "react";
import "./account.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login({ onNavigate, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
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
      onLogin({
        name: data?.name || "Student",
        email: data?.email || email.trim(),
      });
    } catch (err) {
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
    <main className="auth-page">
      <section className="auth-panel">
        <h1>Login</h1>

        <form onSubmit={handleSubmit} noValidate>
 
          {/* Email Address */}
          <label htmlFor="login-email">
            Email
          </label>

          <input
            id="login-email"
            type="email"
            autoComplete="email"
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

          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError("");
              setMessage("");
            }}
          />

          {/* Forgot Password Navigation */}
          <div className="auth-forgot-password">
            <button
              className="auth-link"
              type="button"
              onClick={() => onNavigate("forgot-password")}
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

        <p>
          Don't have an account?{" "}
          <button
            className="auth-link"
            type="button"
            onClick={() => onNavigate("register")}
          >
            Register
          </button>
        </p>
      </section>
    </main>
  );
}

  async function readResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json") && !contentType.includes("+json")) {
    const contentType =
      response.headers.get("content-type") || "";

    if (
      !contentType.includes("application/json") &&
      !contentType.includes("+json")
    ) {
      return null;
    }
  }
}

export default Login;
