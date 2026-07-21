import DocumentItem from "./DocumentItem.jsx";
import "./Sidebar.css";

export default function DocumentList({ docs, onRename, onDelete, onOpenDocuments }) {
  return (
    <div className="sidebar-section">
      <div className="sidebar-section-header">
        <span>Documents ({docs.length})</span>
        {onOpenDocuments && (
          <button className="view-all-docs-btn" onClick={onOpenDocuments} title="Open Workspace Documents">
            View All →
          </button>
        )}
      </div>

      <div className="doc-list">
        {docs.length === 0 ? (
          <p className="sidebar-empty">No documents uploaded yet.</p>
        ) : (
          docs.map((doc) => (
            <DocumentItem key={doc._id} doc={doc} onRename={onRename} onDelete={onDelete} />
          ))
        )}
      </div>
    </div>
  );
}
