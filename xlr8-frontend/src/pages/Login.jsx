import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { extractErrorMessage } from "../api/client";
import TextField from "../components/common/TextField.jsx";
import Button from "../components/common/Button.jsx";
import { SpeedIcon, AlertIcon } from "../components/icons/Icons.jsx";
import "./Auth.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  function validate() {
    const next = {};
    if (!form.identifier.trim()) next.identifier = "Enter your username or email";
    if (!form.password) next.password = "Enter your password";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setLoading(true);
    try {
      await login(form);
      navigate("/", { replace: true });
    } catch (error) {
      setServerError(extractErrorMessage(error, "Couldn't log in. Check your credentials."));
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
          <h1>Ask your documents anything.</h1>
          <p>
            Upload contracts, notes, or reports and chat with them directly.
            XLR8 grounds every answer in the files you give it.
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
          <h2>Welcome back</h2>
          <p className="sub">Log in to continue to your workspace.</p>

          {serverError && (
            <div className="auth-banner" style={{ marginBottom: 16 }}>
              <AlertIcon width={16} height={16} />
              <span>{serverError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <TextField
              label="Username or email"
              placeholder="jane_doe or jane@company.com"
              autoComplete="username"
              value={form.identifier}
              error={errors.identifier}
              onChange={(e) => update("identifier", e.target.value)}
            />
            <TextField
              label="Password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              value={form.password}
              error={errors.password}
              onChange={(e) => update("password", e.target.value)}
            />
            <Button type="submit" size="lg" className="btn-block" loading={loading}>
              Log in
            </Button>
          </form>

          <div className="auth-switch">
            New to XLR8? <Link to="/register">Create an account</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
