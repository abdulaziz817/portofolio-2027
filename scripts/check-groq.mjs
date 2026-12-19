const apiKey = process.env.GROQ_API_KEY?.trim();

const models = [
  {
    name: "TEXT",
    model:
      process.env.GROQ_MODEL?.trim() ||
      "openai/gpt-oss-120b",
  },
  {
    name: "VISION",
    model:
      process.env.GROQ_VISION_MODEL?.trim() ||
      "qwen/qwen3.8-27b",
  },
];

if (!apiKey) {
  console.error(
    "GROQ_API_KEY belum tersedia di .env.local."
  );

  process.exit(1);
}

const baseUrl = "https://api.groq.com/openai/v1";

const headers = {
  Authorization: `Bearer ${apiKey}`,
  "Content-Type": "application/json",
};

console.log("================================");
console.log("NEXA AI - GROQ API CHECK");
console.log("================================");
console.log("API key: Terdeteksi");

try {
  const response = await fetch(`${baseUrl}/models`, {
    headers,
    signal: AbortSignal.timeout(20000),
  });

  const data = await response.json().catch(() => ({}));

  console.log(
    "Daftar model: HTTP",
    response.status
  );

  if (!response.ok) {
    console.log(
      "Kode error:",
      data.error?.code || "Tidak tersedia"
    );

    if (response.status === 401) {
      process.exit(1);
    }
  } else {
    for (const item of models) {
      const available = data.data?.some(
        (model) => model.id === item.model
      );

      console.log(
        item.name,
        item.model,
        available
          ? "TERSEDIA"
          : "TIDAK TERCANTUM"
      );
    }
  }

  for (const item of models) {
    console.log("");
    console.log(`Menguji model ${item.name}...`);
    console.log(`Model: ${item.model}`);

    try {
      const response = await fetch(
        `${baseUrl}/chat/completions`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: item.model,
            messages: [
              {
                role: "user",
                content: "Jawab hanya: OK",
              },
            ],
            max_completion_tokens: 128,
            stream: false,
          }),
          signal: AbortSignal.timeout(30000),
        }
      );

      const data = await response.json().catch(
        () => ({})
      );

      console.log("HTTP Status:", response.status);

      if (response.ok) {
        console.log("Status: AKSES BERHASIL");
      } else {
        console.log("Status: GAGAL");

        console.log(
          "Kode error:",
          data.error?.code || "Tidak tersedia"
        );

        process.exitCode = 1;
      }
    } catch (error) {
      console.log("Request gagal:", error.name);
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error("Koneksi Groq gagal:", error.name);
  process.exitCode = 1;
}

console.log("");
console.log("================================");
console.log("PEMERIKSAAN SELESAI");
console.log("================================");