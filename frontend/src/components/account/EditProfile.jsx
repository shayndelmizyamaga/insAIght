
import { useEffect, useState } from "react";
import "./editProfile.css";

function EditProfile({ user, onSaveProfile, onChangePassword }) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await onSaveProfile({
        name: name.trim(),
        email: email.trim(),
      });

      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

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

    if (!onChangePassword) {
      setError("Password changing is not available yet.");
      return;
    }

    setSaving(true);

    try {
      await onChangePassword({
        currentPassword,
        newPassword,
      });

      setSuccess("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setSaving(false);
    }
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
          disabled={saving}
          required
        />

        <label htmlFor="profile-email">Email Address</label>
        <input
          id="profile-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={saving}
          required
        />

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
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
          disabled={saving}
          required
        />

        <label htmlFor="new-password">New Password</label>
        <input
          id="new-password"
          type={showPassword ? "text" : "password"}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          disabled={saving}
          minLength={8}
          required
        />

        <label htmlFor="confirm-password">Confirm New Password</label>
        <input
          id="confirm-password"
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={saving}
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
          disabled={saving || !onChangePassword}
        >
          {saving ? "Saving..." : "Change Password"}
        </button>
      </form>

      {error && <p className="profile-error" role="alert">{error}</p>}
      {success && <p className="profile-success" role="status">{success}</p>}
    </main>
  );
}

export default EditProfile;
