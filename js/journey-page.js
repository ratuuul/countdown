import { Store } from './store.js';
import { applyTheme, bearingText, ensureOnboarding, kmDistance } from './utils.js';
import { createJourneyGlobe } from './globe.js';

const user = Store.get('user');
if (!ensureOnboarding(user)) throw new Error('Redirecting to setup');
applyTheme(user);

const distance = kmDistance(user.currentLat, user.currentLng, user.homeLat, user.homeLng);
const timezoneAhead = (() => {
  if (!user.currentTimeZone || !user.homeTimeZone) return 'Unknown';
  const now = new Date();
  const homeHour = new Intl.DateTimeFormat('en-US', { hour: '2-digit', hour12: false, timeZone: user.homeTimeZone }).format(now);
  const currentHour = new Intl.DateTimeFormat('en-US', { hour: '2-digit', hour12: false, timeZone: user.currentTimeZone }).format(now);
  let diff = Number(homeHour) - Number(currentHour);
  if (diff > 12) diff -= 24;
  if (diff < -12) diff += 24;
  return `${diff >= 0 ? '+' : ''}${diff} hours`;
})();

document.getElementById('journey-heading').textContent = `${user.currentCity} to ${user.homeCity}`;
document.getElementById('from-line').textContent = `${user.currentCity}, ${user.currentCountry} ${user.currentFlag || ''}`;
document.getElementById('to-line').textContent = `${user.homeCity}, ${user.homeCountry} ${user.homeFlag || ''}`;
document.getElementById('distance-line').textContent = `${Math.round(distance).toLocaleString()} km`;
document.getElementById('flight-line').textContent = `~${Math.floor(distance / 850)}h ${Math.round((distance / 850 % 1) * 60)}m`;
document.getElementById('direction-line').textContent = bearingText(user.currentLat, user.currentLng, user.homeLat, user.homeLng);
document.getElementById('timezone-line').textContent = timezoneAhead;

try {
  createJourneyGlobe(document.getElementById('journey-canvas'), user);
} catch {
  document.querySelector('.journey-canvas').style.background = 'radial-gradient(circle at center, rgba(255,255,255,0.08), rgba(255,255,255,0.02))';
}
