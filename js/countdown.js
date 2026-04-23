export function getCountdown(targetDate, createdAt = null) {
  const targetMs = new Date(targetDate).getTime();
  const now = Date.now();
  const diff = targetMs - now;
  const safe = Math.max(diff, 0);
  const days = Math.floor(safe / 86400000);
  const hours = Math.floor((safe % 86400000) / 3600000);
  const minutes = Math.floor((safe % 3600000) / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const startMs = createdAt ? new Date(createdAt).getTime() : now;
  const total = Math.max(targetMs - startMs, 1);
  const elapsed = Math.min(Math.max(now - startMs, 0), total);
  const progress = Math.round((elapsed / total) * 100);
  return { diff, days, hours, minutes, seconds, progress, total, elapsed };
}

export function getMotivation(daysRemaining) {
  if (daysRemaining <= 0) return "The wait is over. You're where you belong.";
  if (daysRemaining > 365) return 'A whole year of memories before home. Make them count.';
  if (daysRemaining > 100) return "The final stretch is in sight. You're almost there.";
  if (daysRemaining > 30) return 'Less than 100 days. Start planning your arrival feast.';
  if (daysRemaining > 7) return "Single-digit weeks. It's nearly time.";
  return 'Almost home. You can almost smell it.';
}

export function startCountdown(targetDate, createdAt, onTick) {
  const tick = () => onTick(getCountdown(targetDate, createdAt));
  tick();
  const timer = setInterval(tick, 200);
  return () => clearInterval(timer);
}

export function formatLongDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(value));
}
