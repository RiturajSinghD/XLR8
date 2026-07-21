import { useEffect, useState } from "react";
import { SpeedIcon } from "../icons/Icons.jsx";
import "./ChatWindow.css";

const PHRASE = "Ask anything about your documents";

export default function EmptyState() {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    let i = 0;
    let timeout;
    let deleting = false;

    function tick() {
      if (!deleting) {
        i += 1;
        setTyped(PHRASE.slice(0, i));
        if (i >= PHRASE.length) {
          timeout = setTimeout(() => {
            deleting = true;
            tick();
          }, 1600);
          return;
        }
        timeout = setTimeout(tick, 45);
      } else {
        i -= 1;
        setTyped(PHRASE.slice(0, i));
        if (i <= 0) {
          timeout = setTimeout(() => {
            deleting = false;
            tick();
          }, 500);
          return;
        }
        timeout = setTimeout(tick, 22);
      }
    }

    timeout = setTimeout(tick, 300);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div className="empty-state">
      <div className="empty-state-mark">
        <SpeedIcon width={22} height={22} />
      </div>
      <div className="empty-state-typing">
        {typed}
        <span className="empty-state-caret" />
      </div>
      <p className="empty-state-hint">
        Upload a document from the sidebar, then start the conversation below.
      </p>
    </div>
  );
}
