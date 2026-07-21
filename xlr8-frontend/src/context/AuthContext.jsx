import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  loginUser,
  registerUser,
  logoutUser,
  updateAccount,
  changePassword,
} from "../api/auth";
import { clearSession } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("xlr8_user")) || null;
    } catch {
      return null;
    }
  });
  const [initializing, setInitializing] = useState(false);

  function persistSession({ user, accessToken, refreshToken }) {
    localStorage.setItem("xlr8_user", JSON.stringify(user));
    if (accessToken) localStorage.setItem("xlr8_access_token", accessToken);
    if (refreshToken) localStorage.setItem("xlr8_refresh_token", refreshToken);
    setUser(user);
  }

  async function login({ identifier, password }) {
    const result = await loginUser({ identifier, password });
    persistSession(result);
    return result.user;
  }

  async function register({ username, fullName, email, password }) {
    return registerUser({ username, fullName, email, password });
  }

  async function logout() {
    await logoutUser();
    clearSession();
    setUser(null);
  }

  async function saveAccountDetails({ fullName, email }) {
    const updated = await updateAccount({ fullName, email });
    localStorage.setItem("xlr8_user", JSON.stringify(updated));
    setUser(updated);
    return updated;
  }

  async function savePassword({ oldPassword, newPassword }) {
    return changePassword({ oldPassword, newPassword });
  }

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      initializing,
      login,
      register,
      logout,
      saveAccountDetails,
      savePassword,
    }),
    [user, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
