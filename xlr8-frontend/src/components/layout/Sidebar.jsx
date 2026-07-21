import { useRef, useState } from "react";
import ChatHistoryList from "./ChatHistoryList.jsx";
import DocumentList from "./DocumentList.jsx";
import { PlusIcon, UploadIcon, SettingsIcon, LogoutIcon, SpeedIcon } from "../icons/Icons.jsx";
import Spinner from "../common/Spinner.jsx";
import "./Sidebar.css";

export default function Sidebar({
  user,
  chats,
  activeChatId,
  docs,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onUploadDoc,
  onRenameDoc,
  onDeleteDoc,
  onOpenSettings,
  onOpenDocuments,
  onLogout,
}) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);
    setProgress(0);
    try {
      await onUploadDoc(file, setProgress);
    } catch (err) {
      setUploadError(err?.message || "Upload failed");
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-mark">
          <SpeedIcon width={15} height={15} />
        </span>
        <span>XLR8</span>
      </div>

      <div className="sidebar-actions">
        <button className="sidebar-action-btn btn-primary" onClick={onNewChat}>
          <PlusIcon width={15} height={15} />
          <span>New chat</span>
        </button>

        <button
          className="sidebar-action-btn btn-secondary"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? <Spinner size={14} /> : <UploadIcon width={14} height={14} />}
          <span>{uploading ? `Uploading… ${progress}%` : "Upload file"}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        className="visually-hidden"
        onChange={handleFileSelect}
        accept="application/pdf, text/plain, .pdf, .docx, .txt"
      />

      {uploadError && <div className="sidebar-error">{uploadError}</div>}

      <DocumentList
        docs={docs}
        onRename={onRenameDoc}
        onDelete={onDeleteDoc}
        onOpenDocuments={onOpenDocuments}
      />

      <ChatHistoryList
        chats={chats}
        activeChatId={activeChatId}
        onSelect={onSelectChat}
        onRename={onRenameChat}
        onDelete={onDeleteChat}
      />

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <span className="sidebar-user-avatar">{(user?.fullName || user?.username || "?")[0]?.toUpperCase()}</span>
          <div className="sidebar-user-meta">
            <span className="sidebar-user-name">{user?.fullName || user?.username}</span>
            <span className="sidebar-user-email">{user?.email}</span>
          </div>
        </div>
        <div className="sidebar-footer-actions">
          <button className="icon-btn" onClick={onOpenSettings} aria-label="Settings">
            <SettingsIcon width={16} height={16} />
          </button>
          <button className="icon-btn icon-btn-danger" onClick={onLogout} aria-label="Log out">
            <LogoutIcon width={16} height={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
