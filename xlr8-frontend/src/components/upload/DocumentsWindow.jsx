import { useState, useRef } from "react";
import { UploadIcon, FileIcon, TrashIcon, CheckIcon } from "../icons/Icons.jsx";
import Spinner from "../common/Spinner.jsx";
import "./DocumentsWindow.css";

export default function DocumentsWindow({ docs, onUpload, onRename, onDelete, onSwitchToChat }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  async function handleFiles(fileList) {
    const file = fileList?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    setProgress(0);
    try {
      await onUpload(file, setProgress);
    } catch (err) {
      setError(err?.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }

  function startEditing(doc) {
    setEditingId(doc._id);
    setEditTitle(doc.title || doc.filename || "");
  }

  function saveEditing(docId) {
    if (editTitle.trim()) {
      onRename(docId, editTitle.trim());
    }
    setEditingId(null);
  }

  return (
    <div className="docs-window">
      {/* Top Header */}
      <div className="docs-header">
        <div className="docs-header-left">
          <h2 className="docs-header-title">Knowledge Base Documents</h2>
          <span className="docs-count-badge">{docs.length} {docs.length === 1 ? 'file' : 'files'}</span>
        </div>
        <button className="switch-to-chat-btn" onClick={onSwitchToChat}>
          ← Back to Chat
        </button>
      </div>

      <div className="docs-content">
        {/* Main Upload Dropzone */}
        <div
          className={`docs-dropzone ${isDragging ? "docs-dropzone-active" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            className="visually-hidden"
            onChange={(e) => handleFiles(e.target.files)}
            accept="application/pdf, text/plain, .pdf, .docx, .txt"
          />
          {uploading ? (
            <div className="docs-dropzone-loading">
              <Spinner size={32} />
              <p className="docs-dropzone-title">Uploading & Indexing document... {progress}%</p>
              <p className="docs-dropzone-subtitle">Generating vector embeddings for RAG search</p>
            </div>
          ) : (
            <div className="docs-dropzone-inner">
              <div className="docs-dropzone-icon">
                <UploadIcon width={32} height={32} />
              </div>
              <p className="docs-dropzone-title">
                {isDragging ? "Drop your PDF or TXT file here" : "Click or Drag & Drop documents here"}
              </p>
              <p className="docs-dropzone-subtitle">
                Supports PDF, DOCX, TXT. Files are vectorized into PostgreSQL RAG store.
              </p>
            </div>
          )}
        </div>

        {error && <div className="docs-error-banner">{error}</div>}

        {/* Uploaded Documents List Section */}
        <div className="docs-section">
          <h3 className="docs-section-title">Uploaded Files ({docs.length})</h3>

          {docs.length === 0 ? (
            <div className="docs-empty-state">
              <FileIcon width={36} height={36} />
              <p className="docs-empty-title">No documents in Knowledge Base</p>
              <p className="docs-empty-text">
                Upload PDF files above to ground your AI assistant in your custom documents.
              </p>
            </div>
          ) : (
            <div className="docs-grid">
              {docs.map((doc) => (
                <div key={doc._id} className="doc-card">
                  <div className="doc-card-icon">
                    <FileIcon width={24} height={24} />
                  </div>
                  <div className="doc-card-body">
                    {editingId === doc._id ? (
                      <input
                        type="text"
                        className="doc-card-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onBlur={() => saveEditing(doc._id)}
                        onKeyDown={(e) => e.key === "Enter" && saveEditing(doc._id)}
                        autoFocus
                      />
                    ) : (
                      <h4
                        className="doc-card-name"
                        title={doc.title || doc.filename}
                        onClick={() => startEditing(doc)}
                      >
                        {doc.title || doc.filename}
                      </h4>
                    )}
                    <div className="doc-card-status">
                      <CheckIcon width={13} height={13} />
                      <span>Vectorized & Ready</span>
                    </div>
                  </div>
                  <div className="doc-card-actions">
                    <button
                      className="doc-card-delete-btn"
                      onClick={() => onDelete(doc._id)}
                      title="Delete document"
                    >
                      <TrashIcon width={16} height={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
