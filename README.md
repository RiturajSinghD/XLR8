# XLR8 — Enterprise AI-Powered RAG Microservices Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-v22.x-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-v18.x-61DAFB.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.x-38BDF8.svg)](https://tailwindcss.com/)
[![Azure Services](https://img.shields.io/badge/Cloud-Azure_Services-0089D6.svg)](https://azure.microsoft.com/)

**XLR8** is a production-grade, enterprise Retrieval-Augmented Generation (RAG) platform built on a scalable microservices architecture. It enables users to upload custom documents (PDF, DOCX, TXT), index vector embeddings into Azure Database for PostgreSQL with `pgvector`, and execute context-grounded AI streaming conversations powered by Google Gemini LLMs and LangChain.

---

## 🌟 Key Features

- **Enterprise Microservices Architecture**: Decoupled, independent microservices for Gateway API routing, User Authentication, Real-time Chat Streaming, Messaging History, and Document Upload Vectorization.
- **RAG (Retrieval-Augmented Generation)**: Real-time 3072-dimensional vector embedding storage (`models/gemini-embedding-001`) and exact similarity search using PostgreSQL `pgvector`.
- **Azure Managed Cloud Services**:
  - **Azure Blob Storage**: Secure document binary storage.
  - **Azure Database for PostgreSQL Flexible Server**: High-performance vector database with `pgvector` extension.
  - **Azure Cosmos DB for MongoDB**: Document database for user profiles, session state, and chat metadata.
  - **Azure Cache for Redis**: Distributed caching and session store with TLS encryption (`rediss://`).
- **Real-Time Token Streaming**: Server-Sent Events (SSE) streaming powered by `gemini-flash-latest` / `gemini-3.5-flash` with zero latency delays.

---

## 🏗️ Architecture & Technology Stack

```mermaid
graph TD
    Client[React Frontend - Vite / Port 5173] -->|HTTP / SSE| Gateway[API Gateway - Express / Port 3000]

    Gateway -->|/user/*| UserMS[User Microservice - Port 8001]
    Gateway -->|/message/*| MsgMS[Message Microservice - Port 8002]
    Gateway -->|/chat/*| ChatMS[Chat Microservice - Port 8003]
    Gateway -->|/upload/*| UploadMS[Upload Microservice - Port 8004]

    UserMS --> Mongo[(Azure Cosmos DB - MongoDB)]
    UserMS --> Redis[(Azure Managed Redis - Caching)]

    MsgMS --> Mongo
    MsgMS --> Redis

    ChatMS --> Mongo
    ChatMS --> Postgres[(Azure PostgreSQL Flexible Server + pgvector)]
    ChatMS --> Gemini[Google Gemini AI Engine]

    UploadMS --> Mongo
    UploadMS --> Postgres
    UploadMS --> AzureBlob[(Azure Blob Storage)]
    UploadMS --> Gemini
```

### Microservice Ecosystem

| Service                    | Port   | Responsibilities                                          | Core Stack                                        |
| :------------------------- | :----- | :-------------------------------------------------------- | :------------------------------------------------ |
| **`xlr8-frontend`**        | `5173` | Handcrafted SPA, Markdown UI, Drag & Drop Uploads         | React 18, Vite, Tailwind CSS, React Markdown      |
| **`api-gateway`**          | `3000` | Reverse Proxy, JWT Auth Guard, Multipart Upload Forwarder | Express, Axios Proxy, Cookie Parser, CORS         |
| **`user-microservice`**    | `8001` | User Auth, JWT Issuance, Account Management               | Express, Mongoose, Redis, Bcrypt, JWT             |
| **`message-microservice`** | `8002` | Chat Message Storage & Pagination                         | Express, Mongoose, Redis Caching                  |
| **`chat-microservice`**    | `8003` | RAG Retrieval, Gemini SSE Token Streaming                 | Express, LangChain, `@google/genai`, pgvector     |
| **`upload-microservice`**  | `8004` | PDF Extraction, Text Chunking, Blob & Vector Storage      | Express, `@azure/storage-blob`, Multer, LangChain |

---

## 🔄 End-to-End RAG Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend
    participant Gateway
    participant UploadMS
    participant ChatMS
    participant AzureBlob
    participant Postgres
    participant Gemini

    rect rgb(240, 248, 255)
    title Document Ingestion & Vectorization Flow
    User->>Frontend: Upload PDF File
    Frontend->>Gateway: POST /upload/doc (Multipart)
    Gateway->>UploadMS: Forward Multipart Request
    UploadMS->>AzureBlob: Store PDF in Azure Container
    UploadMS->>UploadMS: Extract text & chunk into passages
    UploadMS->>Gemini: Generate 3072-dim embeddings (models/gemini-embedding-001)
    UploadMS->>Postgres: Store text chunks + VECTOR(3072) embeddings
    UploadMS-->>Frontend: Return Document Created Response
    end

    rect rgb(245, 245, 245)
    title RAG Retrieval & AI Token Streaming Flow
    User->>Frontend: Send Query ("who founded Nimbora Robotics?")
    Frontend->>Gateway: POST /chat/:chatId/ask (SSE Stream)
    Gateway->>ChatMS: Forward Query Request
    ChatMS->>Gemini: Generate 3072-dim query embedding
    ChatMS->>Postgres: Execute Cosine Distance Similarity Search (<=>)
    Postgres-->>ChatMS: Return Top-K relevant text passages
    ChatMS->>Gemini: Stream prompt + retrieved context to Gemini
    Gemini-->>ChatMS: Stream SSE response tokens
    ChatMS-->>Gateway: Pipe SSE Stream
    Gateway-->>Frontend: Render Markdown Stream Tokens to UI
    end
```

---

## 🛠️ Environment Configuration Guide

Create a `.env` file inside each microservice directory based on the examples below.

### 1. `api-gateway/.env`

```env
PORT=3000
CORS_ORIGIN=http://localhost:5173

USER_SERVICE_URL=http://localhost:8001
MESSAGE_SERVICE_URL=http://localhost:8002
CHAT_SERVICE_URL=http://localhost:8003
UPLOAD_SERVICE_URL=http://localhost:8004

ACCESS_TOKEN_SECRET=your_super_secret_access_key
```

### 2. `user-microservice/.env`

```env
PORT=8001
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongocluster.cosmos.azure.com/?tls=true&authMechanism=SCRAM-SHA-256
DB_NAME=xlr8
REDIS_URL=rediss://:<password>@<cache>.redis.cache.windows.net:6380
REDIS_TLS=true
ACCESS_TOKEN_SECRET=your_super_secret_access_key
REFRESH_TOKEN_SECRET=your_super_secret_refresh_key
```

### 3. `message-microservice/.env`

```env
PORT=8002
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongocluster.cosmos.azure.com/?tls=true&authMechanism=SCRAM-SHA-256
DB_NAME=xlr8
REDIS_URL=rediss://:<password>@<cache>.redis.cache.windows.net:6380
REDIS_TLS=true
```

### 4. `chat-microservice/.env`

```env
PORT=8003
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongocluster.cosmos.azure.com/?tls=true&authMechanism=SCRAM-SHA-256
DB_NAME=xlr8
MESSAGE_SERVICE_URL=http://localhost:8002
GEMINI_API_KEY=your_google_gemini_api_key

# PostgreSQL Vector Store Connection
PGHOST=your-pg-server.postgres.database.azure.com
PGUSER=your_pg_admin
PGPASSWORD=your_pg_password
PGDATABASE=postgres
PGPORT=5432
PGSSL=true
```

### 5. `upload-microservice/.env`

```env
PORT=8004
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongocluster.cosmos.azure.com/?tls=true&authMechanism=SCRAM-SHA-256
DB_NAME=xlr8
GEMINI_API_KEY=your_google_gemini_api_key

# Azure Blob Storage Connection
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=xlr8storage;AccountKey=...;EndpointSuffix=core.windows.net
AZURE_STORAGE_CONTAINER_NAME=docs

# PostgreSQL Vector Store Connection
PGHOST=your-pg-server.postgres.database.azure.com
PGUSER=your_pg_admin
PGPASSWORD=your_pg_password
PGDATABASE=postgres
PGPORT=5432
PGSSL=true
```

### 6. `xlr8-frontend/.env`

```env
VITE_API_BASE_URL=http://localhost:3000
```

---

## 🚀 Quick Start Guide

### Prerequisites

- **Node.js**: v18.x or v22.x installed
- **PostgreSQL**: Azure PostgreSQL Flexible Server with `pgvector` extension enabled
- **MongoDB**: Azure Cosmos DB for MongoDB (vCore cluster)
- **Redis**: Azure Cache for Redis / Managed Redis (port 6380 TLS)
- **Google Gemini API Key**: From [Google AI Studio](https://aistudio.google.com/)

### Step 1: Install Dependencies

Run `npm install` inside each component directory:

```bash
# Install Microservices & Gateway
cd xlr8-backend/api-gateway && npm install
cd ../user-microservice && npm install
cd ../message-microservice && npm install
cd ../chat-microservice && npm install
cd ../upload-microservice && npm install

# Install Frontend
cd ../../xlr8-frontend && npm install
```

### Step 2: Start Microservices

Launch each service in separate terminal sessions:

```bash
# 1. Start API Gateway (Port 3000)
cd xlr8-backend/api-gateway && npm run start

# 2. Start User Microservice (Port 8001)
cd xlr8-backend/user-microservice && npm run start

# 3. Start Message Microservice (Port 8002)
cd xlr8-backend/message-microservice && npm run start

# 4. Start Chat Microservice (Port 8003)
cd xlr8-backend/chat-microservice && npm run start

# 5. Start Upload Microservice (Port 8004)
cd xlr8-backend/upload-microservice && npm run start
```

### Step 3: Start Frontend Client

```bash
cd xlr8-frontend && npm run dev
```

Open your browser at **`http://localhost:5173`** to access the XLR8 AI Workspace!

---

## 📡 API Gateway Route Reference

All requests pass through the API Gateway at `http://localhost:3000`.

### Authentication (`/user`)

- `POST /user/register` — Register new user account.
- `POST /user/login` — Authenticate user and issue JWT access/refresh tokens.
- `POST /user/logout` — Revoke session tokens.
- `GET /user/current-user` — Retrieve authenticated user profile.
- `PATCH /user/update-account` — Update profile metadata.

### Chat & Streaming (`/chat`)

- `POST /chat/` — Create new chat session.
- `GET /chat/` — List user conversation history.
- `GET /chat/:chatId` — Fetch chat by ID.
- `POST /chat/:chatId/ask` — Execute RAG vector search & stream response tokens via SSE.

### Document Management (`/upload`)

- `POST /upload/doc` — Upload document (PDF/DOCX/TXT), save to Azure Blob Storage, and index vectors in PostgreSQL `pgvector`.
- `GET /upload/:docId` — Get document metadata.
- `DELETE /upload/:docId` — Remove document and purge vector chunks.

### Message History (`/message`)

- `GET /message/:chatId` — Fetch message history for a conversation.

---

## 🛡️ License

Distributed under the MIT License. See `LICENSE` for more information.

---

<p align="center">
  Crafted with ❤️ by the XLR8 Engineering Team.
</p>
