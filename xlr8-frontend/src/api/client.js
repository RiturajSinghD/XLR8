import axios from "axios";

// The API Gateway root — routes are mounted at /user, /chat, /upload,
// /message directly (no /api prefix). See .env.example.
const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export const client = axios.create({
  baseURL,
  // The gateway issues httpOnly cookies on login. We send credentials
  // so that works once CORS on the gateway is configured with a
  // specific origin + credentials:true (the default `cors()` call in
  // app.js does NOT allow that yet — see README "Backend notes").
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// Belt-and-suspenders: verifyJWT accepts either the cookie OR a
// Bearer header, so we also attach the access token returned in the
// login response body. This works even before CORS credentials are
// configured on the backend.
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("xlr8_access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing = null;

async function tryRefresh() {
  const refreshToken = localStorage.getItem("xlr8_refresh_token");
  if (!refreshToken) return null;
  const { data } = await axios.post(
    `${baseURL}/user/refresh`,
    { refreshToken },
    { withCredentials: true }
  );
  const newAccess = data?.data?.accessToken;
  const newRefresh = data?.data?.refreshToken;
  if (newAccess) localStorage.setItem("xlr8_access_token", newAccess);
  if (newRefresh) localStorage.setItem("xlr8_refresh_token", newRefresh);
  return newAccess;
}

function clearSession() {
  localStorage.removeItem("xlr8_access_token");
  localStorage.removeItem("xlr8_refresh_token");
  localStorage.removeItem("xlr8_user");
}

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error?.config;
    if (error?.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      try {
        refreshing = refreshing || tryRefresh();
        const newToken = await refreshing;
        refreshing = null;
        if (newToken) {
          original.headers.Authorization = `Bearer ${newToken}`;
          return client(original);
        }
      } catch {
        refreshing = null;
      }
      clearSession();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Pulls a readable message out of the backend's ApiError/ApiResponse shape.
export function extractErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  return data?.message || error?.message || fallback;
}

export { baseURL, clearSession };
