export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Метод не поддерживается." });
  }
  try {
    const { messages } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Добавь сообщение для отправки." });
    }
    if (!process.env.API_KEY) {
      return res.status(503).json({ error: "На сервере не настроен API_KEY." });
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
      return res.status(response.status).json({
        error: data?.error?.message || `Ошибка API (${response.status})`
      });
    }
    return res.status(200).json({
      reply: data?.choices?.[0]?.message?.content || "Модель вернула пустой ответ."
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Не удалось связаться с API." });
  }
}
