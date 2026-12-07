"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type ToastState = { message: string; ok: boolean } | null;

/** 화면 아래에 잠깐 떠서 사라지는 알림. const { toast, show } = useToast(); ... {toast} */
export function useToast(duration = 3500) {
  const [state, setState] = useState<ToastState>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (message: string, ok = true) => {
      if (timer.current) clearTimeout(timer.current);
      setState({ message, ok });
      timer.current = setTimeout(() => setState(null), duration);
    },
    [duration],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const toast = (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-6 z-[80] flex justify-center px-4 transition-all duration-300 ${
        state ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
      }`}
    >
      {state && (
        <p
          role="status"
          className={`max-w-md rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            state.ok ? "bg-brand-800" : "bg-red-600"
          }`}
        >
          {state.message}
        </p>
      )}
    </div>
  );

  return { toast, show };
}
