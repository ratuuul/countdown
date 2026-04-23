import { Store, getAutoMilestones } from './store.js';
import { applyTheme, ensureOnboarding } from './utils.js';

const EMOJIS = ['✈️', '🎟️', '📦', '🎁', '🏠', '❤️', '🌍', '🎓', '🧳', '📅', '💌', '🍲'];
const user = Store.get('user');
if (!ensureOnboarding(user)) throw new Error('Redirecting to setup');
applyTheme(user);

const list = document.getElementById('milestone-list');
const dialog = document.getElementById('milestone-dialog');
const form = document.getElementById('milestone-form');
const labelInput = document.getElementById('milestone-label');
const dateInput = document.getElementById('milestone-date');
const noteInput = document.getElementById('milestone-note');
const emojiGrid = document.getElementById('emoji-grid');
let selectedEmoji = '✈️';
let editingId = null;

emojiGrid.innerHTML = EMOJIS.map((emoji, index) => `<button type="button" class="emoji-option ${index === 0 ? 'active' : ''}" data-emoji="${emoji}">${emoji}</button>`).join('');
emojiGrid.querySelectorAll('[data-emoji]').forEach((button) => {
  button.addEventListener('click', () => {
    selectedEmoji = button.dataset.emoji;
    emojiGrid.querySelectorAll('[data-emoji]').forEach((item) => item.classList.toggle('active', item === button));
  });
});

function combinedMilestones() {
  return [...Store.get('milestones'), ...getAutoMilestones(user)].sort((a, b) => {
    const aTime = a.targetDate ? new Date(a.targetDate).getTime() : new Date(a.completedAt || 0).getTime();
    const bTime = b.targetDate ? new Date(b.targetDate).getTime() : new Date(b.completedAt || 0).getTime();
    return aTime - bTime;
  });
}

function render() {
  const milestones = combinedMilestones();
  const userMilestones = milestones.filter((item) => !item.isAuto);
  const completed = milestones.filter((item) => item.isComplete).length;
  const circumference = 301.59;
  const ratio = milestones.length ? completed / milestones.length : 0;
  document.getElementById('ring-fg').style.strokeDashoffset = `${circumference * (1 - ratio)}`;
  document.getElementById('ring-count').textContent = `${completed} of ${milestones.length}`;

  list.innerHTML = milestones.map((item) => `
    <article class="timeline-item glass-panel ${item.isComplete ? 'is-complete' : ''} ${item.isAuto ? 'is-auto' : ''}">
      <div class="timeline-meta"><span>${item.emoji}</span><strong>${item.label}</strong></div>
      <p>${item.targetDate ? new Date(item.targetDate).toLocaleDateString() : 'Undated'}</p>
      <p>${item.note || ''}</p>
      <div class="timeline-actions">
        <button type="button" data-toggle="${item.id}">${item.isComplete ? 'Mark incomplete' : 'Complete'}</button>
        ${item.isAuto ? '' : `<button type="button" data-edit="${item.id}">Edit</button><button type="button" data-delete="${item.id}">Delete</button>`}
      </div>
    </article>
  `).join('');

  list.querySelectorAll('[data-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const items = Store.get('milestones').map((item) => item.id === button.dataset.toggle ? {
        ...item,
        isComplete: !item.isComplete,
        completedAt: !item.isComplete ? new Date().toISOString() : null
      } : item);
      Store.set('milestones', items);
      render();
    });
  });

  list.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', () => {
      Store.set('milestones', Store.get('milestones').filter((item) => item.id !== button.dataset.delete));
      render();
    });
  });

  list.querySelectorAll('[data-edit]').forEach((button) => {
    button.addEventListener('click', () => {
      const item = userMilestones.find((entry) => entry.id === button.dataset.edit);
      if (!item) return;
      editingId = item.id;
      selectedEmoji = item.emoji;
      labelInput.value = item.label;
      dateInput.value = item.targetDate ? item.targetDate.slice(0, 10) : '';
      noteInput.value = item.note || '';
      emojiGrid.querySelectorAll('[data-emoji]').forEach((entry) => entry.classList.toggle('active', entry.dataset.emoji === selectedEmoji));
      dialog.showModal();
    });
  });
}

document.getElementById('add-milestone').addEventListener('click', () => {
  editingId = null;
  form.reset();
  dialog.showModal();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const item = {
    id: editingId || Store.createId('ms'),
    label: labelInput.value.trim(),
    emoji: selectedEmoji,
    targetDate: dateInput.value ? new Date(dateInput.value).toISOString() : null,
    completedAt: new Date().toISOString(),
    note: noteInput.value.trim(),
    isComplete: false
  };
  const milestones = Store.get('milestones');
  Store.set('milestones', editingId ? milestones.map((entry) => entry.id === editingId ? { ...entry, ...item } : entry) : [...milestones, item]);
  dialog.close();
  render();
});

render();
