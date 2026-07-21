import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { extractErrorMessage } from "../api/client";
import TextField from "../components/common/TextField.jsx";
import Button from "../components/common/Button.jsx";
import { SpeedIcon, AlertIcon, CheckIcon } from "../components/icons/Icons.jsx";
import "./Auth.css";

const initialForm = { fullName: "", username: "", email: "", password: "", confirmPassword: "" };

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  function validate() {
    const next = {};
    if (!form.fullName.trim()) next.fullName = "Required";
    if (!form.username.trim()) next.username = "Required";
    else if (!/^[a-zA-Z0-9_.]{3,20}$/.test(form.username))
      next.username = "3-20 chars: letters, numbers, _ or .";
    if (!form.email.trim()) next.email = "Required";
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email";
    if (!form.password) next.password = "Required";
    else if (form.password.length < 8) next.password = "At least 8 characters";
    if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords don't match";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setLoading(true);
    try {
      await register(form);
      setSuccess(true);
      setTimeout(() => navigate("/login", { replace: true }), 1400);
    } catch (error) {
      setServerError(extractErrorMessage(error, "Couldn't create your account."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-content">
          <span className="auth-hero-tag">
            <SpeedIcon width={14} height={14} /> Document intelligence
          </span>
          <h1>Your files, one conversation away.</h1>
          <p>
            Create a workspace, upload what matters, and get answers pulled
            straight from your own documents — no guesswork, no hallucination.
          </p>
        </div>
        <div className="auth-hero-footer">xlr8 // retrieval-augmented workspace</div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-logo">
            <span className="mark">
              <SpeedIcon width={16} height={16} />
            </span>
            XLR8
          </div>
          <h2>Create your account</h2>
          <p className="sub">Takes less than a minute.</p>

          {serverError && (
            <div className="auth-banner" style={{ marginBottom: 16 }}>
              <AlertIcon width={16} height={16} />
              <span>{serverError}</span>
            </div>
          )}
          {success && (
            <div
              className="auth-banner"
              style={{ marginBottom: 16, background: "rgba(61, 220, 132, 0.12)", color: "var(--success)" }}
            >
              <CheckIcon width={16} height={16} />
              <span>Account created — redirecting to login…</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <TextField
              label="Full name"
              placeholder="Jane Doe"
              autoComplete="name"
              value={form.fullName}
              error={errors.fullName}
              onChange={(e) => update("fullName", e.target.value)}
            />
            <div className="auth-form-row">
              <TextField
                label="Username"
                placeholder="jane_doe"
                autoComplete="username"
                value={form.username}
                error={errors.username}
                onChange={(e) => update("username", e.target.value)}
              />
              <TextField
                label="Email"
                type="email"
                placeholder="jane@company.com"
                autoComplete="email"
                value={form.email}
                error={errors.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </div>
            <div className="auth-form-row">
              <TextField
                label="Password"
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                value={form.password}
                error={errors.password}
                onChange={(e) => update("password", e.target.value)}
              />
              <TextField
                label="Confirm password"
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                value={form.confirmPassword}
                error={errors.confirmPassword}
                onChange={(e) => update("confirmPassword", e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" className="btn-block" loading={loading}>
              Create account
            </Button>
          </form>

          <div className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
