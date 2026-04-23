import { Store } from './store.js';
import { applyTheme, compressImage, ensureOnboarding } from './utils.js';

const MOODS = [
  { id: 'all', label: 'All', emoji: '✨' },
  { id: 'happy', label: 'Happy', emoji: '😊' },
  { id: 'nostalgic', label: 'Nostalgic', emoji: '😢' },
  { id: 'excited', label: 'Excited', emoji: '🤩' },
  { id: 'hopeful', label: 'Hopeful', emoji: '🌟' },
  { id: 'photo', label: 'Has Photo', emoji: '📷' }
];

const user = Store.get('user');
if (!ensureOnboarding(user)) throw new Error('Redirecting to setup');
applyTheme(user);

const grid = document.getElementById('memory-grid');
const filterBar = document.getElementById('filter-bar');
const dialog = document.getElementById('memory-dialog');
const form = document.getElementById('memory-form');
const locationInput = document.getElementById('memory-location');
const photoInput = document.getElementById('memory-photo');
const photoNote = document.getElementById('memory-photo-note');
let selectedMood = 'happy';
let activeFilter = 'all';
let imageBase64 = null;

filterBar.innerHTML = MOODS.map((mood) => `<button type="button" class="filter-chip ${mood.id === 'all' ? 'active' : ''}" data-filter="${mood.id}">${mood.emoji} ${mood.label}</button>`).join('');
document.querySelectorAll('[data-filter]').forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((chip) => chip.classList.toggle('active', chip === button));
    render();
  });
});

document.getElementById('mood-grid').innerHTML = MOODS.filter((item) => !['all', 'photo'].includes(item.id)).map((mood, index) => `
  <button type="button" class="pill-option ${index === 0 ? 'active' : ''}" data-mood="${mood.id}">${mood.emoji} ${mood.label}</button>
`).join('');
document.querySelectorAll('[data-mood]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedMood = button.dataset.mood;
    document.querySelectorAll('[data-mood]').forEach((chip) => chip.classList.toggle('active', chip === button));
  });
});

locationInput.value = user.currentCity || '';

photoInput.addEventListener('change', async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  if (file.size > 500 * 1024) photoNote.textContent = 'Large image detected. It will be compressed before storage.';
  imageBase64 = await compressImage(file);
});

function passesFilter(memory) {
  if (activeFilter === 'all') return true;
  if (activeFilter === 'photo') return Boolean(memory.imageBase64);
  return memory.mood === activeFilter;
}

function anniversaryLabel(createdAt) {
  const created = new Date(createdAt);
  const now = new Date();
  if (created.getMonth() === now.getMonth() && created.getDate() === now.getDate()) {
    const years = now.getFullYear() - created.getFullYear();
    if (years >= 1) return `Memory from ${years} year${years > 1 ? 's' : ''} ago`;
  }
  return '';
}

function render() {
  const memories = Store.get('memories').filter(passesFilter).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (!memories.length) {
    grid.innerHTML = `
      <article class="empty-state glass-panel">
        <div>📖</div>
        <h2>No memories yet</h2>
        <p>Start writing your journey.</p>
        <button id="empty-add" class="button button-primary" type="button">Add your first memory</button>
      </article>
    `;
    document.getElementById('empty-add')?.addEventListener('click', () => dialog.showModal());
    return;
  }

  grid.innerHTML = memories.map((memory) => `
    <article class="memory-card glass-panel">
      ${memory.imageBase64 ? `<img src="${memory.imageBase64}" alt="${memory.title}">` : ''}
      <div class="mood-chip">${MOODS.find((item) => item.id === memory.mood)?.emoji || '✨'} ${memory.mood}</div>
      <h2>${memory.title}</h2>
      <p>${memory.body}</p>
      <div class="location-chip">${memory.location || 'Somewhere important'}</div>
      <small>${new Date(memory.createdAt).toLocaleDateString()} ${anniversaryLabel(memory.createdAt)}</small>
    </article>
  `).join('');
}

document.getElementById('add-memory').addEventListener('click', () => dialog.showModal());

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const memory = {
    id: Store.createId('mem'),
    title: document.getElementById('memory-title').value.trim(),
    body: document.getElementById('memory-body').value.trim(),
    mood: selectedMood,
    imageBase64,
    location: locationInput.value.trim(),
    createdAt: new Date().toISOString()
  };
  Store.set('memories', [...Store.get('memories'), memory]);
  dialog.close();
  form.reset();
  imageBase64 = null;
  locationInput.value = user.currentCity || '';
  photoNote.textContent = '';
  render();
});

render();
