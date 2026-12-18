import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Добавь сообщение для отправки." });
    }
    if (!process.env.API_KEY || process.env.API_KEY === "вставь_новый_ключ") {
      return res.status(503).json({ error: "Сначала добавь API_KEY в файл .env и перезапусти сервер." });
    }

    const base = (process.env.API_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.API_MODEL || "gpt-4o-mini",
        messages: messages.slice(-30),
        temperature: 0.7
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data?.error?.message || `Ошибка API (${response.status})`;
      return res.status(response.status).json({ error: message });
    }
    res.json({ reply: data?.choices?.[0]?.message?.content || "Модель вернула пустой ответ." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Не удалось связаться с API. Проверь подключение и настройки." });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Neural Chat запущен: http://localhost:${port}`));
