/* A short message at the bottom of the page that leaves after three seconds: const [notice, show] = useNotice(). */
import { useCallback, useEffect, useState } from "react";

export default function useNotice() {
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const show = useCallback((text, type = "success") => setMessage({ text, type }), []);

  const notice = (
    <div role="status">
      {message && (
        <div className={`modal ${message.type}`}>
          <p>{message.text}</p>
        </div>
      )}
    </div>
  );

  return [notice, show];
}
