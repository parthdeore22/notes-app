'use strict';

const form = document.getElementById('note-form');
const input = document.getElementById('note-input');
const list = document.getElementById('notes');
const statusEl = document.getElementById('status');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? 'error' : '';
}

function render(notes) {
  list.replaceChildren();
  if (notes.length === 0) {
    setStatus('No notes yet. Add your first one above.');
    return;
  }
  setStatus('');
  for (const note of notes) {
    const li = document.createElement('li');

    const text = document.createElement('span');
    text.textContent = note.content; // textContent, never innerHTML: prevents XSS

    const time = document.createElement('time');
    time.dateTime = note.created_at;
    time.textContent = new Date(note.created_at).toLocaleString();

    li.append(text, time);
    list.append(li);
  }
}

async function loadNotes() {
  try {
    const res = await fetch('/api/notes');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    render(await res.json());
  } catch (err) {
    setStatus('Could not load notes. Is the API running?', true);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const content = input.value.trim();
  if (!content) return;
  try {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    input.value = '';
    await loadNotes();
  } catch (err) {
    setStatus('Could not save the note. Try again.', true);
  }
});

loadNotes();