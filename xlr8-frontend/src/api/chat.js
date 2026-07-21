import { client, baseURL, extractErrorMessage } from "./client";

/**
 * Matches xlr8-backend/chat-microservice (via the gateway's /chat
 * prefix):
 *   POST   /chat                 { title? }        -> create chat
 *   GET    /chat                                    -> list chats
 *   GET    /chat/:chatId                             -> single chat
 *   POST   /chat/:chatId/ask     { content }        -> SSE stream
 *   PATCH  /chat/:chatId         { title }          -> rename
 *   DELETE /chat/:chatId                             -> delete
 *
 * Message history comes from the message-microservice's
 * GET /message/:chatId?limit=&page= route. The gateway source has a
 * comment saying "don't use this from the frontend" (it was meant to
 * stay internal to the chat service), but no other route currently
 * exposes chat history, so the dashboard uses it read-only to
 * repopulate a chat you switch back to. If you build a dedicated
 * /chat/:chatId/messages passthrough later, swap it in here.
 */

export async function createChat(title) {
  const { data } = await client.post("/chat", title ? { title } : {});
  return data.data;
}

export async function fetchChats() {
  const { data } = await client.get("/chat");
  return data.data ?? [];
}

export async function fetchChatMessages(chatId, { page = 1, limit = 20 } = {}) {
  try {
    const { data } = await client.get(`/message/${chatId}`, {
      params: { page, limit },
    });
    return data.data ?? [];
  } catch (error) {
    // The message service returns 404 when a chat has no messages
    // yet — that's a normal "empty chat", not a real error.
    if (error?.response?.status === 404) return [];
    throw error;
  }
}

export async function renameChat(chatId, title) {
  const { data } = await client.patch(`/chat/${chatId}`, { title });
  return data.data;
}

export async function deleteChat(chatId) {
  await client.delete(`/chat/${chatId}`);
}

/**
 * Streams a reply token-by-token from POST /chat/:chatId/ask.
 * EventSource can't send a POST body, so we drive the SSE stream by
 * hand off fetch()'s ReadableStream and parse `data: {...}\n\n` frames.
 *
 * callbacks: { onToken(text), onDone(fullText), onError(message) }
 * Returns an AbortController the caller can use to cancel the stream.
 */
export function askChatStream(chatId, content, { onToken, onDone, onError }) {
  const controller = new AbortController();

  (async () => {
    try {
      const token = localStorage.getItem("xlr8_access_token");
      const res = await fetch(`${baseURL}/chat/${chatId}/ask`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ content }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        throw new Error(text || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE frames are separated by a blank line.
        const frames = buffer.split("\n\n");
        buffer = frames.pop(); // last chunk may be incomplete

        for (const frame of frames) {
          const line = frame.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;

          let parsed;
          try {
            parsed = JSON.parse(payload);
          } catch {
            continue;
          }

          if (parsed.token) {
            fullText += parsed.token;
            onToken?.(parsed.token);
          }
          if (parsed.done) {
            onDone?.(fullText);
            return;
          }
        }
      }
      onDone?.(fullText);
    } catch (error) {
      if (error?.name === "AbortError") return;
      onError?.(extractErrorMessage(error, "The assistant couldn't respond. Please try again."));
    }
  })();

  return controller;
}
