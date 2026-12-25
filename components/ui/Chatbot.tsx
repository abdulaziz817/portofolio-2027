
"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";

import {
  MessageCircle,
  X,
  Plus,
  History,
  Settings2,
  ArrowUp,
  Image as ImageIcon,
  FileText,
  Mic,
  Square,
  AudioLines,
  Volume2,
  VolumeX,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Pencil,
  Brain,
  Globe,
  Code2,
  ChartNoAxesCombined,
  Download,
  Compass,
  ChevronDown,
  Trash2,
  ArrowUpRight,
  LoaderCircle,
  Sparkles,
  PanelTop,
  AlertCircle,
} from "lucide-react";

import {
  DEFAULT_OPTIONS,
  LIMITS,
  TOOLS,
  type Attachment,
  type ChatEvent,
  type ChatOptions,
  type Message,
  type Tool,
} from "@/app/lib/ai/nexa-types";

import {
  id,
  newThread,
  readState,
  writeState,
  extractAttachment,
  formatSize,
  type Thread,
} from "./nexa-client";

import { downloadArtifact } from "./nexa-artifacts";

import NexaArtifacts from "./NexaArtifacts";

import "./nexa.css";

/* ==================================================
   CONFIGURATION
================================================== */

const basePath =
  process.env.NEXT_PUBLIC_NEXA_BASE_PATH || "";

const suggestions = [
  "Siapa Abdul Aziz?",
  "Apa keahlian Abdul Aziz?",
  "Ceritakan proyek Aziz",
  "Bantu gue belajar coding",
];

const toolIcons = {
  chat: MessageCircle,
  chart: ChartNoAxesCombined,
  preview: PanelTop,
  file: Download,
  python: Code2,
  action: Compass,
};

const toolHints: Record<Tool, string> = {
  chat: "Tanyakan sesuatu...",
  chart: "Masukkan data yang ingin divisualisasikan...",
  preview: "Deskripsikan website atau aplikasi sederhana...",
  file: "Sebutkan isi dan format file (PDF, Word, Excel...)",
  python: "Masukkan perhitungan atau kode Python...",
  action: "Halaman portofolio mana yang ingin lu lihat?",
};

type NexaTheme = "auto" | "light" | "dark";

function isNexaTheme(value: unknown): value is NexaTheme {
  return value === "auto" || value === "light" || value === "dark";
}

const initial =
  "Halo! 👋 Gue **Tanya Si Aziz**, asisten virtual Abdul Aziz. Lu bisa ngobrol, analisis gambar/dokumen, atau membuat sesuatu..";

/* ==================================================
   MAIN CHATBOT COMPONENT
================================================== */

export default function Chatbot() {
  /* =========================================
     MAIN STATES
  ========================================= */

  const [open, setOpen] = useState(false);

  const [hint, setHint] = useState(false);

  const [threads, setThreads] = useState<Thread[]>(
    () => [newThread()]
  );

  const [currentId, setCurrentId] = useState("");

  const [ready, setReady] = useState(false);

const [theme, setTheme] = useState<NexaTheme>("light");

  const [historyEnabled, setHistoryEnabled] =
    useState(true);

  const [menu, setMenu] = useState<
    "none" | "attach" | "tools" | "history" | "settings"
  >("none");

  const [opts, setOpts] = useState<ChatOptions>({
    ...DEFAULT_OPTIONS,
  });

  const [draft, setDraft] = useState("");

  const [attachment, setAttachment] =
    useState<Attachment | null>(null);

  const [editId, setEditId] = useState("");

  const [busy, setBusy] = useState(false);

  const [working, setWorking] = useState("");

  const [recording, setRecording] = useState(false);

  const [error, setError] = useState("");

  const [copied, setCopied] = useState("");

  const [speaking, setSpeaking] = useState("");

  const [dragging, setDragging] = useState(false);

  /* =========================================
     REFERENCES
  ========================================= */

  const lock = useRef(false);

  const requestRef =
    useRef<AbortController | null>(null);

  const recorderRef =
    useRef<MediaRecorder | null>(null);

  const micRef = useRef<MediaStream | null>(null);

  const timerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelVoiceRef = useRef(false);

  const pickerRef = useRef<HTMLInputElement>(null);

  const audioRef = useRef<HTMLInputElement>(null);

  const textRef = useRef<HTMLTextAreaElement>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  const messageArea = useRef<HTMLDivElement>(null);

  const nearBottom = useRef(true);

  /* =========================================
     ACTIVE CONVERSATION
  ========================================= */

  const thread =
    threads.find((t) => t.id === currentId) ||
    threads[0];

  const messages = thread?.messages || [];

  const disabled =
    !ready || busy || !!working || recording;

  const active =
    attachment || thread?.activeAttachment || null;

  /* ==================================================
     LOAD LOCAL CHAT HISTORY
  ================================================== */

  useEffect(() => {
    let alive = true;

    readState()
      .then((saved) => {
        if (!alive || !saved) return;

        if (saved.threads?.length) {
          setThreads(saved.threads);

          setCurrentId(saved.currentId);
        }
        if (isNexaTheme(saved.theme)) {
          setTheme(saved.theme);
        }

        setHistoryEnabled(
          saved.historyEnabled !== false
        );
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });

    const a = setTimeout(() => {
      setHint(true);
    }, 1200);

    const b = setTimeout(() => {
      setHint(false);
    }, 6200);

    return () => {
      alive = false;

      clearTimeout(a);
      clearTimeout(b);

      requestRef.current?.abort();

      cancelVoiceRef.current = true;

      if (
        recorderRef.current?.state === "recording"
      ) {
        recorderRef.current.stop();
      }

      micRef.current
        ?.getTracks()
        .forEach((track) => track.stop());

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      if (
        typeof speechSynthesis !== "undefined"
      ) {
        speechSynthesis.cancel();
      }
    };
  }, []);

  /* ==================================================
     SAVE CHAT HISTORY
  ================================================== */

  useEffect(() => {
    if (!ready || busy) return;

    const timer = setTimeout(() => {
      // Simpan teks percakapan.
      // File gambar dan dokumen asli tidak disimpan
      // setelah pengguna melakukan reload.

      const savedThreads = historyEnabled
        ? threads.slice(0, 8).map((t) => ({
            ...t,

            activeAttachment: null,

            messages: t.messages
              .slice(-30)
              .map(({ attachment, ...m }) => ({
                ...m,

                content: attachment
                  ? "[Lampiran: " +
                    attachment.name +
                    "]\n" +
                    m.content
                  : m.content,
              })),
          }))
        : [];

      void writeState({
        threads: savedThreads,

        currentId: historyEnabled
          ? thread?.id || ""
          : "",

        theme,

        historyEnabled,
      }).catch(() => {
        setError(
          "Riwayat lokal tidak dapat disimpan pada browser ini."
        );
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [
    threads,
    theme,
    historyEnabled,
    ready,
    busy,
    thread?.id,
  ]);

  /* ==================================================
     AUTO SCROLL
  ================================================== */

  useEffect(() => {
    if (!open || !nearBottom.current) return;

    bottomRef.current?.scrollIntoView({
      block: "end",

      behavior: busy ? "instant" : "smooth",
    });
  }, [messages, busy, open]);

  /* ==================================================
     AUTO FOCUS
  ================================================== */

  useEffect(() => {
    if (
      open &&
      window.matchMedia("(min-width:768px)").matches
    ) {
      textRef.current?.focus();
    }
  }, [open]);

  /* ==================================================
     CHAT MANAGEMENT
  ================================================== */

  function changeThread(
    threadId: string,
    fn: (thread: Thread) => Thread
  ) {
    setThreads((previous) =>
      previous.map((t) =>
        t.id === threadId ? fn(t) : t
      )
    );
  }

  function resetComposer() {
    setDraft("");

    setAttachment(null);

    setEditId("");

    setError("");

    setMenu("none");

    if (textRef.current) {
      textRef.current.style.height = "auto";
    }
  }

  /* ==================================================
     NEW CHAT
  ================================================== */

  function startNewChat() {
    if (disabled || lock.current) return;

    const fresh = newThread();

    setThreads((previous) =>
      [
        fresh,
        ...previous.filter((t) => t.messages.length),
      ].slice(0, 8)
    );

    setCurrentId(fresh.id);

    nearBottom.current = true;

    resetComposer();

    setOpts({
      ...DEFAULT_OPTIONS,
    });
  }

  /* ==================================================
     SELECT CHAT HISTORY
  ================================================== */

  function selectThread(t: Thread) {
    if (disabled) return;

    setCurrentId(t.id);

    nearBottom.current = true;

    resetComposer();

    setOpts({
      ...DEFAULT_OPTIONS,
    });
  }

  /* ==================================================
     DELETE CHAT
  ================================================== */

  function deleteThread(t: Thread) {
    if (disabled) return;

    const next = threads.filter(
      (x) => x.id !== t.id
    );

    if (!next.length) {
      next.push(newThread());
    }

    setThreads(next);

    if (t.id === thread?.id) {
      setCurrentId(next[0].id);

      resetComposer();
    }
  }

  /* ==================================================
     REMOVE ACTIVE ATTACHMENT
  ================================================== */

  function detach() {
    setAttachment(null);

    if (thread) {
      changeThread(thread.id, (t) => ({
        ...t,

        activeAttachment: null,
      }));
    }
  }

  /* ==================================================
     IMAGE AND DOCUMENT UPLOAD
  ================================================== */

  async function handleFile(file?: File) {
    if (!file || disabled || lock.current) {
      return;
    }

    lock.current = true;

    setWorking("Membaca lampiran...");

    setError("");

    setMenu("none");

    try {
      const result = await extractAttachment(file);

      setAttachment(result);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "File tidak bisa dibaca."
      );
    } finally {
      lock.current = false;

      setWorking("");

      if (pickerRef.current) {
        pickerRef.current.value = "";
      }
    }
  }

  /* ==================================================
     PASTE IMAGE CTRL + V
  ================================================== */

  function onPaste(
    e: ClipboardEvent<HTMLTextAreaElement>
  ) {
    const file = Array.from(
      e.clipboardData.files
    ).find((f) => f.type.startsWith("image/"));

    if (file) {
      e.preventDefault();

      void handleFile(file);
    }
  }

  /* ==================================================
     SEND MESSAGE
  ================================================== */

  async function send(
    question = draft,

    custom?: {
      messages: Message[];

      attachment: Attachment | null;

      options: ChatOptions;
    }
  ) {
    if (!thread || disabled || lock.current) {
      return;
    }

    const selected = custom
      ? custom.attachment
      : active;

    const text =
      question.trim() ||
      (selected?.kind === "image"
        ? "Jelaskan isi gambar ini."
        : selected?.kind === "document"
          ? "Rangkum dokumen ini."
          : "");

    if (!text || text.length > LIMITS.message) {
      return;
    }

    const settings = custom?.options || opts;

    if (
      settings.tool === "python" &&
      selected?.kind === "image"
    ) {
      setError(
        "Lepaskan konteks gambar sebelum memakai Code Interpreter."
      );

      return;
    }

    const tId = thread.id;

    let base = custom?.messages || messages;

    /* EDIT AND RESEND */

    if (editId && !custom) {
      const index = base.findIndex(
        (m) => m.id === editId
      );

      if (index >= 0) {
        base = base.slice(0, index);
      }
    }

    const user: Message = {
      id: id(),

      role: "user",

      content: text,

      attachment: selected || undefined,

      options: settings,
    };

    const bot: Message = {
      id: id(),

      role: "assistant",

      content: "",
    };

    lock.current = true;

    setBusy(true);

    resetComposer();

    nearBottom.current = true;

    const next = [...base, user, bot].slice(-30);

    changeThread(tId, (t) => ({
      ...t,

      title: base.length
        ? t.title
        : text.slice(0, 48),

      updated: Date.now(),

      messages: next,

      activeAttachment: selected,
    }));

    const controller = new AbortController();

    requestRef.current = controller;

    let gotDone = false;

    let receivedText = "";

    let streamError = "";

    const updateBot = (
      fn: (m: Message) => Message
    ) =>
      changeThread(tId, (t) => ({
        ...t,

        messages: t.messages.map((m) =>
          m.id === bot.id ? fn(m) : m
        ),
      }));

    try {
      const response = await fetch(
        basePath + "/api/chat",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          signal: controller.signal,

          body: JSON.stringify({
            message: text,

            image:
              selected?.kind === "image"
                ? selected.dataUrl
                : null,

            document:
              selected?.kind === "document"
                ? {
                    name: selected.name,

                    text: selected.text,
                  }
                : null,

            history: base
              .filter(
                (m) =>
                  m.content &&
                  m.status !== "error" &&
                  m.status !== "stopped"
              )
              .slice(-LIMITS.historyMessages)
              .map((m) => ({
                role: m.role,

                content: m.content.slice(0, 1400),
              })),

            ...settings,

            stream: true,
          }),
        }
      );

      /* RESPONSE ERROR */

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => ({}));

        throw new Error(
          data.error ||
            "Server tidak dapat dihubungi."
        );
      }

      if (!response.body) {
        throw new Error("Respons kosong.");
      }

      /* NORMAL JSON RESPONSE */

      if (
        !response.headers
          .get("content-type")
          ?.includes("application/x-ndjson")
      ) {
        const result = await response.json();

        if (
          typeof result.answer !== "string" ||
          !result.answer.trim()
        ) {
          throw new Error("Respons tidak valid.");
        }

        updateBot((m) => ({
          ...m,

          content: result.answer,

          sources: result.sources,

          mode: result.mode,

          status: "complete",
        }));

        gotDone = true;
      } else {
        /* REAL-TIME STREAMING RESPONSE */

        const reader = response.body.getReader();

        const decoder = new TextDecoder();

        let pending = "";

        const handle = (line: string) => {
          if (!line.trim()) return;

          const event = JSON.parse(
            line
          ) as ChatEvent;

          if (event.type === "meta") {
            updateBot((m) => ({
              ...m,

              mode: event.mode,

              sources: event.sources,
            }));
          }

          if (event.type === "delta") {
            receivedText += event.text;

            updateBot((m) => ({
              ...m,

              content: m.content + event.text,
            }));
          }

          if (event.type === "done") {
            gotDone = true;
          }

          if (event.type === "error") {
            streamError = event.message;
          }
        };

        try {
          while (true) {
            const { done, value } =
              await reader.read();

            if (done) {
              pending += decoder.decode();

              if (pending.trim()) {
                handle(pending);
              }

              break;
            }

            pending += decoder.decode(value, {
              stream: true,
            });

            const lines = pending.split("\n");

            pending = lines.pop() || "";

            lines.forEach(handle);
          }
        } finally {
          reader.releaseLock();
        }

        if (streamError) {
          throw new Error(streamError);
        }

        if (!gotDone) {
          throw new Error(
            "Jawaban terputus sebelum selesai."
          );
        }

        updateBot((m) => ({
          ...m,

          status: "complete",
        }));
      }
    } catch (e) {
      const stopped = controller.signal.aborted;

      const msg = stopped
        ? "Generasi dihentikan."
        : e instanceof Error
          ? e.message
          : "Terjadi kesalahan.";

      updateBot((m) => ({
        ...m,

        content:
          receivedText || m.content || msg,

        status: stopped ? "stopped" : "error",
      }));

      if (!stopped) {
        setError(msg);
      }
    } finally {
      requestRef.current = null;

      lock.current = false;

      setBusy(false);
    }
  }

  /* ==================================================
     REGENERATE ANSWER
  ================================================== */

  function regenerate(index: number) {
    if (disabled) return;

    let userIndex = index - 1;

    while (
      userIndex >= 0 &&
      messages[userIndex].role !== "user"
    ) {
      userIndex--;
    }

    const user = messages[userIndex];

    if (!user) return;

    void send(user.content, {
      messages: messages.slice(0, userIndex),

      attachment: user.attachment || null,

      options: user.options || {
        ...DEFAULT_OPTIONS,
      },
    });
  }

  /* ==================================================
     EDIT MESSAGE
  ================================================== */

  function editMessage(m: Message) {
    if (disabled) return;

    setEditId(m.id);

    setDraft(m.content);

    setAttachment(m.attachment || null);

    if (thread) {
      changeThread(thread.id, (t) => ({
        ...t,

        activeAttachment: null,
      }));
    }

    setOpts(
      m.options || {
        ...DEFAULT_OPTIONS,
      }
    );

    textRef.current?.focus();

    setError("");
  }

  /* ==================================================
     ENTER TO SEND
  ================================================== */

  function onKeyDown(
    e: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing
    ) {
      e.preventDefault();

      void send();
    }
  }

  /* ==================================================
     GROQ WHISPER TRANSCRIPTION
  ================================================== */

  async function transcribe(file: File) {
    if (file.size > LIMITS.audio) {
      setError("Audio maksimal 4 MB.");

      return;
    }

    setWorking("Mengubah suara ke teks...");

    setError("");

    try {
      const form = new FormData();

      form.append("file", file, file.name);

      const response = await fetch(
        basePath + "/api/transcribe",
        {
          method: "POST",

          body: form,
        }
      );

      const data = await response.json();

      if (
        !response.ok ||
        typeof data.text !== "string"
      ) {
        throw new Error(
          data.error || "Transkripsi gagal."
        );
      }

      setDraft((old) =>
        (old ? old + " " + data.text : data.text)
          .slice(0, LIMITS.message)
      );

      if (data.text.length > LIMITS.message) {
        setError(
          "Transkrip dipotong hingga 2.000 karakter."
        );
      }

      textRef.current?.focus();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Transkripsi gagal."
      );
    } finally {
      setWorking("");

      lock.current = false;
    }
  }

  /* ==================================================
     AUDIO FILE UPLOAD
  ================================================== */

  async function audioUpload(file?: File) {
    if (!file || disabled || lock.current) {
      return;
    }

    lock.current = true;

    setMenu("none");

    try {
      await transcribe(file);
    } finally {
      lock.current = false;

      if (audioRef.current) {
        audioRef.current.value = "";
      }
    }
  }

  /* ==================================================
     STOP RECORDING
  ================================================== */

  function stopRecording(cancel = false) {
    cancelVoiceRef.current = cancel;

    if (timerRef.current) {
      clearTimeout(timerRef.current);

      timerRef.current = null;
    }

    if (
      recorderRef.current?.state === "recording"
    ) {
      recorderRef.current.stop();
    }

    micRef.current
      ?.getTracks()
      .forEach((t) => t.stop());

    setRecording(false);
  }

  /* ==================================================
     MICROPHONE RECORDING
  ================================================== */

  async function toggleRecord() {
    if (recording) {
      stopRecording();

      return;
    }

    if (disabled || lock.current) return;

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "Mikrofon memerlukan HTTPS/localhost dan browser yang mendukungnya."
      );

      return;
    }

    lock.current = true;

    setWorking("Meminta akses mikrofon...");

    setError("");

    try {
      cancelVoiceRef.current = false;

      const media =
        await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

      micRef.current = media;

      if (cancelVoiceRef.current) {
        media
          .getTracks()
          .forEach((track) => track.stop());

        lock.current = false;

        setWorking("");

        return;
      }

      const mime = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((m) =>
        MediaRecorder.isTypeSupported(m)
      );

      const recorder = new MediaRecorder(
        media,

        mime
          ? {
              mimeType: mime,
            }
          : undefined
      );

      recorderRef.current = recorder;

      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size) {
          chunks.push(e.data);
        }
      };

      recorder.onerror = () => {
        cancelVoiceRef.current = true;

        stopRecording(true);

        lock.current = false;

        setWorking("");

        setError("Perekaman gagal.");
      };

      recorder.onstop = () => {
        media
          .getTracks()
          .forEach((track) => track.stop());

        micRef.current = null;

        recorderRef.current = null;

        setRecording(false);

        if (timerRef.current) {
          clearTimeout(timerRef.current);

          timerRef.current = null;
        }

        if (cancelVoiceRef.current) {
          lock.current = false;

          setWorking("");

          return;
        }

        const type =
          recorder.mimeType || "audio/webm";

        const extension = type.includes("mp4")
          ? "mp4"
          : type.includes("ogg")
            ? "ogg"
            : "webm";

        const file = new File(
          chunks,

          "nexa-voice." + extension,

          { type }
        );

        if (
          !file.size ||
          file.size > LIMITS.audio
        ) {
          lock.current = false;

          setWorking("");

          setError(
            "Rekaman kosong atau melebihi 4 MB."
          );

          return;
        }

        void transcribe(file);
      };

      recorder.start();

      setRecording(true);

      setWorking("");

      // Maksimal 60 detik per rekaman.

      timerRef.current = setTimeout(
        () => stopRecording(),
        60000
      );
    } catch {
      micRef.current
        ?.getTracks()
        .forEach((t) => t.stop());

      lock.current = false;

      setWorking("");

      setError(
        "Tidak dapat mengakses mikrofon. Periksa izin browser."
      );
    }
  }

  /* ==================================================
     CLOSE CHAT
  ================================================== */

  function closeChat() {
    setOpen(false);

    setMenu("none");

    setHint(false);

    cancelVoiceRef.current = true;

    if (recording) {
      stopRecording(true);
    }

    if (
      typeof speechSynthesis !== "undefined"
    ) {
      speechSynthesis.cancel();

      setSpeaking("");
    }
  }

  /* ==================================================
     COPY ANSWER
  ================================================== */

  async function copy(m: Message) {
    try {
      await navigator.clipboard.writeText(
        m.content
      );

      setCopied(m.id);

      setTimeout(() => {
        setCopied((x) =>
          x === m.id ? "" : x
        );
      }, 1500);
    } catch {
      setError(
        "Clipboard tidak tersedia. Salin teks secara manual."
      );
    }
  }

  /* ==================================================
     READ ALOUD
  ================================================== */

  function readAloud(m: Message) {
    if (
      typeof speechSynthesis === "undefined"
    ) {
      setError(
        "Browser tidak mendukung pembacaan suara."
      );

      return;
    }

    speechSynthesis.cancel();

    if (speaking === m.id) {
      setSpeaking("");

      return;
    }

    const clean = m.content
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#*_]/g, "")
      .slice(0, 6000);

    const utterance =
      new SpeechSynthesisUtterance(clean);

    utterance.lang = "id-ID";

    const voice = speechSynthesis
      .getVoices()
      .find((v) =>
        v.lang.toLowerCase().startsWith("id")
      );

    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = utterance.onerror = () => {
      setSpeaking((old) =>
        old === m.id ? "" : old
      );
    };

    setSpeaking(m.id);

    speechSynthesis.speak(utterance);
  }

  /* ==================================================
     FEEDBACK
  ================================================== */

  function feedback(
    m: Message,

    value: "up" | "down"
  ) {
    if (thread) {
      changeThread(thread.id, (t) => ({
        ...t,

        messages: t.messages.map((x) =>
          x.id === m.id
            ? {
                ...x,

                feedback:
                  x.feedback === value
                    ? undefined
                    : value,
              }
            : x
        ),
      }));
    }
  }

  /* ==================================================
     EXPORT CHAT
  ================================================== */

  async function exportChat(
    format: "txt" | "pdf" | "docx"
  ) {
    if (!thread) return;

    const text = messages
      .map(
        (m) =>
          (m.role === "user"
            ? "Anda"
            : "Tanya Si Aziz") +
          ":\n" +
          m.content +
          (m.attachment
            ? "\n[Lampiran: " +
              m.attachment.name +
              "]"
            : "")
      )
      .join("\n\n");

    try {
      await downloadArtifact({
        name: "nexa-chat",

        title: thread.title,

        format,

        text: text || "Belum ada percakapan.",
      });
    } catch {
      setError("Gagal menyiapkan ekspor.");
    }

    setMenu("none");
  }

  /* ==================================================
     CLEAR ALL CHAT HISTORY
  ================================================== */

  function clearHistory() {
    if (
      disabled ||
      !window.confirm(
        "Hapus semua riwayat percakapan Tanya Si Aziz?"
      )
    ) {
      return;
    }

    const fresh = newThread();

    setThreads([fresh]);

    setCurrentId(fresh.id);

    resetComposer();

    void writeState(null).catch(() => {
      setError(
        "Gagal menghapus penyimpanan lokal."
      );
    });
  }

  /* ==================================================
     MENU MANAGEMENT
  ================================================== */

  function toggleMenu(m: typeof menu) {
    setMenu((old) =>
      old === m ? "none" : m
    );
  }

  const selectedTool = TOOLS.find(
    (t) => t.id === opts.tool
  )!;

  const ModeIcon = toolIcons[opts.tool];

  /* ==================================================
     MAIN USER INTERFACE
  ================================================== */

  return (
    <div
      className="nexa-widget nexa-pro-root"
      data-theme={theme}
    >
      {open && (
        <section
          className="nexa-window nexa-pro-window"
          aria-label="Tanya Si Aziz"
        >
          {/* =====================================
              CHAT HEADER
          ====================================== */}

          <header className="nexa-header nexa-pro-header">

            <div className="nexa-brand">

              <div className="nexa-logo">

                <MessageCircle size={22} />

                <Sparkles
                  className="nexa-logo-sparkle"
                  size={11}
                />

              </div>

              <div className="nexa-brand-info">

                <strong>Tanya Si Aziz</strong>

                <span>
                  <i />
                  Asisten portofolio
                </span>

              </div>

            </div>

            <div className="nexa-header-actions">

              {/* HISTORY */}

              <button
                type="button"
                className="nexa-icon-button"
                title="Riwayat chat"
                aria-label="Riwayat chat"
                onClick={() =>
                  toggleMenu("history")
                }
              >
                <History size={18} />
              </button>

              {/* NEW CHAT */}

              <button
                type="button"
                className="nexa-icon-button"
                title="New chat"
                aria-label="Percakapan baru"
                disabled={disabled}
                onClick={startNewChat}
              >
                <Plus size={19} />
              </button>

              {/* SETTINGS */}

              <button
                type="button"
                className="nexa-icon-button"
                title="Pengaturan"
                aria-label="Pengaturan"
                onClick={() =>
                  toggleMenu("settings")
                }
              >
                <Settings2 size={18} />
              </button>

              {/* CLOSE */}

              <button
                type="button"
                className="nexa-icon-button"
                title="Tutup"
                aria-label="Tutup chatbot"
                onClick={closeChat}
              >
                <X size={19} />
              </button>

            </div>

          </header>

{/* =====================================
    CHAT HISTORY PANEL
====================================== */}

{menu === "history" && (
  <aside className="nexa-top-panel nexa-history-panel">

    <div className="nexa-panel-title">
      <strong>Riwayat percakapan</strong>

      <button
        type="button"
        className="nexa-icon-button"
        onClick={() => setMenu("none")}
        aria-label="Tutup riwayat"
      >
        <X size={16} />
      </button>
    </div>

    <p className="nexa-muted">
      Tersimpan di browser ini. Gambar dan teks
      dokumen asli tidak disimpan setelah reload.
    </p>

    {threads.map((t) => (
      <div
        key={t.id}
        className="nexa-history-row"
        data-active={t.id === thread?.id}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => selectThread(t)}
        >
          <MessageCircle size={15} />
          <span>{t.title}</span>
        </button>

        <button
          type="button"
          className="nexa-icon-button"
          disabled={disabled}
          title="Hapus chat"
          aria-label={"Hapus " + t.title}
          onClick={() => deleteThread(t)}
        >
          <Trash2 size={15} />
        </button>
      </div>
    ))}
  </aside>
)}

{/* =====================================
    SETTINGS PANEL
====================================== */}

<aside
  className="nexa-top-panel nexa-settings-panel"
  data-open={menu === "settings"}
  aria-hidden={menu !== "settings"}
  inert={menu !== "settings"}
>
  {/* HEADER */}

  <div className="nexa-panel-title">
    <strong>Pengaturan</strong>

    <button
      type="button"
      className="nexa-icon-button"
      onClick={() => setMenu("none")}
      aria-label="Tutup pengaturan"
    >
      <X size={17} />
    </button>
  </div>

  {/* HISTORY SETTINGS */}

  <div className="nexa-settings-section">

    <label className="nexa-setting">
      <span>Simpan riwayat pada perangkat</span>

      <input
        type="checkbox"
        checked={historyEnabled}
        onChange={(e) =>
          setHistoryEnabled(e.target.checked)
        }
      />
    </label>

    <p className="nexa-muted">
      Riwayat percakapan disimpan secara lokal
      agar konteks chat tetap tersedia.
    </p>

  </div>

  {/* THEME SETTINGS */}

  <div className="nexa-settings-section">
    <label className="nexa-setting" htmlFor="nexa-theme-select">
      <span>Tampilan</span>
      <select
        id="nexa-theme-select"
        value={theme}
        onChange={(e) => {
          if (isNexaTheme(e.target.value)) {
            setTheme(e.target.value);
          }
        }}
        aria-label="Pilih tema tampilan"
      >
        <option value="light">Terang</option>
        <option value="dark">Gelap</option>
        <option value="auto">Ikuti sistem</option>
      </select>
    </label>
  </div>

  {/* EXPORT */}

  <div className="nexa-settings-section">

    <div className="nexa-section-heading">
      Ekspor percakapan
    </div>

    <div className="nexa-setting-actions">
      {(["txt", "pdf", "docx"] as const).map((f) => (
        <button
          key={f}
          type="button"
          className="nexa-small-btn"
          onClick={() => void exportChat(f)}
        >
          <Download size={15} />
          {f.toUpperCase()}
        </button>
      ))}
    </div>

  </div>

  {/* DELETE HISTORY */}

  <div className="nexa-settings-section">

    <button
      type="button"
      className="nexa-small-btn nexa-danger"
      disabled={disabled}
      onClick={clearHistory}
    >
      <Trash2 size={15} />
      Hapus semua riwayat
    </button>

  </div>

  {/* ABOUT */}

  <div className="nexa-about">

    <div className="nexa-about-heading">
      Tentang aplikasi
    </div>

    <div className="nexa-about-card">

      <div className="nexa-about-header">

        <div className="nexa-about-logo">
          <MessageCircle size={21} strokeWidth={1.8} />
          <Sparkles size={11} />
        </div>

        <div className="nexa-about-info">
          <strong>Tanya Si Aziz</strong>
          <span>Asisten virtual Abdul Aziz</span>
        </div>

        <span className="nexa-version">
          v2.0.0
        </span>

      </div>

      <p>
        Teman digital untuk berdiskusi,
        mencari informasi, menganalisis
        dokumen, dan membantu berbagai
        kebutuhan secara praktis.
      </p>

      <div className="nexa-about-footer">
        <span>Powered by Tanya Si Aziz</span>
        <span>© 2026</span>
      </div>

    </div>

  </div>

</aside>

{/* =====================================
    MESSAGE AREA
====================================== */}

<main
  className="nexa-messages nexa-pro-messages"
  ref={messageArea}
  onScroll={(e) => {
    const el = e.currentTarget;

    nearBottom.current =
      el.scrollHeight -
        el.scrollTop -
        el.clientHeight <
      100;
  }}
  aria-busy={busy}
  onClick={() => {
    if (
      menu === "attach" ||
      menu === "tools"
    ) {
      setMenu("none");
    }
  }}
>



            {/* WELCOME SCREEN */}

            {!messages.length && (
              <div className="nexa-welcome">

                <div className="nexa-welcome-icon">

                  <Sparkles size={29} />

                </div>

                <h2>
                  Ada yang bisa gue bantu?
                </h2>

                <NexaArtifacts
                  answer={initial}
                  complete
                />

                <div className="nexa-suggestion-list">

                  {suggestions.map((s) => (
                    <button
                      type="button"
                      key={s}
                      disabled={disabled}
                      onClick={() =>
                        void send(s)
                      }
                    >
                      {s}

                      <ArrowUpRight size={14} />

                    </button>
                  ))}

                </div>

              </div>
            )}

            {/* CHAT MESSAGES */}

            {messages.map((m, i) => (
              <article
                key={m.id}
                className={
                  "nexa-message-row " + m.role
                }
              >

                {m.role === "assistant" && (
                  <div className="nexa-avatar">
                    AZ
                  </div>
                )}

                <div className="nexa-message-content">

                  {/* MESSAGE NAME */}

                  <div className="nexa-message-name">

                    {m.role === "assistant"
                      ? "TANYA SI AZIZ"
                      : "YOU"}

                    {m.mode === "vision" && (
                      <span className="nexa-chip">

                        <ImageIcon size={12} />

                        Vision

                      </span>
                    )}

                    {m.mode === "document" && (
                      <span className="nexa-chip">

                        <FileText size={12} />

                        Dokumen

                      </span>
                    )}

                  </div>

                  {/* BUBBLE */}

                  <div className="nexa-bubble">

                    {/* ATTACHED FILE */}

                    {m.attachment && (
                      <div className="nexa-message-attachment">

                        {m.attachment.kind ===
                        "image" ? (
                          <img
                            src={m.attachment.dataUrl}
                            alt={m.attachment.name}
                          />
                        ) : (
                          <FileText size={23} />
                        )}

                        <span>
                          {m.attachment.name}
                        </span>

                      </div>
                    )}

                    {/* AI ANSWER */}

                    {m.role === "assistant" ? (
                      m.content ? (
                        <NexaArtifacts
                          answer={m.content}
                          complete={
                            m.status === "complete"
                          }
                        />
                      ) : (
                        <div
                          className="nexa-loading"
                          role="status"
                          aria-label="AI sedang memproses"
                        >
                          <span />
                          <span />
                          <span />
                        </div>
                      )
                    ) : (
                      <p>{m.content}</p>
                    )}

                    {/* STREAMING CURSOR */}

                    {m.role === "assistant" &&
                      busy &&
                      i === messages.length - 1 &&
                      m.content && (
                        <span className="nexa-stream-cursor" />
                      )}

                    {/* ERROR STATUS */}

                    {m.status === "error" && (
                      <small className="nexa-status-note">
                        Jawaban belum selesai /
                        mengalami kendala.
                      </small>
                    )}

                    {m.status === "stopped" && (
                      <small className="nexa-status-note">
                        Generasi dihentikan.
                      </small>
                    )}

                  </div>

                  {/* =================================
                      WEB SEARCH SOURCES
                  ================================== */}

                  {!!m.sources?.length && (
                    <details className="nexa-sources">

                      <summary>

                        <Globe size={13} />

                        {m.sources.length} sumber

                      </summary>

                      {m.sources
                        .filter((s) =>
                          /^https?:\/\//i.test(s.url)
                        )
                        .map((s) => (
                          <a
                            key={s.url}
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {s.title}

                            <ArrowUpRight size={13} />

                          </a>
                        ))}

                    </details>
                  )}

                  {/* =================================
                      AI ANSWER ACTIONS
                  ================================== */}

                  {m.role === "assistant" &&
                    m.content &&
                    (!busy ||
                      i !== messages.length - 1) && (
                      <div className="nexa-answer-actions">

                        {/* COPY */}

                        <button
                          type="button"
                          title={
                            copied === m.id
                              ? "Tersalin"
                              : "Salin jawaban"
                          }
                          aria-label="Salin jawaban"
                          onClick={() =>
                            void copy(m)
                          }
                        >
                          {copied === m.id ? (
                            <Check size={15} />
                          ) : (
                            <Copy size={15} />
                          )}
                        </button>

                        {/* LIKE */}

                        <button
                          type="button"
                          title="Jawaban membantu"
                          aria-label="Suka jawaban"
                          data-active={
                            m.feedback === "up"
                          }
                          onClick={() =>
                            feedback(m, "up")
                          }
                        >
                          <ThumbsUp size={15} />
                        </button>

                        {/* DISLIKE */}

                        <button
                          type="button"
                          title="Jawaban kurang membantu"
                          aria-label="Tidak suka jawaban"
                          data-active={
                            m.feedback === "down"
                          }
                          onClick={() =>
                            feedback(m, "down")
                          }
                        >
                          <ThumbsDown size={15} />
                        </button>

                        {/* READ ALOUD */}

                        <button
                          type="button"
                          title={
                            speaking === m.id
                              ? "Hentikan suara"
                              : "Bacakan jawaban"
                          }
                          aria-label={
                            speaking === m.id
                              ? "Hentikan suara"
                              : "Bacakan jawaban"
                          }
                          onClick={() =>
                            readAloud(m)
                          }
                        >
                          {speaking === m.id ? (
                            <VolumeX size={15} />
                          ) : (
                            <Volume2 size={15} />
                          )}
                        </button>

                        {/* REGENERATE */}

                        <button
                          type="button"
                          title="Buat ulang jawaban"
                          aria-label="Buat ulang jawaban"
                          disabled={disabled}
                          onClick={() =>
                            regenerate(i)
                          }
                        >
                          <RefreshCw size={15} />
                        </button>

                        {copied === m.id && (
                          <span role="status">
                            Tersalin
                          </span>
                        )}

                      </div>
                    )}

                  {/* EDIT USER MESSAGE */}

                  {m.role === "user" && (
                    <div className="nexa-answer-actions">

                      <button
                        type="button"
                        title="Edit dan kirim ulang"
                        aria-label="Edit pesan"
                        disabled={disabled}
                        onClick={() =>
                          editMessage(m)
                        }
                      >
                        <Pencil size={14} />
                      </button>

                    </div>
                  )}

                </div>

              </article>
            ))}

            <div ref={bottomRef} />

          </main>

          {/* =====================================
              CHAT FOOTER
          ====================================== */}

          <footer className="nexa-footer nexa-pro-footer">

            {/* ERROR ALERT */}

            {error && (
              <div
                className="nexa-error"
                role="alert"
              >

                <AlertCircle size={15} />

                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Tutup error"
                >
                  <X size={15} />
                </button>

              </div>
            )}

            {/* EDIT MODE */}

            {editId && (
              <div className="nexa-context-chip">

                <Pencil size={13} />

                Mengedit pesan · setelahnya
                akan diganti

                <button
                  type="button"
                  onClick={resetComposer}
                  aria-label="Batalkan edit"
                >
                  <X size={14} />
                </button>

              </div>
            )}

            {/* ACTIVE ATTACHMENT CONTEXT */}

            {active && !attachment && (
              <div className="nexa-context-chip">

                {active.kind === "image" ? (
                  <ImageIcon size={14} />
                ) : (
                  <FileText size={14} />
                )}

                <span>
                  Konteks aktif: {active.name}
                </span>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={detach}
                  aria-label="Lepas konteks"
                >
                  <X size={14} />
                </button>

              </div>
            )}

            {/* HIDDEN IMAGE/DOCUMENT INPUT */}

            <input
              type="file"
              ref={pickerRef}
              hidden
              accept="image/jpeg,image/png,image/webp,.pdf,.docx,.txt,.csv,.md"
              onChange={(e) => {
                const f = e.target.files?.[0];

                e.target.value = "";

                void handleFile(f);
              }}
            />

            {/* HIDDEN AUDIO INPUT */}

            <input
              type="file"
              ref={audioRef}
              hidden
              accept=".mp3,.wav,.m4a,.mp4,.ogg,.webm,.flac,.mpeg,.mpga"
              onChange={(e) => {
                const f = e.target.files?.[0];

                e.target.value = "";

                void audioUpload(f);
              }}
            />

            {/* =====================================
                CHAT INPUT FORM
            ====================================== */}

            <form
              className={
                "nexa-input-box nexa-pro-input" +
                (dragging ? " is-dragging" : "")
              }
              onSubmit={(e: FormEvent) => {
                e.preventDefault();

                void send();
              }}
              onDragOver={(e) => {
                e.preventDefault();

                if (!disabled) {
                  setDragging(true);
                }
              }}
              onDragLeave={() =>
                setDragging(false)
              }
              onDrop={(e) => {
                e.preventDefault();

                setDragging(false);

                void handleFile(
                  e.dataTransfer.files[0]
                );
              }}
            >

              {/* ATTACHMENT PREVIEW */}

              {attachment && (
                <div className="nexa-attachment-preview">

                  {attachment.kind === "image" ? (
                    <img
                      src={attachment.dataUrl}
                      alt="Preview gambar"
                    />
                  ) : (
                    <div className="nexa-doc-icon">
                      <FileText size={25} />
                    </div>
                  )}

                  <div>

                    <strong>
                      {attachment.name}
                    </strong>

                    <span>
                      {formatSize(attachment.size)}

                      {" · "}

                      {attachment.kind ===
                        "document" &&
                      attachment.truncated
                        ? "Sebagian teks diproses"
                        : "Siap dikirim"}
                    </span>

                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    className="nexa-icon-button"
                    title="Hapus lampiran"
                    aria-label="Hapus lampiran"
                    onClick={detach}
                  >
                    <X size={16} />
                  </button>

                </div>
              )}

              {/* LOADING ATTACHMENT */}

              {working && (
                <div className="nexa-working">

                  <LoaderCircle
                    size={14}
                    className="nexa-spin"
                  />

                  {working}

                </div>
              )}

              {/* RECORDING STATUS */}

              {recording && (
                <div className="nexa-working">

                  <span className="nexa-record-dot" />

                  Merekam suara · maks. 60 detik

                  <button
                    type="button"
                    className="nexa-small-btn"
                    onClick={() =>
                      stopRecording(true)
                    }
                  >
                    Batal
                  </button>

                </div>
              )}

              {/* TEXT INPUT */}

              <textarea
                rows={1}
                ref={textRef}
                value={draft}
                maxLength={LIMITS.message}
                disabled={busy}
                onChange={(e) => {
                  setDraft(e.target.value);

                  e.target.style.height = "auto";

                  e.target.style.height =
                    Math.min(
                      e.target.scrollHeight,
                      110
                    ) + "px";
                }}
                onKeyDown={onKeyDown}
                onPaste={onPaste}
                placeholder={
                  active
                    ? "Tanya tentang lampiran..."
                    : toolHints[opts.tool]
                }
                aria-label="Ketik pesan"
              />

              {/* ===================================
                  INPUT TOOLBAR
              ==================================== */}

              <div className="nexa-composer-toolbar">

                <div className="nexa-composer-left">

                  {/* ATTACHMENT DROPDOWN */}

                  <div className="nexa-dropdown">

                    <button
                      type="button"
                      className="nexa-icon-button nexa-attach-button"
                      aria-label="Tambah lampiran"
                      title="Tambah lampiran"
                      disabled={disabled}
                      onClick={() =>
                        toggleMenu("attach")
                      }
                    >
                      <Plus size={22} />
                    </button>

                    {menu === "attach" && (
                      <div className="nexa-menu">

                        {/* UPLOAD IMAGE */}

                        <button
                          type="button"
                          onClick={() => {
                            setMenu("none");

                            if (pickerRef.current) {
                              pickerRef.current.accept =
                                "image/jpeg,image/png,image/webp";

                              pickerRef.current.click();
                            }
                          }}
                        >

                          <ImageIcon size={17} />

                          <div>

                            Upload gambar

                            <small>
                              JPG, PNG, WEBP
                            </small>

                          </div>

                        </button>

                        {/* UPLOAD DOCUMENT */}

                        <button
                          type="button"
                          onClick={() => {
                            setMenu("none");

                            if (pickerRef.current) {
                              pickerRef.current.accept =
                                ".pdf,.docx,.txt,.csv,.md";

                              pickerRef.current.click();
                            }
                          }}
                        >

                          <FileText size={17} />

                          <div>

                            Upload dokumen

                            <small>
                              PDF, Word, TXT, CSV
                            </small>

                          </div>

                        </button>

                        {/* UPLOAD AUDIO */}

                        <button
                          type="button"
                          onClick={() => {
                            setMenu("none");

                            audioRef.current?.click();
                          }}
                        >

                          <AudioLines size={17} />

                          <div>

                            Upload audio

                            <small>
                              Transkripsi suara
                            </small>

                          </div>

                        </button>

                      </div>
                    )}

                  </div>

                  {/* =================================
                      AI TOOLS DROPDOWN
                  ================================== */}

                  <div className="nexa-dropdown">

                    <button
                      type="button"
                      className="nexa-tool-button"
                      disabled={disabled}
                      onClick={() =>
                        toggleMenu("tools")
                      }
                      aria-label="Pilih tools"
                    >

                      <ModeIcon size={16} />

                      <span>
                        {opts.tool === "chat"
                          ? "Tools"
                          : selectedTool.label}
                      </span>

                      <ChevronDown size={12} />

                    </button>

                    {menu === "tools" && (
                      <div className="nexa-menu nexa-tool-menu">

                        <div className="nexa-menu-title">
                          Pilih kemampuan
                        </div>

                        {TOOLS.map((t) => {
                          const Icon =
                            toolIcons[t.id];

                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setOpts((o) => ({
                                  ...o,

                                  tool: t.id,
                                }));

                                setMenu("none");
                              }}
                            >

                              <Icon size={17} />

                              <div>

                                {t.label}

                                <small>
                                  {t.description}
                                </small>

                              </div>

                              {opts.tool === t.id && (
                                <Check size={14} />
                              )}

                            </button>
                          );
                        })}

                        {/* WEB SEARCH */}

                        <div className="nexa-tool-options">

                          <label>

                            <Globe size={16} />

                            Web Search

                            <select
                              value={opts.search}
                              onChange={(e) =>
                                setOpts((o) => ({
                                  ...o,

                                  search:
                                    e.target
                                      .value as ChatOptions["search"],
                                }))
                              }
                            >
                              <option value="auto">
                                Auto
                              </option>

                              <option value="on">
                                On
                              </option>

                              <option value="off">
                                Off
                              </option>
                            </select>

                          </label>

                          {/* DEEP THINK */}

                          <label>

                            <Brain size={16} />

                            Deep Think

                            <input
                              type="checkbox"
                              checked={opts.deep}
                              onChange={(e) =>
                                setOpts((o) => ({
                                  ...o,

                                  deep: e.target.checked,
                                }))
                              }
                            />

                          </label>

                        </div>

                      </div>
                    )}

                  </div>

                  {/* ACTIVE DEEP THINK */}

                  {opts.deep && (
                    <span
                      className="nexa-mode-icon"
                      title="Deep Think aktif"
                    >
                      <Brain size={15} />
                    </span>
                  )}

                  {/* ACTIVE WEB SEARCH */}

                  {opts.search === "on" && (
                    <span
                      className="nexa-mode-icon"
                      title="Web Search aktif"
                    >
                      <Globe size={15} />
                    </span>
                  )}

                </div>

                {/* =================================
                    RIGHT SIDE INPUT ACTIONS
                ================================== */}

                <div className="nexa-composer-right">

                  {/* MICROPHONE BUTTON */}

                  <button
                    type="button"
                    className={
                      "nexa-icon-button" +
                      (recording
                        ? " is-recording"
                        : "")
                    }
                    disabled={busy || !!working}
                    aria-label={
                      recording
                        ? "Selesai merekam"
                        : "Input suara"
                    }
                    title={
                      recording
                        ? "Selesai merekam"
                        : "Input suara"
                    }
                    onClick={() =>
                      void toggleRecord()
                    }
                  >
                    {recording ? (
                      <Square size={18} />
                    ) : (
                      <Mic size={19} />
                    )}
                  </button>

                  {/* SEND / STOP GENERATING */}

                  {busy ? (
                    <button
                      type="button"
                      className="nexa-send-button"
                      aria-label="Stop generating"
                      title="Hentikan jawaban"
                      onClick={() =>
                        requestRef.current?.abort()
                      }
                    >

                      <Square
                        size={17}
                        fill="currentColor"
                      />

                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="nexa-send-button"
                      disabled={
                        disabled ||
                        (!draft.trim() && !active)
                      }
                      aria-label="Kirim pesan"
                    >

                      <ArrowUp size={21} />

                    </button>
                  )}

                </div>

              </div>

            </form>

            {/* DISCLAIMER */}

            <div className="nexa-disclaimer">
              AI bisa salah. Jangan kirim data
              pribadi atau rahasia.
            </div>

          </footer>

        </section>
      )}

      {/* =========================================
          FLOATING GREETING
      ========================================== */}

      {!open && hint && (
        <div className="nexa-launcher-hint">

          <Sparkles size={19} />

          <div>

            <strong>Yuk, ngobrol!</strong>

            <span>
              Ada yang ingin ditanyakan?
            </span>

          </div>

          <button
            type="button"
            aria-label="Tutup ajakan"
            onClick={() => setHint(false)}
          >
            <X size={15} />
          </button>

        </div>
      )}

      {/* =========================================
          FLOATING CHAT LAUNCHER
      ========================================== */}

      <button
        type="button"
        className={
          "nexa-launcher" +
          (open ? " active" : "")
        }
        aria-label={
          open ? "Tutup Nexa" : "Buka Nexa"
        }
        aria-expanded={open}
        onClick={() => {
          if (open) {
            closeChat();
          } else {
            setOpen(true);

            setHint(false);
          }
        }}
      >
        {open ? (
          <X size={25} />
        ) : (
          <MessageCircle size={25} />
        )}
      </button>

    </div>
  );
}
