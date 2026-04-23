import { Store } from './store.js';
import { applyTheme, compressImage, ensureOnboarding, populateThemeGrid } from './utils.js';

const user = Store.get('user');
if (!ensureOnboarding(user)) throw new Error('Redirecting to setup');
applyTheme(user);

const fields = {
  name: document.getElementById('settings-name'),
  currentCity: document.getElementById('settings-current-city'),
  homeCity: document.getElementById('settings-home-city'),
  returnDate: document.getElementById('settings-return-date'),
  reason: document.getElementById('settings-reason'),
  sound: document.getElementById('settings-sound'),
  volume: document.getElementById('settings-volume'),
  alerts: document.getElementById('settings-alerts'),
  daily: document.getElementById('settings-daily'),
  reminder: document.getElementById('settings-reminder'),
  special: document.getElementById('settings-special')
};

const notifications = Store.get('notifications');
fields.name.value = user.name || '';
fields.currentCity.value = user.currentCity || '';
fields.homeCity.value = user.homeCity || '';
fields.returnDate.value = user.returnDate?.slice(0, 16) || '';
fields.reason.value = user.reason || '';
fields.sound.checked = Boolean(user.soundEnabled);
fields.volume.value = Math.round((user.volume ?? 0.04) * 100);
fields.alerts.checked = notifications.milestoneAlerts;
fields.daily.checked = notifications.dailyReminder;
fields.reminder.value = notifications.reminderTime;
fields.special.checked = notifications.specialDays;

let selectedTheme = user.theme || 'cosmic';
const renderThemes = (theme) => {
  selectedTheme = theme;
  applyTheme({ ...user, theme });
  populateThemeGrid(document.getElementById('settings-theme-grid'), selectedTheme, renderThemes);
};
populateThemeGrid(document.getElementById('settings-theme-grid'), selectedTheme, renderThemes);

document.getElementById('settings-photo').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  user.avatar = await compressImage(file);
});

document.getElementById('settings-form').addEventListener('change', () => {
  Store.set('user', {
    ...Store.get('user'),
    name: fields.name.value.trim(),
    currentCity: fields.currentCity.value.trim(),
    homeCity: fields.homeCity.value.trim(),
    returnDate: fields.returnDate.value ? new Date(fields.returnDate.value).toISOString() : user.returnDate,
    reason: fields.reason.value.trim(),
    theme: selectedTheme,
    soundEnabled: fields.sound.checked,
    volume: Number(fields.volume.value) / 100,
    avatar: user.avatar ?? Store.get('user').avatar
  });
  Store.set('notifications', {
    milestoneAlerts: fields.alerts.checked,
    dailyReminder: fields.daily.checked,
    reminderTime: fields.reminder.value,
    specialDays: fields.special.checked
  });
});

document.getElementById('enable-notifications').addEventListener('click', async () => {
  if (!('Notification' in window)) return;
  await Notification.requestPermission();
});

document.getElementById('export-data').addEventListener('click', () => {
  const blob = new Blob([Store.export()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'home-countdown-export.json';
  anchor.click();
  URL.revokeObjectURL(url);
});

document.getElementById('import-data').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  Store.import(await file.text());
  location.reload();
});

document.getElementById('reset-data').addEventListener('click', () => {
  if (document.getElementById('reset-confirmation').value !== 'RESET') return;
  Store.clear();
  location.href = './setup.html';
});
