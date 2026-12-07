"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Floating WhatsApp chat button.
 *
 * Replaces react-floating-whatsapp, which shipped ~300 KB of JavaScript (mostly an inlined
 * background image) to every page and had accessibility problems (focusable controls inside
 * an aria-hidden chat box). Same look and behaviour, a few KB, keyboard and screen-reader friendly.
 */

const WHATSAPP_NUMBER = "94766694545";
const ACCOUNT_NAME = "Drimooria Travels";
const STATUS_MESSAGE = "Typically replies within an hour";
const CHAT_MESSAGE = "Hello! 👋 How can we help you with your trip?";
const PLACEHOLDER = "Type a message...";
/** Seconds before the red "1" badge appears on the closed button. */
const NOTIFICATION_DELAY = 30;

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.79-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.46A11.27 11.27 0 0 0 12.05.72C5.8.72.7 5.81.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.62l6.01-1.58a11.33 11.33 0 0 0 5.43 1.38h.01c6.26 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.32-8.03"
      />
    </svg>
  );
}

export default function WhatsAppButton() {
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [notify, setNotify] = useState(false);
  const [message, setMessage] = useState("");
  const [time, setTime] = useState("");
  const dialogId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Notification badge after a delay, only if the chat hasn't been opened.
  useEffect(() => {
    if (open) return;
    const t = window.setTimeout(() => setNotify(true), NOTIFICATION_DELAY * 1000);
    return () => window.clearTimeout(t);
  }, [open]);

  const toggle = () => {
    if (!open) {
      setNotify(false);
      setTyping(true);
      setTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }
    setOpen(!open);
  };

  // Short "typing…" animation when the chat opens, then show the greeting.
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setTyping(false), 1200);
    inputRef.current?.focus();
    return () => window.clearTimeout(t);
  }, [open]);

  // Esc closes the chat and returns focus to the button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = message.trim();
    if (!text) return;
    window.open(
      `https://api.whatsapp.com/send/?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setMessage("");
  };

  return (
    <div className="floating-whatsapp">
      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label={`Chat with ${ACCOUNT_NAME} on WhatsApp`}
          className="fixed z-[9999] bottom-28 inset-x-0 mx-auto w-[90%] sm:inset-x-auto sm:right-16 sm:w-[375px] rounded-[5%] overflow-hidden bg-white shadow-[0_3px_10px_0_rgb(0_0_0/20%)] animate-[wa-bounce-in_0.4s_both] origin-bottom-right"
        >
          {/* Header */}
          <div className="grid grid-cols-[20%_60%_1fr] items-center gap-[1%] p-1 bg-[#075e54]">
            <div className="relative p-1">
              <span className="flex items-center justify-center h-[60px] w-[60px] rounded-full border border-white/50 text-white">
                <WhatsAppIcon className="h-9 w-9" />
              </span>
              <span className="absolute bottom-[5px] right-2 h-2.5 w-2.5 rounded-full bg-[#4fbe86] border border-white" />
            </div>
            <div className="flex flex-col p-2 text-white">
              <span className="text-base font-bold">{ACCOUNT_NAME}</span>
              <span className="text-[0.8rem] text-[#f0f0f0]">{STATUS_MESSAGE}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              aria-label="Close chat"
              className="p-4 text-white justify-self-center"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
                <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="p-5 bg-[#eae6df] min-h-[120px]" aria-live="polite">
            {typing ? (
              <div className="inline-flex items-center gap-1 px-7 py-4 rounded-[20px] rounded-bl-[2px] bg-[#e6f8f1]" aria-label="Typing">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-[7px] w-[7px] rounded-full bg-[rgba(20,105,69,0.7)] animate-bounce"
                    style={{ animationDelay: `${200 + i * 100}ms` }}
                  />
                ))}
              </div>
            ) : (
              <div className="relative inline-block max-w-[calc(100%-60px)] rounded-[0_8px_8px] bg-white px-3.5 pt-[7px] pb-1.5 shadow-[0_1px_0.5px_rgb(0_0_0/13%)]">
                <span className="absolute -left-2.5 top-0 border-solid border-[0_20px_20px_0] border-transparent border-r-white" />
                <span className="block text-[13px] font-bold leading-[18px] text-[#595959]">{ACCOUNT_NAME}</span>
                <p className="mt-1 text-sm leading-[19px] text-[#111] whitespace-pre-wrap">{CHAT_MESSAGE}</p>
                <span className="flex justify-end mt-1 text-xs leading-4 text-[#595959]">{time}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <form onSubmit={send} className="grid grid-cols-[85%_15%] items-center p-1.5 bg-[#f0f0f0]">
            <label htmlFor={`${dialogId}-input`} className="sr-only">
              Your message
            </label>
            <input
              ref={inputRef}
              id={`${dialogId}-input`}
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={PLACEHOLDER}
              dir="auto"
              className="min-h-[45px] rounded-[20px] px-2.5 bg-[#fefefe] text-[#111] placeholder:text-[#767676] focus:outline-none focus:ring-1 focus:ring-[#075e54]/50"
            />
            <button
              type="submit"
              disabled={!message.trim()}
              aria-label="Send on WhatsApp"
              className="flex items-center justify-center h-11 text-[#919191] disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
                <path d="M1.1 21.8 23 12 1.1 2.2 1.1 9.8l15.6 2.2-15.6 2.2z" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Floating button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={open ? "Close WhatsApp chat" : `Chat with ${ACCOUNT_NAME} on WhatsApp`}
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        className="fixed bottom-8 right-8 z-[9998] flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#25d366] text-white shadow-[0_4px_10px_0_rgb(0_0_0/15%)] after:absolute after:inset-0 after:-z-10 after:rounded-full after:bg-[#25d366] after:animate-[wa-pulse_1.2s_infinite] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#075e54]"
      >
        <WhatsAppIcon className="h-[39px] w-[39px]" />
        {notify && (
          <span className="absolute -top-0 right-2.5 z-[1] flex h-5 min-w-5 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[10px] bg-[#eb0014] px-1.5 text-xs font-medium text-white">
            1<span className="sr-only"> new message</span>
          </span>
        )}
      </button>
    </div>
  );
}
