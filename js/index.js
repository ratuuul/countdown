import { Store } from './store.js';
import { formatLongDate, getMotivation, startCountdown } from './countdown.js';
import { applyTheme, ensureOnboarding, formatHomeTime, kmDistance } from './utils.js';
import { createHeroGlobe } from './globe.js';
import { initAmbientAudio, playCelebration, setAmbientVolume } from './audio.js';

const user = Store.get('user');
if (!ensureOnboarding(user)) {
  throw new Error('Redirecting to setup');
}
Store.recordVisit();
applyTheme(user);

const pageStart = Date.now();
window.addEventListener('beforeunload', () => {
  Store.trackTimeViewed(Math.round((Date.now() - pageStart) / 1000));
});

document.getElementById('destination-title').textContent = `Returning to ${user.homeCity} ${user.homeFlag || ''}`.trim();
document.getElementById('return-date-line').textContent = formatLongDate(user.returnDate);

const greeting = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false }).format(new Date());
document.getElementById('greeting-line').textContent = `${Number(greeting) < 12 ? 'Good morning' : Number(greeting) < 18 ? 'Good afternoon' : 'Good evening'}, ${user.name}`;
document.getElementById('home-time-line').textContent = user.homeTimeZone ? `It's ${formatHomeTime(user.homeTimeZone)} at home right now.` : '';

const countValues = [...document.querySelectorAll('.count-value')];
const progressFill = document.getElementById('progress-fill');
const progressLine = document.getElementById('progress-line');
const progressPercent = document.getElementById('progress-percent');
const motivationLine = document.getElementById('motivation-line');
const celebrationPanel = document.getElementById('celebration-panel');
const countdownGrid = document.getElementById('countdown-grid');

startCountdown(user.returnDate, user.createdAt, (data) => {
  countValues[0].textContent = String(data.days).padStart(2, '0');
  countValues[1].textContent = String(data.hours).padStart(2, '0');
  countValues[2].textContent = String(data.minutes).padStart(2, '0');
  countValues[3].textContent = String(data.seconds).padStart(2, '0');
  progressFill.style.width = `${data.progress}%`;
  progressPercent.textContent = `${data.progress}%`;
  progressLine.textContent = `${data.progress}% of your journey is done`;
  motivationLine.textContent = getMotivation(data.days);
  if (data.diff <= 0) {
    celebrationPanel.classList.remove('hidden');
    countdownGrid.classList.add('hidden');
    playCelebration();
  }
});

const distance = kmDistance(user.currentLat, user.currentLng, user.homeLat, user.homeLng);
document.getElementById('distance-origin').textContent = `${user.currentCity}, ${user.currentCountry}`;
document.getElementById('distance-home').textContent = `${user.homeCity}, ${user.homeCountry}`;
document.getElementById('distance-value').textContent = `${Math.round(distance).toLocaleString()} km away`;
document.getElementById('journey-ribbon').addEventListener('click', () => location.href = './journey.html');

const milestones = Store.get('milestones');
const nextMilestone = milestones
  .filter((item) => !item.isComplete && item.targetDate)
  .sort((a, b) => new Date(a.targetDate) - new Date(b.targetDate))[0];
const stats = Store.get('stats');
const streakBadge = document.getElementById('streak-badge');
if (stats.currentStreak >= 3) streakBadge.classList.remove('hidden');
document.getElementById('stat-streak').textContent = `${stats.currentStreak}-day streak`;
document.getElementById('stat-next').textContent = nextMilestone ? `${nextMilestone.label} in ${Math.max(0, Math.ceil((new Date(nextMilestone.targetDate) - Date.now()) / 86400000))} days` : 'No milestone yet';
document.getElementById('stat-since-left').textContent = `${Math.max(0, Math.floor((Date.now() - new Date(user.createdAt).getTime()) / 86400000))} days since you left`;

const markerWrap = document.getElementById('progress-markers');
markerWrap.innerHTML = milestones
  .filter((item) => item.targetDate)
  .map((item) => {
    const total = new Date(user.returnDate).getTime() - new Date(user.createdAt).getTime();
    const delta = new Date(item.targetDate).getTime() - new Date(user.createdAt).getTime();
    const percent = Math.min(100, Math.max(0, (delta / total) * 100));
    return `<span class="progress-marker" style="left:${percent}%" title="${item.label}"></span>`;
  })
  .join('');

document.getElementById('restart-countdown').addEventListener('click', () => {
  Store.clear();
  location.href = './setup.html';
});

if (window.innerWidth > 767) {
  try {
    createHeroGlobe(document.getElementById('scene-canvas'));
  } catch {
    document.getElementById('scene-canvas').remove();
  }
}

let cursorX = window.innerWidth / 2;
let cursorY = window.innerHeight / 2;
const cursor = document.querySelector('.cursor-glow');
window.addEventListener('pointermove', (event) => {
  cursorX = event.clientX;
  cursorY = event.clientY;
  cursor.style.transform = `translate(${cursorX - 16}px, ${cursorY - 16}px)`;
});

if (user.soundEnabled) {
  const startAudio = () => {
    initAmbientAudio(user.volume ?? 0.04);
    setAmbientVolume(user.volume ?? 0.04);
    window.removeEventListener('pointerdown', startAudio);
  };
  window.addEventListener('pointerdown', startAudio, { once: true });
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}
