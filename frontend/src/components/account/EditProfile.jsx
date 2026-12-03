
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../../utils/api";
import "./editProfile.css";

function EditProfile({ user, onProfileLoaded }) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordTouched, setPasswordTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [success, setSuccess] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const submissionInProgress = useRef(false);
  const passwordSubmissionInProgress = useRef(false);
  const savedProfile = useRef({ name: "", email: "" });

  useEffect(() => {
    let active = true;
    setLoadingProfile(true);
    setProfileError("");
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
        savedProfile.current = {
          name: profile.name || "",
          email: profile.email || "",
        };
        setProfileLoaded(true);
        onProfileLoaded?.(profile);
      })
      .catch((err) => {
        if (active) setProfileError(err.message || "Unable to load profile.");
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => { active = false; };
  }, [onProfileLoaded]);

  // UPDATE NAME AND EMAIL
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!profileLoaded || submissionInProgress.current) return;
    if (!hasProfileChanges) return;
    setProfileError("");
    setSuccess("");

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedName || !normalizedEmail) {
      setProfileError("Name and email are required.");
      return;
    }
    if (normalizedName.length > 255 || normalizedEmail.length > 255) {
      setProfileError("Name and email must be 255 characters or fewer.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setProfileError("Enter a valid email address.");
      return;
    }
    submissionInProgress.current = true;
    setSaving(true);
    try {
      const response = await apiFetch("/api/users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: normalizedName, email: normalizedEmail }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || body.message || `Unable to save profile (HTTP ${response.status}).`);
      const savedName = body.name || "";
      const savedEmail = body.email || "";
      setName(savedName);
      setEmail(savedEmail);
      savedProfile.current = { name: savedName, email: savedEmail };
      onProfileLoaded?.(body);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setProfileError(err.message || "Unable to save profile.");
    } finally {
      submissionInProgress.current = false;
      setSaving(false);
    }
  };

  const hasProfileChanges =
    name.trim() !== savedProfile.current.name.trim() ||
    email.trim().toLowerCase() !== savedProfile.current.email.trim().toLowerCase();

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordSubmissionInProgress.current) return;
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(newPassword).length > 72) {
      setPasswordError("New password must be 72 UTF-8 bytes or fewer.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("New password must be different from the current password.");
      return;
    }
    passwordSubmissionInProgress.current = true;
    setChangingPassword(true);
    try {
      const response = await apiFetch("/api/users/me/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || body.message || `Unable to change password (HTTP ${response.status}).`);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess(body.message || "Password changed successfully.");
    } catch (err) {
      setPasswordError(err.message || "Unable to change password.");
    } finally {
      passwordSubmissionInProgress.current = false;
      setChangingPassword(false);
    }
  };

  const passwordFormValid = Boolean(currentPassword && newPassword && confirmPassword &&
    newPassword === confirmPassword && newPassword.length >= 8 &&
    new TextEncoder().encode(newPassword).length <= 72 && newPassword !== currentPassword &&
    profileLoaded && !loadingProfile);

  const passwordValidation = {
    length: newPassword.length > 0 && newPassword.length < 8
      ? "New password must be at least 8 characters." : "",
    bytes: new TextEncoder().encode(newPassword).length > 72
      ? "New password must be 72 UTF-8 bytes or fewer." : "",
    match: confirmPassword.length > 0 && newPassword !== confirmPassword
      ? "New passwords do not match." : "",
    same: newPassword.length > 0 && currentPassword.length > 0 && newPassword === currentPassword
      ? "New password must be different from the current password." : "",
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
          onChange={(e) => {
            setName(e.target.value);
            setProfileError("");
            setSuccess("");
          }}
          disabled={loadingProfile || saving}
          required
        />

        <label htmlFor="profile-email">Email Address</label>
        <input
          id="profile-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setProfileError("");
            setSuccess("");
          }}
          disabled={loadingProfile || saving}
          required
        />

        <button type="submit" disabled={!profileLoaded || loadingProfile || saving || !hasProfileChanges}>
          {loadingProfile ? "Loading..." : saving ? "Saving..." : "Save Changes"}
        </button>
        {profileError && <p className="profile-feedback profile-error" role="alert">{profileError}</p>}
        {success && <p className="profile-feedback profile-success" role="status"><span aria-hidden="true">✓</span>{success}</p>}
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
          onChange={(e) => { setCurrentPassword(e.target.value); setPasswordTouched((t) => ({ ...t, current: true })); setPasswordError(""); setPasswordSuccess(""); }}
          disabled={loadingProfile || changingPassword}
          autoComplete="current-password"
          required
        />

        <label htmlFor="new-password">New Password</label>
        <input
          id="new-password"
          type={showPassword ? "text" : "password"}
          value={newPassword}
          onChange={(e) => { setNewPassword(e.target.value); setPasswordTouched((t) => ({ ...t, new: true })); setPasswordError(""); setPasswordSuccess(""); }}
          disabled={loadingProfile || changingPassword}
          autoComplete="new-password"
          minLength={8}
          required
        />
        {passwordTouched.new && passwordValidation.length && <p className="password-validation" role="status">{passwordValidation.length}</p>}
        {passwordTouched.new && passwordValidation.bytes && <p className="password-validation" role="status">{passwordValidation.bytes}</p>}
        {passwordTouched.new && passwordTouched.current && passwordValidation.same && <p className="password-validation" role="status">{passwordValidation.same}</p>}

        <label htmlFor="confirm-password">Confirm New Password</label>
        <input
          id="confirm-password"
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          onChange={(e) => { setConfirmPassword(e.target.value); setPasswordTouched((t) => ({ ...t, confirm: true })); setPasswordError(""); setPasswordSuccess(""); }}
          disabled={loadingProfile || changingPassword}
          autoComplete="new-password"
          required
        />
        {passwordTouched.confirm && passwordValidation.match && <p className="password-validation" role="status">{passwordValidation.match}</p>}

        <label className="show-password-label">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            disabled={loadingProfile || changingPassword}
          />
          Show Passwords
        </label>

        <button
          type="submit"
          disabled={loadingProfile || changingPassword || !passwordFormValid}
        >
          {changingPassword ? "Changing..." : "Change Password"}
        </button>
        {passwordError && <p className="profile-feedback profile-error" role="alert">{passwordError}</p>}
        {passwordSuccess && <p className="profile-feedback profile-success" role="status"><span aria-hidden="true">✓</span>{passwordSuccess}</p>}
      </form>

    </main>
  );
}

export default EditProfile;
