import { useEffect, useRef, useState } from "react";
import { apiClient } from "../utills/apiClient";

const GIS_SRC = "https://accounts.google.com/gsi/client";

function loadGoogleScript() {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  const existing = document.querySelector(`script[src="${GIS_SRC}"]`);
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google script")));
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google script"));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ onCredential, onError, disabled = false }) {
  const buttonRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [localError, setLocalError] = useState("");
  const callbackRef = useRef({ onCredential, onError });

  useEffect(() => {
    callbackRef.current = { onCredential, onError };
  }, [onCredential, onError]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const { client_id } = await apiClient.get("/api/accounts/oauth/google/client-id");
        await loadGoogleScript();
        if (cancelled || !buttonRef.current) return;

        window.google.accounts.id.initialize({
          client_id,
          callback: (response) => {
            if (!response?.credential) {
              const message = "Google sign-in did not return a credential";
              setLocalError(message);
              callbackRef.current.onError?.(new Error(message));
              return;
            }
            callbackRef.current.onCredential?.(response.credential);
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        buttonRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(buttonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: buttonRef.current.offsetWidth || 320,
        });
        setReady(true);
        setLocalError("");
      } catch (err) {
        if (cancelled) return;
        const message = err.message || "Google sign-in unavailable";
        setLocalError(message);
        callbackRef.current.onError?.(err);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="w-full">
      <div
        ref={buttonRef}
        className={`w-full flex justify-center min-h-[44px] ${disabled ? "pointer-events-none opacity-60" : ""}`}
        aria-busy={!ready}
      />
      {!ready && !localError && (
        <p className="text-center text-xs text-gray-400 mt-2">Loading Google…</p>
      )}
      {localError && (
        <p className="text-center text-xs text-red-600 mt-2">{localError}</p>
      )}
    </div>
  );
}
