import { client } from "./client";

/**
 * Matches xlr8-backend/upload-microservice (via the gateway's /upload
 * prefix). IMPORTANT — as of the current backend:
 *   POST   /upload/doc        (multipart, field name "docs" + "title")
 *   GET    /upload/:docId
 *   DELETE /upload/:docId
 *
 * There is currently NO "list my documents" endpoint and NO "rename"
 * endpoint on the backend. Rather than hide the features you asked
 * for, this file:
 *   - keeps a local, per-user registry of uploaded docs in
 *     localStorage (populated as you upload, so refreshing the app
 *     doesn't lose the sidebar list)
 *   - lets rename update that local registry immediately
 *   - calls the real backend for upload and delete
 *
 * See README.md -> "Closing two backend gaps" for the exact Express
 * code to add a real list + rename endpoint, after which you can
 * delete the localStorage registry and call the API directly.
 */

function registryKey(userId) {
  return `xlr8_docs_${userId || "anon"}`;
}

function readRegistry(userId) {
  try {
    return JSON.parse(localStorage.getItem(registryKey(userId))) || [];
  } catch {
    return [];
  }
}

function writeRegistry(userId, docs) {
  localStorage.setItem(registryKey(userId), JSON.stringify(docs));
}

export function listLocalDocuments(userId) {
  return readRegistry(userId);
}

export async function uploadDocument({ file, title, userId, onProgress }) {
  const form = new FormData();
  form.append("docs", file);
  form.append("title", title || file.name);

  const { data } = await client.post("/upload/doc", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (evt) => {
      if (onProgress && evt.total) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    },
  });

  const doc = data.data; // { _id, title, ownerId, docfile: { url, public_id }, createdAt }
  const registry = readRegistry(userId);
  registry.unshift(doc);
  writeRegistry(userId, registry);
  return doc;
}

export async function deleteDocument(docId, userId) {
  await client.delete(`/upload/${docId}`);
  const registry = readRegistry(userId).filter((d) => d._id !== docId);
  writeRegistry(userId, registry);
}

// Local-only until the backend gets a PATCH /upload/:docId route.
export function renameDocumentLocal(docId, newTitle, userId) {
  const registry = readRegistry(userId).map((d) =>
    d._id === docId ? { ...d, title: newTitle } : d
  );
  writeRegistry(userId, registry);
  return registry.find((d) => d._id === docId);
}
