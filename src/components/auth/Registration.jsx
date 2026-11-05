import { useState } from "react";
import "./auth.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Registration({ onNavigate }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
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

    setError("");
    setMessage("Backend authentication is not yet connected.");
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
          <input id="register-name" type="text" autoComplete="name" value={fullName} onChange={update(setFullName)} />

          <label htmlFor="register-email">Email</label>
          <input id="register-email" type="email" autoComplete="email" value={email} onChange={update(setEmail)} />

          <label htmlFor="register-password">Password</label>
          <input id="register-password" type="password" autoComplete="new-password" value={password} onChange={update(setPassword)} />

          <label htmlFor="confirm-password">Confirm password</label>
          <input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={update(setConfirmPassword)} />

          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-message" role="status">{message}</p>}
          <button type="submit">Register</button>
        </form>
        <p>Already have an account? <button className="auth-link" type="button" onClick={() => onNavigate("login")}>Login</button></p>
      </section>
    </main>
  );
}

export default Registration;
