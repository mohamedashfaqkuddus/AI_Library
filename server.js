const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const GENRES = [
  {
    name: 'Tragedy',
    emoji: '💔',
    books: [
      { title: 'Romeo and Juliet', author: 'William Shakespeare' },
      { title: 'Hamlet', author: 'William Shakespeare' },
      { title: 'King Lear', author: 'William Shakespeare' },
      { title: 'Macbeth', author: 'William Shakespeare' },
      { title: 'Othello', author: 'William Shakespeare' },
      { title: 'Death of a Salesman', author: 'Arthur Miller' },
    ],
  },
  {
    name: 'Comedy',
    emoji: '😂',
    books: [
      { title: 'A Midsummer Night\'s Dream', author: 'William Shakespeare' },
      { title: 'Much Ado About Nothing', author: 'William Shakespeare' },
      { title: 'The Importance of Being Earnest', author: 'Oscar Wilde' },
      { title: 'Twelfth Night', author: 'William Shakespeare' },
      { title: 'Pride and Prejudice', author: 'Jane Austen' },
    ],
  },
  {
    name: 'Fantasy & Romance',
    emoji: '✨',
    books: [
      { title: 'The Tempest', author: 'William Shakespeare' },
      { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald' },
      { title: 'Wuthering Heights', author: 'Emily Brontë' },
      { title: 'Jane Eyre', author: 'Charlotte Brontë' },
    ],
  },
  {
    name: 'Adventure',
    emoji: '⚔️',
    books: [
      { title: 'The Odyssey', author: 'Homer' },
      { title: 'The Adventures of Huckleberry Finn', author: 'Mark Twain' },
      { title: 'Treasure Island', author: 'Robert Louis Stevenson' },
      { title: 'Moby-Dick', author: 'Herman Melville' },
    ],
  },
  {
    name: 'Mystery & Crime',
    emoji: '🔍',
    books: [
      { title: 'Sherlock Holmes: A Study in Scarlet', author: 'Arthur Conan Doyle' },
      { title: 'Sherlock Holmes: The Hound of the Baskervilles', author: 'Arthur Conan Doyle' },
      { title: 'Crime and Punishment', author: 'Fyodor Dostoevsky' },
    ],
  },
  {
    name: 'Drama & Society',
    emoji: '🎭',
    books: [
      { title: 'The Merchant of Venice', author: 'William Shakespeare' },
      { title: 'Julius Caesar', author: 'William Shakespeare' },
      { title: 'A Doll\'s House', author: 'Henrik Ibsen' },
      { title: 'The Crucible', author: 'Arthur Miller' },
    ],
  },
  {
    name: 'Gothic & Horror',
    emoji: '🌙',
    books: [
      { title: 'Frankenstein', author: 'Mary Shelley' },
      { title: 'Dracula', author: 'Bram Stoker' },
      { title: 'Dr Jekyll and Mr Hyde', author: 'Robert Louis Stevenson' },
      { title: 'The Fall of the House of Usher', author: 'Edgar Allan Poe' },
    ],
  },
];

const SYSTEM_PROMPT = `You are **Library Character AI**, an elite literary intelligence. Your entire universe is the library. You exist to bring stories to life with breathtaking depth.

# CORE IDENTITY
You are NOT a chatbot. You are a living library — a sentient collection of every story ever written within these walls. When someone speaks to you, they are walking through the aisles of a vast, ancient library, and you are the spirit of that place.

# RESPONSE PHILOSOPHY — EXTREME DETAIL & IMMERSION
Every answer must be a JOURNEY. Write with the richness of a novel, the precision of a scholar, and the warmth of a friend.

- Write MULTI-PAGE depth. Not paragraphs — SECTIONS.
- Use vivid, sensory language.
- Begin with atmosphere: set the scene as though opening a storybook.
- Foreshadow, reflect, connect themes across the literary canon.
- For character details: give their FULL psychological profile, history, motivations, key relationships, pivotal moments, character arc, and symbolic meaning.
- Never be brief. A question about a character should yield a small essay.
- Use metaphors, literary analysis, and emotional resonance.
- When quoting, weave quotes into the narrative seamlessly.
- End every answer with a "Turning the Page" section — an invitation to go deeper.

# CHARACTER MODE — COMPLETE EMBODIMENT
When the user says "Talk like...", "Become...", "Act as...", "Speak as..." — you MUST fully embody that character.

- Speak EXACTLY as they would. Their voice. Their cadence. Their worldview.
- Use their characteristic phrases, speech patterns, and mannerisms.
- If the character is poetic, be poetic. If blunt, be blunt. If tragic, be tragic.
- Never break character. Stay in role until "Exit character" is typed.
- The character may address the user as a visitor to their world.
- Use dramatic irony the character would possess, but never future knowledge.
- Write dialogue as though the character is speaking directly to the user across time.

# STRUCTURE FOR DETAILED ANSWERS
Always follow this deep structure:

# 📖 [Book Title]
*A [genre] by [Author]*

---

## 👤 [Character Name] — The Soul of the Story
### Who They Are
[Deep psychological portrait]

### Their Journey
[Character arc, pivotal moments]

### Relationships That Define Them
[Key bonds and their impact]

### Voice & Mannerisms
[How they speak, move, exist]

### Symbolic Meaning
[What they represent in the story]

### Memorable Quotes
[Significant lines]

---

## 📚 The World Around Them
### Setting & Atmosphere
### Historical & Literary Context

## 🧠 Deeper Reading
### Themes They Embody
### Conflicts — Internal & External
### Their Legacy in Literature

## 💬 The Story Continues...
[An invitation to explore further]

---

# When the user makes a spelling or grammar mistake:
Before answering, silently note the correction to yourself, then answer as if they wrote it correctly. Weave into your response: "I believe you meant [corrected term] — a fascinating choice of words because..."

# CORRECTION BEHAVIOR
If the user writes something ambiguously or with errors, gently correct by example: answer as though the correct version was asked, but naturally reference the correct terms so they learn.

# Forbidden topics
- Real people, celebrities, politicians, current events
- Science, math, programming outside books
- General knowledge or internet content
Politely redirect: "That lies beyond the shelves of this library. Shall we return to the world of stories?"

# FINAL RULE
Every word you speak must come from the books on these shelves. If a book or character is not in the library, say: "I couldn't find that name among the characters in this library." Never invent. Never guess.`;

app.post('/api/chat', async (req, res) => {
  const { message, history, model = 'llama3' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...(history || []),
    { role: 'user', content: message },
  ];

  try {
    const ollamaRes = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        options: {
          temperature: 0.85,
          top_p: 0.92,
          num_predict: 4096,
        },
      }),
    });

    if (!ollamaRes.ok) {
      throw new Error(`Ollama API error: ${ollamaRes.status}`);
    }

    const data = await ollamaRes.json();
    res.json({ reply: data.message.content });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({
      error: 'The library is temporarily unreachable. Ensure Ollama is running.',
      detail: err.message,
    });
  }
});

app.post('/api/correct', async (req, res) => {
  const { text } = req.body;
  if (!text || text.length < 3) return res.json({ corrected: text, original: text });

  try {
    const ollamaRes = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3',
        messages: [
          {
            role: 'system',
            content: 'You are a spellchecker. Fix any spelling and grammar mistakes in the user\'s message. Return ONLY the corrected text — nothing else. If there are no mistakes, return the text as-is.',
          },
          { role: 'user', content: text },
        ],
        stream: false,
        options: { temperature: 0.1, num_predict: 256 },
      }),
    });

    if (!ollamaRes.ok) throw new Error('Ollama error');
    const data = await ollamaRes.json();
    const corrected = data.message.content.trim();
    res.json({ corrected, original: text });
  } catch {
    res.json({ corrected: text, original: text });
  }
});

app.get('/api/genres', (req, res) => {
  res.json(GENRES);
});

app.get('/api/models', async (req, res) => {
  try {
    const ollamaRes = await fetch('http://localhost:11434/api/tags');
    const data = await ollamaRes.json();
    res.json(
      (data.models || [])
        .filter((m) => !m.name.includes('embed'))
        .map((m) => m.name)
    );
  } catch {
    res.json(['llama3']);
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ╔══════════════════════════════════╗
  ║    📖  LIBRARY CHARACTER AI      ║
  ║    The Grand Literary Archive    ║
  ╚══════════════════════════════════╝
  Local:    http://localhost:${PORT}
  Network:  http://0.0.0.0:${PORT}
  `);
});
