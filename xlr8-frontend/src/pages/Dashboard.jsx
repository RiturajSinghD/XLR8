import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import Sidebar from "../components/layout/Sidebar.jsx";
import ChatWindow from "../components/chat/ChatWindow.jsx";
import DocumentsWindow from "../components/upload/DocumentsWindow.jsx";
import SettingsModal from "../components/settings/SettingsModal.jsx";
import {
  createChat,
  fetchChats,
  fetchChatMessages,
  renameChat as renameChatApi,
  deleteChat as deleteChatApi,
  askChatStream,
} from "../api/chat";
import {
  listLocalDocuments,
  uploadDocument,
  deleteDocument,
  renameDocumentLocal,
} from "../api/documents";
import "./Dashboard.css";

let messageIdCounter = 0;
const nextId = () => `m_${Date.now()}_${messageIdCounter++}`;

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [docs, setDocs] = useState(() => listLocalDocuments(user?._id));
  const [sending, setSending] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mainView, setMainView] = useState("chat"); // "chat" | "documents"
  const [loadingChats, setLoadingChats] = useState(true);
  const streamRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await fetchChats();
        if (mounted) setChats(list);
      } catch {
        // A quiet failure here just leaves history empty
      } finally {
        if (mounted) setLoadingChats(false);
      }
    })();
    return () => {
      mounted = false;
      streamRef.current?.abort();
    };
  }, []);

  const activeChat = chats.find((c) => c._id === activeChatId);

  async function handleSelectChat(chatId) {
    setMainView("chat");
    if (chatId === activeChatId) return;
    streamRef.current?.abort();
    setActiveChatId(chatId);
    setSending(false);
    setMessages([]);
    try {
      const history = await fetchChatMessages(chatId);
      setMessages(
        history.map((m) => ({
          id: m._id || nextId(),
          role: m.role,
          content: m.content,
        }))
      );
    } catch {
      setMessages([
        { id: nextId(), role: "assistant", content: "Couldn't load this chat's history.", error: true },
      ]);
    }
  }

  function handleNewChat() {
    setMainView("chat");
    streamRef.current?.abort();
    setActiveChatId(null);
    setMessages([]);
    setSending(false);
  }

  async function handleRenameChat(chatId, title) {
    const updated = await renameChatApi(chatId, title);
    setChats((prev) => prev.map((c) => (c._id === chatId ? updated : c)));
  }

  async function handleDeleteChat(chatId) {
    await deleteChatApi(chatId);
    setChats((prev) => prev.filter((c) => c._id !== chatId));
    if (chatId === activeChatId) handleNewChat();
  }

  async function handleSend(content) {
    setSending(true);
    const userMsg = { id: nextId(), role: "user", content };
    const assistantMsg = { id: nextId(), role: "assistant", content: "", pending: true };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    try {
      let chatId = activeChatId;
      if (!chatId) {
        const title = content.length > 48 ? content.slice(0, 48) + "…" : content;
        const chat = await createChat(title);
        chatId = chat._id;
        setChats((prev) => [chat, ...prev]);
        setActiveChatId(chatId);
      }

      streamRef.current = askChatStream(chatId, content, {
        onToken: (token) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id ? { ...m, content: m.content + token, pending: false } : m
            )
          );
        },
        onDone: () => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsg.id ? { ...m, pending: false } : m))
          );
          setSending(false);
          setChats((prev) => {
            const chat = prev.find((c) => c._id === chatId);
            if (!chat) return prev;
            return [chat, ...prev.filter((c) => c._id !== chatId)];
          });
        },
        onError: (message) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id ? { ...m, content: message, pending: false, error: true } : m
            )
          );
          setSending(false);
        },
      });
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsg.id
            ? { ...m, content: "Couldn't start this chat. Please try again.", pending: false, error: true }
            : m
        )
      );
      setSending(false);
    }
  }

  async function handleUploadDoc(file, onProgress) {
    const doc = await uploadDocument({ file, title: file.name, userId: user?._id, onProgress });
    setDocs((prev) => [doc, ...prev]);
  }

  async function handleRenameDoc(docId, title) {
    const updated = renameDocumentLocal(docId, title, user?._id);
    setDocs((prev) => prev.map((d) => (d._id === docId ? updated : d)));
  }

  async function handleDeleteDoc(docId) {
    await deleteDocument(docId, user?._id);
    setDocs((prev) => prev.filter((d) => d._id !== docId));
  }

  return (
    <div className="dashboard">
      <Sidebar
        user={user}
        chats={chats}
        activeChatId={activeChatId}
        docs={docs}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onUploadDoc={handleUploadDoc}
        onRenameDoc={handleRenameDoc}
        onDeleteDoc={handleDeleteDoc}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenDocuments={() => setMainView("documents")}
        onLogout={logout}
      />

      {mainView === "documents" ? (
        <DocumentsWindow
          docs={docs}
          onUpload={handleUploadDoc}
          onRename={handleRenameDoc}
          onDelete={handleDeleteDoc}
          onSwitchToChat={() => setMainView("chat")}
        />
      ) : (
        <ChatWindow
          chatTitle={activeChat?.title}
          messages={messages}
          sending={sending}
          onSend={handleSend}
        />
      )}

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {loadingChats && chats.length === 0 && <div className="dashboard-loading-hint">Loading your chats…</div>}
    </div>
  );
}
