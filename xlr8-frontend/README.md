# XLR8 — Frontend

A React + Vite frontend for the [XLR8](https://github.com/RiturajSinghD/XLR8) RAG backend
(API Gateway + user/chat/message/upload microservices).

## Stack

- React 18 + Vite
- react-router-dom for routing
- axios for REST calls, native `fetch` + `ReadableStream` for the SSE chat stream
- Plain CSS (design tokens in `src/index.css`) — no UI framework, no icon library

## Getting started

```bash
npm install
cp .env.example .env      # point VITE_API_BASE_URL at your gateway
npm run dev
```

By default the app talks to `http://localhost:3000` — the API Gateway's root, since
its routes are mounted directly at `/user`, `/chat`, `/upload`, `/message` (no `/api`
prefix). Update `.env` if your gateway runs elsewhere.

Run the gateway and the four microservices (user, chat, message, upload) per the
backend repo's own instructions before starting the frontend.

## Folder structure

```
src/
  api/            axios client + one file per backend service (auth, chat, documents)
  context/        AuthContext — session state, login/register/logout
  components/
    icons/        dependency-free inline SVG icon set
    common/       Button, TextField, Spinner
    layout/       Sidebar, ChatHistoryList, DocumentList, DocumentItem
    chat/         ChatWindow, MessageBubble, ChatInput, TypingIndicator, EmptyState
    settings/     SettingsModal (change name/email/password)
  pages/          Login, Register, Dashboard
  hooks/          useClickOutside
```

## How auth works here

`user-microservice` issues JWTs as **httpOnly cookies** *and* returns the same
`accessToken` / `refreshToken` in the JSON body. Cross-origin httpOnly cookies only
work once the gateway's CORS is configured with a specific origin and
`credentials: true` (right now `app.use(cors())` in `api-gateway/src/app.js` uses
the wildcard default, which cannot carry credentials). So this frontend does both:

- sends `withCredentials: true` (works automatically once you tighten CORS), and
- stores the returned `accessToken` / `refreshToken` in `localStorage` and attaches
  `Authorization: Bearer <token>` on every request (works today, regardless of CORS).

`verifyJWT` in the gateway accepts either the cookie or the header, so nothing needs
to change on the backend for the app to work as-is. On a `401`, the app calls
`POST /user/refresh` once with the stored refresh token before giving up and
redirecting to `/login`.

## Chat streaming

`POST /chat/:chatId/ask` streams Server-Sent Events (`data: {"token": "..."}`,
then `data: {"done": true}`). `EventSource` can't send a POST body, so
`src/api/chat.js` drives the stream by hand with `fetch()` + `ReadableStream`,
parsing SSE frames as they arrive and feeding tokens into the UI as they're typed
by the model — no canned/demo conversation anywhere, every reply is live.

## Closing two backend gaps

The upload service currently exposes only:

```
POST   /upload/doc        (multipart: field "docs" + "title")
GET    /upload/:docId
DELETE /upload/:docId
```

There's no route to **list a user's documents** or to **rename** one. The sidebar
still needs both, so for now the frontend keeps a local registry
(`localStorage`, keyed per user) that's populated as you upload and updated when
you delete or rename — real backend calls are used wherever a route exists
(upload, delete). Add these two routes to `upload-microservice` to remove the
localStorage workaround entirely:

```js
// upload.controller.js
export const listMyDocs = asyncHandler(async (req, res) => {
  const user = JSON.parse(req.headers["x-user"]);
  const docs = await Doc.find({ ownerId: user._id }).sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, docs, "Docs fetched"));
});

export const renameDoc = asyncHandler(async (req, res) => {
  const { docId } = req.params;
  const { title } = req.body;
  const user = JSON.parse(req.headers["x-user"]);
  const doc = await Doc.findOneAndUpdate(
    { _id: docId, ownerId: user._id },
    { title },
    { new: true }
  );
  if (!doc) throw new ApiError(404, "Doc not found or unauthorized");
  return res.status(200).json(new ApiResponse(200, doc, "Doc renamed"));
});
```

```js
// upload.routes.js
router.get("/", listMyDocs);
router.patch("/:docId", renameDoc);
```

Then in `src/api/documents.js`, swap `listLocalDocuments`/`renameDocumentLocal`
for real `GET /upload` and `PATCH /upload/:docId` calls.

## Message history route

`GET /message/:chatId` is what the dashboard calls to repopulate a chat's history
when you switch back to it. The gateway's `message.routes.js` has a comment
("don't use this from the frontend") because the service was meant to stay
internal to the chat service — but no other route currently exposes history, so
this is used read-only until a dedicated `/chat/:chatId/messages` passthrough
exists.

## Known limitations / next steps

- No file-type/size validation beyond the browser's `accept` attribute — the
  backend's multer filter is the real gate.
- No pagination UI for long chat histories (the API supports `page`/`limit`;
  the dashboard currently requests the first page only).
- No websocket fallback if SSE is blocked by a corporate proxy.
