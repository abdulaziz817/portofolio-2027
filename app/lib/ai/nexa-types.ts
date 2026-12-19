
/* ==================================================
   NEXA AI - SHARED TYPES AND CONFIGURATION
================================================== */

/* ==================================================
   AI TOOLS
================================================== */

export type Tool =
  | "chat"
  | "chart"
  | "preview"
  | "file"
  | "python"
  | "action";

/* ==================================================
   WEB SEARCH MODES
================================================== */

export type Search =
  | "auto"
  | "on"
  | "off";

/* ==================================================
   ASSISTANT MODES
================================================== */

export type Mode =
  | "portfolio"
  | "general"
  | "greeting"
  | "vision"
  | "document";

/* ==================================================
   WEB SEARCH SOURCE
================================================== */

export type Source = {
  title: string;
  url: string;
};

/* ==================================================
   FILE ATTACHMENTS
================================================== */

export type Attachment =
  | {
      kind: "image";
      name: string;
      size: number;
      dataUrl: string;
    }
  | {
      kind: "document";
      name: string;
      size: number;
      text: string;
      truncated: boolean;
    };

/* ==================================================
   CHAT MESSAGE
================================================== */

export type Message = {
  id: string;

  role: "user" | "assistant";

  content: string;

  attachment?: Attachment;

  sources?: Source[];

  mode?: Mode;

  status?:
    | "complete"
    | "stopped"
    | "error";

  feedback?: "up" | "down";

  options?: ChatOptions;
};

/* ==================================================
   CHAT OPTIONS
================================================== */

export type ChatOptions = {
  tool: Tool;

  search: Search;

  deep: boolean;
};

/* ==================================================
   CHAT API REQUEST
================================================== */

export type ChatRequest = {
  message: string;

  image?: string | null;

  document?: {
    name: string;
    text: string;
  } | null;

  history?: {
    role: "user" | "assistant";
    content: string;
  }[];

  tool?: Tool;

  search?: Search;

  deep?: boolean;

  stream?: boolean;
};

/* ==================================================
   REAL-TIME CHAT EVENTS
================================================== */

export type ChatEvent =
  | {
      type: "meta";
      mode: Mode;
      sources: Source[];
    }
  | {
      type: "delta";
      text: string;
    }
  | {
      type: "done";
    }
  | {
      type: "error";
      message: string;
    };

/* ==================================================
   FILE SIZE AND TOKEN LIMITS
================================================== */

export const LIMITS = {
  // Maksimal ukuran gambar: 2 MB.

  image: 2 * 1024 * 1024,

  // Maksimal ukuran audio: 4 MB.

  audio: 4 * 1024 * 1024,

  // Maksimal ukuran dokumen: 8 MB.

  document: 8 * 1024 * 1024,

  // Maksimal teks dokumen yang dikirim ke AI.

  documentChars: 12_000,

  // Maksimal karakter dalam satu pertanyaan.

  message: 2000,

  // Maksimal karakter riwayat yang diproses server.

  historyChars: 5000,

  // Maksimal jumlah pesan riwayat dalam request.

  historyMessages: 8,
};

/* ==================================================
   SMART PORTFOLIO ACTIONS
================================================== */

export const ACTIONS = {

  about: {
    title: "Tentang Aziz",
    href: "/#about",
  },

  skills: {
    title: "Keahlian",
    href: "/#skills",
  },

  projects: {
    title: "Proyek",
    href: "/#projects",
  },

  web: {
    title: "Web Development",
    href: "/web-development",
  },

  design: {
    title: "Desain Grafis",
    href: "/desain-grafis",
  },

  photo: {
    title: "Fotografi",
    href: "/fotografi",
  },

  education: {
    title: "Pendidikan",
    href: "/#education",
  },

  experience: {
    title: "Pengalaman",
    href: "/#experience",
  },

  contact: {
    title: "Kontak",
    href: "/#contact",
  },

} as const;

/* ==================================================
   AVAILABLE AI TOOLS
================================================== */

export const TOOLS: {
  id: Tool;
  label: string;
  description: string;
}[] = [

  {
    id: "chat",

    label: "Chat",

    description: "Percakapan biasa",
  },

  {
    id: "chart",

    label: "Visualisasi data",

    description:
      "Grafik batang, garis, atau pie",
  },

  {
    id: "preview",

    label: "Live Preview",

    description:
      "HTML, CSS dan JavaScript",
  },

  {
    id: "file",

    label: "Buat file",

    description:
      "PDF, Word, Excel, CSV, TXT",
  },

  {
    id: "python",

    label: "Code Interpreter",

    description:
      "Python melalui Groq (opsional)",
  },

  {
    id: "action",

    label: "Smart Portfolio",

    description:
      "Tombol navigasi website",
  },

];

/* ==================================================
   DEFAULT CHAT SETTINGS
================================================== */

export const DEFAULT_OPTIONS: ChatOptions = {

  tool: "chat",

  search: "auto",

  deep: false,

};
