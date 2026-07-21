import { useRef, useState } from "react";
import { FileIcon, EditIcon, TrashIcon, CheckIcon, CloseIcon } from "../icons/Icons.jsx";
import Spinner from "../common/Spinner.jsx";
import useClickOutside from "../../hooks/useClickOutside.js";
import "./Sidebar.css";

export default function DocumentItem({ doc, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [value, setValue] = useState(doc.title);
  const [busy, setBusy] = useState(false);
  const rowRef = useRef(null);

  useClickOutside(rowRef, () => {
    setEditing(false);
    setConfirmingDelete(false);
  });

  async function commitRename() {
    const trimmed = value.trim();
    if (!trimmed || trimmed === doc.title) {
      setEditing(false);
      setValue(doc.title);
      return;
    }
    setBusy(true);
    try {
      await onRename(doc._id, trimmed);
    } finally {
      setBusy(false);
      setEditing(false);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await onDelete(doc._id);
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <div className="doc-item" ref={rowRef}>
      <span className="doc-item-icon">
        <FileIcon width={15} height={15} />
      </span>

      {editing ? (
        <input
          className="doc-item-input"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") {
              setValue(doc.title);
              setEditing(false);
            }
          }}
        />
      ) : (
        <span className="doc-item-title" title={doc.title}>
          {doc.title}
        </span>
      )}

      {busy ? (
        <Spinner size={13} />
      ) : editing ? (
        <div className="doc-item-actions">
          <button className="icon-btn" onClick={commitRename} aria-label="Save name">
            <CheckIcon width={13} height={13} />
          </button>
          <button
            className="icon-btn"
            onClick={() => {
              setValue(doc.title);
              setEditing(false);
            }}
            aria-label="Cancel"
          >
            <CloseIcon width={13} height={13} />
          </button>
        </div>
      ) : confirmingDelete ? (
        <div className="doc-item-actions">
          <span className="doc-item-confirm">Delete?</span>
          <button className="icon-btn icon-btn-danger" onClick={confirmDelete} aria-label="Confirm delete">
            <CheckIcon width={13} height={13} />
          </button>
          <button className="icon-btn" onClick={() => setConfirmingDelete(false)} aria-label="Cancel delete">
            <CloseIcon width={13} height={13} />
          </button>
        </div>
      ) : (
        <div className="doc-item-actions doc-item-actions-hover">
          <button className="icon-btn" onClick={() => setEditing(true)} aria-label="Rename document">
            <EditIcon width={13} height={13} />
          </button>
          <button
            className="icon-btn icon-btn-danger"
            onClick={() => setConfirmingDelete(true)}
            aria-label="Delete document"
          >
            <TrashIcon width={13} height={13} />
          </button>
        </div>
      )}
    </div>
  );
}
