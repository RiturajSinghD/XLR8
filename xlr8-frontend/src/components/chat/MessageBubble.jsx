import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import TypingIndicator from "./TypingIndicator.jsx";
import "./ChatWindow.css";

export default function MessageBubble({ role, content, pending, error }) {
  const isUser = role === "user";
  return (
    <div className={`message-row ${isUser ? "message-row-user" : "message-row-assistant"}`}>
      <div className={`message-bubble ${isUser ? "bubble-user" : "bubble-assistant"} ${error ? "bubble-error" : ""}`}>
        {content ? (
          isUser ? (
            <span>{content}</span>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          )
        ) : pending ? (
          <TypingIndicator />
        ) : null}
      </div>
    </div>
  );
}
