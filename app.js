const form = document.querySelector("#chatForm");
const input = document.querySelector("#prompt");
const messagesEl = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const sendBtn = document.querySelector("#sendBtn");
const historyEl = document.querySelector("#history");
let messages = [];
let chats = JSON.parse(localStorage.getItem("neural-chats") || "[]");
let activeId = null;
let busy = false;

function saveChat() {
  if (!messages.length) return;
  if (!activeId) activeId = crypto.randomUUID();
  const first = messages.find(m => m.role === "user")?.content || "Новый чат";
  const existing = chats.findIndex(c => c.id === activeId);
  const item = { id: activeId, title: first.slice(0, 34), messages };
  if (existing >= 0) chats[existing] = item; else chats.unshift(item);
  chats = chats.slice(0, 40);
  localStorage.setItem("neural-chats", JSON.stringify(chats));
  renderHistory();
}
function renderHistory() {
  historyEl.innerHTML = "";
  chats.forEach(chat => {
    const el = document.createElement("div");
    el.className = "history-item" + (chat.id === activeId ? " active" : "");
    el.textContent = chat.title;
    el.title = chat.title;
    el.onclick = () => loadChat(chat.id);
    historyEl.append(el);
  });
}
function loadChat(id) {
  const chat = chats.find(c => c.id === id);
  if (!chat) return;
  activeId = id; messages = [...chat.messages]; renderMessages(); renderHistory();
}
function newChat() {
  activeId = null; messages = []; renderMessages(); input.focus(); renderHistory();
}
function renderMessages() {
  welcome.style.display = messages.length ? "none" : "block";
  messagesEl.innerHTML = "";
  messages.forEach(m => addMessage(m.role, m.content));
  document.querySelector("#conversation").scrollTop = 999999;
}
function addMessage(role, content, typing = false) {
  const wrap = document.createElement("div");
  wrap.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar"; avatar.textContent = role === "user" ? "Я" : "✳";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (typing) { bubble.classList.add("typing"); bubble.textContent = "Нейросеть думает"; }
  else bubble.textContent = content;
  if (role === "user") { wrap.append(bubble, avatar); } else { wrap.append(avatar, bubble); }
  messagesEl.append(wrap);
  document.querySelector("#conversation").scrollTop = 999999;
  return wrap;
}
async function sendMessage(text) {
  const content = text.trim();
  if (!content || busy) return;
  busy = true; sendBtn.disabled = true;
  welcome.style.display = "none";
  messages.push({ role: "user", content });
  addMessage("user", content);
  input.value = ""; input.style.height = "auto";
  const typing = addMessage("assistant", "", true);
  try {
    const response = await fetch("/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Ошибка запроса");
    messages.push({ role: "assistant", content: data.reply });
    typing.remove(); addMessage("assistant", data.reply); saveChat();
  } catch (error) {
    typing.remove();
    addMessage("assistant", `Не удалось получить ответ: ${error.message}`);
  } finally { busy = false; sendBtn.disabled = false; input.focus(); }
}
form.addEventListener("submit", e => { e.preventDefault(); sendMessage(input.value); });
input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
});
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; });
document.querySelector("#newChat").onclick = newChat;
document.querySelector("#clearChat").onclick = newChat;
document.querySelectorAll(".suggestion").forEach(btn => btn.onclick = () => sendMessage(btn.dataset.prompt));
document.querySelector("#menuToggle").onclick = () => document.querySelector(".sidebar").classList.toggle("open");
renderHistory();
