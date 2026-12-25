/* A short message at the bottom of the page: const [notice, show] = useNotice(). It stays longer when it has a button. */
import { useCallback, useEffect, useState } from "react";

export default function useNotice() {
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), message.action ? 10000 : 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const show = useCallback((text, options = {}) => setMessage({ text, ...options }), []);

  const notice = (
    <div role="status" className="notice">
      {message && (
        <p className={message.bad ? "notice__in is-bad" : "notice__in"}>
          <span>{message.text}</span>
          {message.action && (
            <button
              type="button"
              onClick={() => {
                message.action();
                setMessage(null);
              }}>
              {message.label}
            </button>
          )}
        </p>
      )}
    </div>
  );

  return [notice, show];
}
