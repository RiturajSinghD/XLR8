import { client } from "./client";

/**
 * Matches xlr8-backend/user-microservice exactly (via the gateway's
 * /user prefix). Public routes: /register, /login, /refresh.
 * Everything else requires the access token.
 */

export async function registerUser({ username, fullName, email, password }) {
  const { data } = await client.post("/user/register", {
    username,
    fullName,
    email,
    password,
  });
  return data.data; // created user (no password/refreshToken)
}

// The backend logs in with EITHER username or email via $or. We send
// the same typed value as both fields so either match works.
export async function loginUser({ identifier, password }) {
  const { data } = await client.post("/user/login", {
    username: identifier,
    email: identifier,
    password,
  });
  return data.data; // { user, accessToken, refreshToken }
}

export async function logoutUser() {
  try {
    await client.post("/user/logout");
  } catch {
    // Logout proceeds client-side regardless of backend result.
  }
}

export async function fetchCurrentUser() {
  const { data } = await client.get("/user/current-user");
  return data.data;
}

// Backend route: PATCH /user/update-account { fullName, email }
export async function updateAccount({ fullName, email }) {
  const { data } = await client.patch("/user/update-account", { fullName, email });
  return data.data;
}

// Backend route: PATCH /user/change-password { oldPassword, newPassword }
export async function changePassword({ oldPassword, newPassword }) {
  const { data } = await client.patch("/user/change-password", {
    oldPassword,
    newPassword,
  });
  return data.data;
}
