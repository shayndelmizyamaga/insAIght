
import { useEffect, useState } from "react";
import { apiFetch } from "../../utils/api";
import "./editProfile.css";

function EditProfile({ user, onProfileLoaded }) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingProfile(true);
    setError("");
    setName("");
    setEmail("");

    apiFetch("/api/users/me")
      .then(async (response) => {
        if (!response.ok) {
          let message = `Unable to load profile (HTTP ${response.status}).`;
          try {
            const body = await response.json();
            message = body.error || body.message || message;
          } catch { /* use the HTTP status message */ }
          throw new Error(message);
        }
        return response.json();
      })
      .then((profile) => {
        if (!active) return;
        setName(profile.name || "");
        setEmail(profile.email || "");
        onProfileLoaded?.(profile);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load profile.");
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => { active = false; };
  }, [onProfileLoaded]);

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
  }, [user]);

  // UPDATE NAME AND EMAIL
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    setError("Profile updates are not available yet.");
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    setError("Password changing is not available yet.");
  };

  return (
    <main className="edit-profile">
      <header className="edit-profile-header">
        <h1>Edit Profile</h1>
        <p>Manage your personal information.</p>
      </header>

      {/* PROFILE INFORMATION */}
      <form className="edit-profile-form" onSubmit={handleSubmit}>
        <h2>Personal Information</h2>

        <label htmlFor="profile-name">Full Name</label>
        <input
          id="profile-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={loadingProfile}
          required
        />

        <label htmlFor="profile-email">Email Address</label>
        <input
          id="profile-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loadingProfile}
          required
        />

        <button type="submit" disabled>
          {loadingProfile ? "Loading..." : "Save Changes"}
        </button>
      </form>

      {/* PASSWORD SECTION */}
      <form
        className="edit-profile-form password-form"
        onSubmit={handleChangePassword}
      >
        <h2>Change Password</h2>

        <label htmlFor="current-password">Current Password</label>
        <input
          id="current-password"
          type={showPassword ? "text" : "password"}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          disabled={loadingProfile}
          required
        />

        <label htmlFor="new-password">New Password</label>
        <input
          id="new-password"
          type={showPassword ? "text" : "password"}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          disabled={loadingProfile}
          minLength={8}
          required
        />

        <label htmlFor="confirm-password">Confirm New Password</label>
        <input
          id="confirm-password"
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={loadingProfile}
          required
        />

        <label className="show-password-label">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          Show Passwords
        </label>

        <button
          type="submit"
          disabled
        >
          Change Password
        </button>
      </form>

      {error && <p className="profile-error" role="alert">{error}</p>}
    </main>
  );
}

export default EditProfile;
