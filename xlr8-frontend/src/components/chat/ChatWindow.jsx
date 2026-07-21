import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble.jsx";
import ChatInput from "./ChatInput.jsx";
import EmptyState from "./EmptyState.jsx";
import { AlertIcon } from "../icons/Icons.jsx";
import "./ChatWindow.css";

export default function ChatWindow({ chatTitle, messages, sending, onSend }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const hasMessages = messages.length > 0;

  return (
    <div className="chat-window">
      <div className="chat-header">
        <span className="chat-header-title">{chatTitle || "New chat"}</span>
      </div>

      <div className="chat-scroll" ref={scrollRef}>
        {hasMessages ? (
          <div className="chat-messages">
            {messages.map((m) => (
              <MessageBubble key={m.id} role={m.role} content={m.content} pending={m.pending} error={m.error} />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </div>

      <div className="chat-input-wrap">
        <ChatInput onSend={onSend} disabled={sending} />
        <div className="chat-input-footnote">
          <AlertIcon width={11} height={11} />
          <span>Answers are grounded only in the documents you've uploaded.</span>
        </div>
      </div>
    </div>
  );
}
