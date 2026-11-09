import { useState } from "react";
import "./account.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Registration({ onNavigate }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError("Please fill in all fields.");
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

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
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

      setMessage("Registration successful! You can now log in.");

      setFullName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");

    } catch (err) {
      setError(err instanceof TypeError
        ? "Unable to reach the server. Check that the backend is running and try again."
        : err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const update = (setter) => (event) => {
    setter(event.target.value);
    setError("");
    setMessage("");
  };

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <h1>Registration</h1>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={update(setFullName)}
          />

          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={update(setEmail)}
          />

          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={update(setPassword)}
          />

          <label htmlFor="confirm-password">Confirm password</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={update(setConfirmPassword)}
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
            {loading ? "Registering..." : "Register"}
          </button>
        </form>

        <p>
          Already have an account?{" "}
          <button
            className="auth-link"
            type="button"
            onClick={() => onNavigate("login")}
          >
            Login
          </button>
        </p>
      </section>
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
