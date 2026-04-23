export const THEMES = [
  { id: 'cosmic', name: 'Cosmic', blurb: 'Deep blues, amber stars' },
  { id: 'golden', name: 'Golden Hour', blurb: 'Warm sunset glow' },
  { id: 'ocean', name: 'Deep Ocean', blurb: 'Teals and bioluminescence' },
  { id: 'forest', name: 'Forest', blurb: 'Earthy greens and fireflies' }
];

export function applyTheme(user) {
  document.documentElement.dataset.theme = user?.theme || 'cosmic';
  if (user?.avatar) {
    document.body.style.backgroundImage = `linear-gradient(180deg, rgba(5,6,15,0.78), rgba(13,17,23,0.94)), url(${user.avatar})`;
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundAttachment = 'fixed';
  }
}

export function ensureOnboarding(user) {
  if (!user?.onboardingComplete && !location.pathname.endsWith('/setup.html') && !location.pathname.endsWith('setup.html')) {
    location.replace('./setup.html');
    return false;
  }
  return true;
}

export function kmDistance(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => deg * (Math.PI / 180);
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingText(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => deg * (Math.PI / 180);
  const toDeg = (rad) => rad * (180 / Math.PI);
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  const angle = (toDeg(Math.atan2(y, x)) + 360) % 360;
  const dirs = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
  return dirs[Math.round(angle / 45) % 8];
}

export function formatHomeTime(timeZone) {
  if (!timeZone) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    weekday: 'short',
    timeZone
  }).format(new Date());
}

export function populateThemeGrid(container, selected, onSelect) {
  container.innerHTML = THEMES.map((theme) => `
    <button class="theme-card ${theme.id === selected ? 'active' : ''}" type="button" data-theme="${theme.id}">
      <strong>${theme.name}</strong>
      <span>${theme.blurb}</span>
    </button>
  `).join('');
  container.querySelectorAll('[data-theme]').forEach((button) => {
    button.addEventListener('click', () => onSelect(button.dataset.theme));
  });
}

export function compressImage(file, maxWidth = 800, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
