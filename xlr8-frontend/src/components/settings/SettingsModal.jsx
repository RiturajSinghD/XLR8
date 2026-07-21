import { useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { extractErrorMessage } from "../../api/client";
import TextField from "../common/TextField.jsx";
import Button from "../common/Button.jsx";
import { CloseIcon, CheckIcon, AlertIcon } from "../icons/Icons.jsx";
import useClickOutside from "../../hooks/useClickOutside.js";
import "./SettingsModal.css";

export default function SettingsModal({ onClose }) {
  const { user, saveAccountDetails, savePassword } = useAuth();
  const [tab, setTab] = useState("profile");
  const panelRef = useRef(null);
  useClickOutside(panelRef, onClose);

  return (
    <div className="modal-overlay">
      <div className="modal-panel" ref={panelRef}>
        <div className="modal-header">
          <h3>Account settings</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close settings">
            <CloseIcon width={16} height={16} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            className={`modal-tab ${tab === "profile" ? "modal-tab-active" : ""}`}
            onClick={() => setTab("profile")}
          >
            Profile
          </button>
          <button
            className={`modal-tab ${tab === "password" ? "modal-tab-active" : ""}`}
            onClick={() => setTab("password")}
          >
            Password
          </button>
        </div>

        <div className="modal-body">
          {tab === "profile" ? (
            <ProfileForm user={user} onSave={saveAccountDetails} />
          ) : (
            <PasswordForm onSave={savePassword} />
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileForm({ user, onSave }) {
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);
    try {
      await onSave({ fullName, email });
      setSuccess(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't update your profile."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="modal-form" onSubmit={handleSubmit}>
      <TextField label="Username" value={user?.username || ""} disabled readOnly hint="Username can't be changed." />
      <TextField label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

      {error && (
        <div className="modal-banner modal-banner-error">
          <AlertIcon width={14} height={14} /> <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="modal-banner modal-banner-success">
          <CheckIcon width={14} height={14} /> <span>Profile updated.</span>
        </div>
      )}

      <Button type="submit" loading={loading} className="btn-block">
        Save changes
      </Button>
    </form>
  );
}

function PasswordForm({ onSave }) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords don't match.");
      return;
    }
    setLoading(true);
    try {
      await onSave({ oldPassword, newPassword });
      setSuccess(true);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't change your password."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="modal-form" onSubmit={handleSubmit}>
      <TextField
        label="Current password"
        type="password"
        value={oldPassword}
        onChange={(e) => setOldPassword(e.target.value)}
        autoComplete="current-password"
      />
      <TextField
        label="New password"
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        autoComplete="new-password"
      />
      <TextField
        label="Confirm new password"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        autoComplete="new-password"
      />

      {error && (
        <div className="modal-banner modal-banner-error">
          <AlertIcon width={14} height={14} /> <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="modal-banner modal-banner-success">
          <CheckIcon width={14} height={14} /> <span>Password changed.</span>
        </div>
      )}

      <Button type="submit" loading={loading} className="btn-block">
        Update password
      </Button>
    </form>
  );
}
