import { useRef, useState } from "react";
import { ChatIcon, EditIcon, TrashIcon, CheckIcon, CloseIcon } from "../icons/Icons.jsx";
import Spinner from "../common/Spinner.jsx";
import useClickOutside from "../../hooks/useClickOutside.js";
import "./Sidebar.css";

function ChatRow({ chat, active, onSelect, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [value, setValue] = useState(chat.title);
  const [busy, setBusy] = useState(false);
  const rowRef = useRef(null);

  useClickOutside(rowRef, () => {
    setEditing(false);
    setConfirmingDelete(false);
  });

  async function commitRename() {
    const trimmed = value.trim();
    if (!trimmed || trimmed === chat.title) {
      setEditing(false);
      setValue(chat.title);
      return;
    }
    setBusy(true);
    try {
      await onRename(chat._id, trimmed);
    } finally {
      setBusy(false);
      setEditing(false);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await onDelete(chat._id);
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <div
      className={`chat-row ${active ? "chat-row-active" : ""}`}
      ref={rowRef}
      onClick={() => !editing && !confirmingDelete && onSelect(chat._id)}
    >
      <span className="chat-row-icon">
        <ChatIcon width={14} height={14} />
      </span>

      {editing ? (
        <input
          className="doc-item-input"
          autoFocus
          value={value}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") {
              setValue(chat.title);
              setEditing(false);
            }
          }}
        />
      ) : (
        <span className="chat-row-title">{chat.title || "New Chat"}</span>
      )}

      {busy ? (
        <Spinner size={12} />
      ) : editing ? (
        <div className="doc-item-actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={commitRename} aria-label="Save title">
            <CheckIcon width={12} height={12} />
          </button>
          <button
            className="icon-btn"
            onClick={() => {
              setValue(chat.title);
              setEditing(false);
            }}
            aria-label="Cancel"
          >
            <CloseIcon width={12} height={12} />
          </button>
        </div>
      ) : confirmingDelete ? (
        <div className="doc-item-actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn icon-btn-danger" onClick={confirmDelete} aria-label="Confirm delete">
            <CheckIcon width={12} height={12} />
          </button>
          <button className="icon-btn" onClick={() => setConfirmingDelete(false)} aria-label="Cancel delete">
            <CloseIcon width={12} height={12} />
          </button>
        </div>
      ) : (
        <div
          className="doc-item-actions doc-item-actions-hover"
          onClick={(e) => e.stopPropagation()}
        >
          <button className="icon-btn" onClick={() => setEditing(true)} aria-label="Rename chat">
            <EditIcon width={12} height={12} />
          </button>
          <button
            className="icon-btn icon-btn-danger"
            onClick={() => setConfirmingDelete(true)}
            aria-label="Delete chat"
          >
            <TrashIcon width={12} height={12} />
          </button>
        </div>
      )}
    </div>
  );
}

export default function ChatHistoryList({ chats, activeChatId, onSelect, onRename, onDelete }) {
  return (
    <div className="sidebar-section sidebar-section-grow">
      <div className="sidebar-section-header">
        <span>Chats</span>
      </div>
      <div className="chat-list">
        {chats.length === 0 ? (
          <p className="sidebar-empty">Your conversations will show up here.</p>
        ) : (
          chats.map((chat) => (
            <ChatRow
              key={chat._id}
              chat={chat}
              active={chat._id === activeChatId}
              onSelect={onSelect}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}
