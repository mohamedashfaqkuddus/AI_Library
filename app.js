// ─── DOM refs ───────────────────────────────
const messagesEl = document.getElementById('messages');
const inputEl = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const modelSelect = document.getElementById('modelSelect');
const modelName = document.getElementById('modelName');
const genreList = document.getElementById('genreList');
const genreCarousel = document.getElementById('genreCarousel');
const welcomeOverlay = document.getElementById('welcomeOverlay');
const welcomeEnter = document.getElementById('welcomeEnter');

const bookModal = document.getElementById('bookModal');
const modalTitle = document.getElementById('modalTitle');
const modalAuthor = document.getElementById('modalAuthor');
const modalGenre = document.getElementById('modalGenre');
const modalChat = document.getElementById('modalChat');
const modalCharacters = document.getElementById('modalCharacters');

let history = [];
let genres = [];
let currentModel = 'llama3';
let correctionEnabled = true;
let cachedCorrection = null;

const STORAGE_KEY = 'libai_archive';

// ─── Init ───────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadHistory();
  loadGenres();
  loadModels();
  checkConnection();
  setupAutoResize();
  setupWelcome();

  // Hide welcome if returning user
  if (localStorage.getItem('libai_visited')) {
    welcomeOverlay.classList.add('hidden');
  }
});

// ─── Welcome Screen ─────────────────────────
function setupWelcome() {
  welcomeEnter.addEventListener('click', () => {
    welcomeOverlay.classList.add('hidden');
    localStorage.setItem('libai_visited', 'true');
  });
  welcomeOverlay.querySelector('.welcome-card').addEventListener('click', (e) => e.stopPropagation());
  welcomeOverlay.addEventListener('click', () => {
    welcomeOverlay.classList.add('hidden');
    localStorage.setItem('libai_visited', 'true');
  });
}

// ─── Storage ────────────────────────────────
function loadHistory() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        history = parsed;
        renderMessages();
      }
    }
  } catch {}
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {}
}

// ─── Genres ─────────────────────────────────
async function loadGenres() {
  try {
    const res = await fetch('/api/genres');
    genres = await res.json();
    renderGenres();
    renderCarousel();
  } catch {}
}

function renderGenres() {
  genreList.innerHTML = '';
  for (const genre of genres) {
    const shelf = document.createElement('div');
    shelf.className = 'genre-shelf';

    const header = document.createElement('div');
    header.className = 'genre-shelf-header';
    header.innerHTML = `
      <span class="genre-name">${genre.emoji} ${genre.name}</span>
      <span class="genre-count">${genre.books.length}</span>
      <span class="genre-arrow">▶</span>
    `;
    header.addEventListener('click', () => {
      shelf.classList.toggle('open');
    });

    const booksDiv = document.createElement('div');
    booksDiv.className = 'genre-books';
    for (const book of genre.books) {
      const btn = document.createElement('button');
      btn.className = 'genre-book';
      btn.innerHTML = `${book.title} <span class="book-author">— ${book.author}</span>`;
      btn.addEventListener('click', () => openBookModal(book, genre));
      booksDiv.appendChild(btn);
    }

    shelf.appendChild(header);
    shelf.appendChild(booksDiv);
    genreList.appendChild(shelf);
  }
}

function renderCarousel() {
  genreCarousel.innerHTML = '';
  for (const genre of genres) {
    const chip = document.createElement('button');
    chip.className = 'genre-chip';
    chip.textContent = `${genre.emoji} ${genre.name}`;
    chip.addEventListener('click', () => {
      document.querySelectorAll('.genre-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      const prompt = `Tell me about ${genre.name} genre in classic literature. What are its defining characteristics, themes, and the best examples from our library?`;
      inputEl.value = prompt;
      sendMessage();
    });
    genreCarousel.appendChild(chip);
  }
}

// ─── Book Modal ─────────────────────────────
let currentBook = null;
let currentGenre = null;

function openBookModal(book, genre) {
  currentBook = book;
  currentGenre = genre;
  modalTitle.textContent = book.title;
  modalAuthor.textContent = `by ${book.author}`;
  modalGenre.textContent = `${genre.emoji} ${genre.name}`;
  bookModal.classList.remove('hidden');
}

document.querySelector('.modal-close').addEventListener('click', () => bookModal.classList.add('hidden'));
document.querySelector('.modal-backdrop').addEventListener('click', () => bookModal.classList.add('hidden'));

modalChat.addEventListener('click', () => {
  bookModal.classList.add('hidden');
  inputEl.value = `Tell me everything about ${currentBook.title} by ${currentBook.author} — its characters, plot, themes, and significance.`;
  sendMessage();
});

modalCharacters.addEventListener('click', () => {
  bookModal.classList.add('hidden');
  inputEl.value = `Who are the main characters in ${currentBook.title}? Describe each one in detail.`;
  sendMessage();
});

// ─── Models ─────────────────────────────────
async function loadModels() {
  try {
    const res = await fetch('/api/models');
    const models = await res.json();
    modelSelect.innerHTML = models
      .map((m) => `<option value="${m}" ${m === currentModel ? 'selected' : ''}>${m}</option>`)
      .join('');
    modelSelect.addEventListener('change', () => {
      currentModel = modelSelect.value;
      modelName.textContent = currentModel;
      checkConnection();
    });
  } catch {}
}

// ─── Markdown Renderer ──────────────────────
function mdToHtml(text) {
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // code blocks
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code class="lang-${lang}">${code.trim()}</code></pre>`;
  });

  // inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // headings
  html = html.replace(/^#### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

  // blockquote
  html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

  // horizontal rule
  html = html.replace(/^---+$/gm, '<hr>');

  // bold & italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // unordered list
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

  // links
  html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>');

  // paragraphs
  const lines = html.split('\n');
  let result = '';
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (inList) { result += '</ul>'; inList = false; }
      result += '\n';
      continue;
    }
    if (/^<(\/)?(h[1-4]|blockquote|hr|pre|details|summary|ul|ol|li|table|t[dhr]|a\s)/.test(line)) {
      if (inList && line.startsWith('</ul>')) { inList = false; }
      if (inList && line.startsWith('<li>')) { result += line + '\n'; continue; }
      if (inList) { result += '</ul>\n'; inList = false; }
      result += line + '\n';
      if (line.startsWith('<li>')) inList = true;
      continue;
    }
    if (inList) { result += '</ul>\n'; inList = false; }
    result += `<p>${line}</p>\n`;
  }
  if (inList) result += '</ul>';

  return result;
}

// ─── Render Messages ────────────────────────
function renderMessages() {
  messagesEl.innerHTML = '';

  if (history.length === 0) {
    messagesEl.innerHTML = `
      <div class="message ai welcome">
        <h1>📖 Welcome to the Reading Room</h1>
        <p class="welcome-highlight">"A reader lives a thousand lives before he dies..."</p>
        <p>I am the spirit of this library. Every book on these shelves breathes through me. Ask me about a character, a story, a theme — and I will bring it to life before your eyes.</p>
        <p>Browse a genre from the shelves to your left, or simply ask me anything.</p>
        <div class="suggestions">
          <div class="suggestions-title">Begin your journey</div>
          <button class="suggestion-item" data-prompt="Tell me about Prospero from The Tempest">👤 Prospero</button>
          <button class="suggestion-item" data-prompt="Talk like Sherlock Holmes and describe your latest case">🎭 Sherlock Holmes</button>
          <button class="suggestion-item" data-prompt="Explain the tragedy of Macbeth in full detail">👑 Macbeth</button>
          <button class="suggestion-item" data-prompt="Describe the world of Wuthering Heights">🌿 Wuthering Heights</button>
        </div>
      </div>
    `;
    attachSuggestionListeners();
    return;
  }

  for (const msg of history) {
    const div = document.createElement('div');
    div.className = `message ${msg.role}`;

    if (msg.role === 'ai') {
      div.innerHTML = mdToHtml(msg.content);

      const jsonMatch = msg.content.match(/```json\n?([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          const data = JSON.parse(jsonMatch[1]);
          if (data.actions && Array.isArray(data.actions)) {
            const suggDiv = document.createElement('div');
            suggDiv.className = 'suggestions';
            const title = document.createElement('div');
            title.className = 'suggestions-title';
            title.textContent = 'Continue Exploring';
            suggDiv.appendChild(title);
            for (const action of data.actions) {
              const btn = document.createElement('button');
              btn.className = 'suggestion-item';
              btn.textContent = action.label;
              btn.dataset.prompt = action.value;
              suggDiv.appendChild(btn);
            }
            div.appendChild(suggDiv);
          }
        } catch {}
      }
    } else {
      div.textContent = msg.content;
    }

    messagesEl.appendChild(div);
  }

  attachSuggestionListeners();
  scrollToBottom();
}

function attachSuggestionListeners() {
  document.querySelectorAll('.suggestion-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prompt = btn.dataset.prompt;
      if (prompt) {
        inputEl.value = prompt;
        sendMessage();
      }
    });
  });
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  });
}

// ─── Typing ─────────────────────────────────
function showTyping() {
  const div = document.createElement('div');
  div.className = 'message ai typing';
  div.id = 'typingIndicator';
  div.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
  messagesEl.appendChild(div);
  scrollToBottom();
}

function removeTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

// ─── Auto-Correct ───────────────────────────
async function autoCorrect(text) {
  if (!correctionEnabled || text.length < 4) return text;
  try {
    const res = await fetch('/api/correct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return text;
    const data = await res.json();
    if (data.corrected && data.corrected !== data.original) {
      cachedCorrection = { original: data.original, corrected: data.corrected };
    }
    return data.corrected || text;
  } catch {
    return text;
  }
}

// ─── Send ───────────────────────────────────
async function sendMessage() {
  let text = inputEl.value.trim();
  if (!text) return;

  inputEl.value = '';
  inputEl.style.height = 'auto';
  sendBtn.disabled = true;

  // Auto-correct
  const corrected = await autoCorrect(text);
  if (corrected !== text && cachedCorrection) {
    text = corrected;
  }
  cachedCorrection = null;

  history.push({ role: 'user', content: text });
  renderMessages();

  showTyping();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: history.slice(0, -1),
        model: currentModel,
      }),
    });

    removeTyping();

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Server error (${res.status})`);
    }

    const data = await res.json();
    history.push({ role: 'assistant', content: data.reply });
    saveHistory();
    renderMessages();
  } catch (err) {
    removeTyping();
    history.push({
      role: 'assistant',
      content: `*The library grows quiet. Dust motes float in the candlelight.*\n\nI apologize — I seem to have lost my connection to the shelves. Please ensure Ollama is running with \`ollama serve\` and try again.\n\n> **Error:** ${err.message}`,
    });
    renderMessages();
  }

  sendBtn.disabled = false;
}

// ─── Auto-resize Textarea ───────────────────
function setupAutoResize() {
  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
    sendBtn.disabled = !inputEl.value.trim();
  });
}

inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (inputEl.value.trim()) sendMessage();
  }
});

sendBtn.addEventListener('click', sendMessage);

// ─── Clear ──────────────────────────────────
clearBtn.addEventListener('click', () => {
  if (history.length === 0) return;
  if (confirm('Clear the entire conversation?')) {
    history = [];
    localStorage.removeItem(STORAGE_KEY);
    renderMessages();
  }
});

// ─── Quick Prompt Chips ─────────────────────
document.querySelectorAll('.prompt-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    inputEl.value = btn.dataset.prompt;
    sendMessage();
  });
});

// ─── Connection Check ───────────────────────
async function checkConnection() {
  statusDot.className = 'status-dot checking';
  statusText.textContent = 'Checking...';

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'ping', history: [], model: currentModel }),
    });

    if (res.ok) {
      statusDot.className = 'status-dot online';
      statusText.textContent = 'Online';
    } else {
      throw new Error('Not OK');
    }
  } catch {
    statusDot.className = 'status-dot offline';
    statusText.textContent = 'Offline';
  }
}
