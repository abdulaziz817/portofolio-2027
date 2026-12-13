
"use client";

import {
  useState,
  useEffect,
  useRef,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import ReactMarkdown from "react-markdown";

type Source = {
  title: string;
  url: string;
};

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

type ChatResponse = {
  answer?: string;
  error?: string;
  sources?: Source[];
  mode?: "portfolio" | "general" | "greeting";
};

const initialMessage: Message = {
  role: "assistant",
  content:
    "Halo! 👋 Gue **Tanya Si Aziz**, asisten virtual di website ini.\n\nGue bisa membantu lu mengenal Abdul Aziz, melihat pengalaman dan proyeknya, atau berdiskusi tentang berbagai topik lainnya.\n\nAda yang ingin lu tanyakan?",
};

const suggestions = [
  "Siapa Abdul Aziz?",
  "Apa keahlian Abdul Aziz?",
  "Ceritakan pengalaman organisasi Aziz",
  "Jelaskan perkembangan artificial intelligence",
];

function isSafeUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" ||
      url.protocol === "http:"
    );
  } catch {
    return false;
  }
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [showHint, setShowHint] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    initialMessage,
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Pesan ajakan muncul otomatis dan menghilang.
  useEffect(() => {
    const showTimer = window.setTimeout(() => {
      setShowHint(true);
    }, 1200);

    const hideTimer = window.setTimeout(() => {
      setShowHint(false);
    }, 6200);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  // Scroll otomatis ke pesan terbaru.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  // Fokus otomatis hanya pada desktop.
  useEffect(() => {
    if (!isOpen) return;

    if (window.matchMedia("(min-width: 768px)").matches) {
      const timeout = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 250);

      return () => window.clearTimeout(timeout);
    }
  }, [isOpen]);

  async function sendMessage(
    event?: FormEvent<HTMLFormElement>,
    customMessage?: string
  ) {
    event?.preventDefault();

    const question = (customMessage ?? input).trim();

    if (!question || loading) return;

    setInput("");

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: question,
      },
    ]);

    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: question,
        }),
      });

      const responseText = await response.text();

      let data: ChatResponse;

      try {
        data = JSON.parse(responseText) as ChatResponse;
      } catch {
        throw new Error(
          "Server memberikan respons yang tidak valid."
        );
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Tidak dapat menghubungi Tanya Si Aziz."
        );
      }

      const sourceList = Array.isArray(data.sources)
        ? data.sources
        : [];

      const uniqueSources: Source[] = Array.from(
        new Map(
          sourceList
            .filter(
              (source) =>
                source &&
                typeof source.title === "string" &&
                typeof source.url === "string" &&
                isSafeUrl(source.url)
            )
            .map((source) => [source.url, source])
        ).values()
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            typeof data.answer === "string"
              ? data.answer
              : "Maaf, gue belum bisa memberikan jawaban.",
          sources: uniqueSources,
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? `Maaf, terjadi kendala: ${error.message}`
              : "Terjadi kesalahan. Silakan coba lagi.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function startNewChat() {
    if (loading) return;

    setMessages([initialMessage]);
    setInput("");

    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }

    inputRef.current?.focus();
  }

  function toggleChat() {
    setShowHint(false);
    setIsOpen((previous) => !previous);
  }

  return (
    <div className="nexa-widget">

      {/* CHAT WINDOW */}

      {isOpen && (
        <section
          className="nexa-window"
          aria-label="Tanya Si Aziz"
          aria-live="polite"
        >

          {/* HEADER */}

          <header className="nexa-header">
            <div className="nexa-brand">

              <div className="nexa-logo">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-2 2v-6.5A7.5 7.5 0 1 1 20 11.5Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8 11h8M8 14h5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div className="nexa-brand-info">
                <strong>Tanya Si Aziz</strong>
                <span>Ruang ngobrol dengan Aziz</span>
              </div>

            </div>

            <div className="nexa-header-actions">

              <button
                type="button"
                className="nexa-icon-button"
                onClick={startNewChat}
                disabled={loading}
                title="Percakapan baru"
                aria-label="Percakapan baru"
              >
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </button>

              <button
                type="button"
                className="nexa-icon-button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup chatbot"
                title="Tutup"
              >
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="m6 6 12 12M18 6 6 18"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
              </button>

            </div>
          </header>

          {/* MESSAGES */}

          <main className="nexa-messages">

            <div className="nexa-date-label">
              <span>CONVERSATION</span>
            </div>

            {messages.map((message, index) => (
              <article
                key={`${index}-${message.role}`}
                className={`nexa-message-row ${message.role}`}
              >

                {message.role === "assistant" && (
                  <div className="nexa-avatar">AZ</div>
                )}

                <div className="nexa-message-content">

                  <div className="nexa-message-name">
                    {message.role === "assistant"
                      ? "TANYA SI AZIZ"
                      : "YOU"}
                  </div>

                  <div className="nexa-bubble">
                    {message.role === "assistant" ? (
                      <div className="nexa-markdown">
                        <ReactMarkdown>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p>{message.content}</p>
                    )}
                  </div>

                  {/* SOURCES */}

                  {message.sources &&
                    message.sources.length > 0 && (
                      <div className="nexa-sources">

                        <span className="nexa-source-label">
                          <svg viewBox="0 0 24 24" fill="none">
                            <path
                              d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.72M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.72-1.72"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                            />
                          </svg>
                          SOURCES
                        </span>

                        {message.sources.map((source) => (
                          <a
                            key={source.url}
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="nexa-source-link"
                          >
                            {source.title}
                            <span>↗</span>
                          </a>
                        ))}

                      </div>
                    )}

                </div>
              </article>
            ))}

            {/* LOADING */}

            {loading && (
              <div className="nexa-message-row assistant">

                <div className="nexa-avatar">AZ</div>

                <div className="nexa-message-content">

                  <div className="nexa-message-name">
                    TANYA SI AZIZ
                  </div>

                  <div
                    className="nexa-bubble nexa-loading"
                    aria-label="Sedang memproses jawaban"
                  >
                    <span />
                    <span />
                    <span />
                  </div>

                </div>
              </div>
            )}

            {/* SUGGESTIONS */}

            {messages.length === 1 && !loading && (
              <div className="nexa-suggestions">

                <span className="nexa-suggestions-label">
                  YOU CAN ASK
                </span>

                <div className="nexa-suggestion-list">

                  {suggestions.map((suggestion) => (
                    <button
                      type="button"
                      key={suggestion}
                      disabled={loading}
                      onClick={() => {
                        void sendMessage(undefined, suggestion);
                      }}
                    >
                      {suggestion}
                      <span>↗</span>
                    </button>
                  ))}

                </div>
              </div>
            )}

            <div ref={messagesEndRef} />

          </main>

          {/* INPUT */}

          <footer className="nexa-footer">

            <form
              className="nexa-input-box"
              onSubmit={(event) => {
                void sendMessage(event);
              }}
            >

              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);

                  // Tinggi input mengikuti isi pesan.
                  const element = event.target;

                  element.style.height = "auto";

                  element.style.height = `${Math.min(
                    element.scrollHeight,
                    120
                  )}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder="Tanyakan sesuatu..."
                rows={1}
                maxLength={1000}
                disabled={loading}
                aria-label="Ketik pertanyaan"
              />

              <button
                type="submit"
                className="nexa-send-button"
                disabled={loading || !input.trim()}
                aria-label="Kirim pesan"
              >
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 19V5m-6 6 6-6 6 6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

            </form>

            <div className="nexa-disclaimer">
              <span>✦</span>
              Powered by AI · Responses may not always be accurate
            </div>

          </footer>

        </section>
      )}

      {/* FLOATING BUTTON */}

      <div className="nexa-launcher-wrap">

        {/* GREETING POPUP */}

        {!isOpen && showHint && (
          <div className="nexa-launcher-hint">

            <span className="nexa-hint-sparkle">
              ✦
            </span>

            <div>
              <strong>Yuk, ngobrol!</strong>
              <span>Ada yang ingin ditanyakan?</span>
            </div>

            <button
              type="button"
              onClick={() => setShowHint(false)}
              aria-label="Tutup pesan"
            >
              ×
            </button>

          </div>
        )}

        {/* LAUNCHER BUTTON */}

        <button
          type="button"
          className={`nexa-launcher ${isOpen ? "active" : ""}`}
          onClick={toggleChat}
          aria-label={
            isOpen
              ? "Tutup Tanya Si Aziz"
              : "Buka Tanya Si Aziz"
          }
        >

          {isOpen ? (
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="m6 6 12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-2 2v-6.5A7.5 7.5 0 1 1 20 11.5Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path
                d="M8 11h8M8 14h5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />

              <path
                d="m18.5 2 .8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8.8-1.7Z"
                fill="currentColor"
              />
            </svg>
          )}

        </button>

      </div>

    </div>
  );
}
