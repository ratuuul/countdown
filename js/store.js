const KEYS = {
  user: 'hc_user',
  milestones: 'hc_milestones',
  memories: 'hc_memories',
  stats: 'hc_stats',
  notifications: 'hc_notifications'
};

const DEFAULTS = {
  user: null,
  milestones: [],
  memories: [],
  stats: {
    totalVisits: 0,
    longestStreak: 0,
    currentStreak: 0,
    lastVisit: null,
    totalTimeViewed: 0
  },
  notifications: {
    milestoneAlerts: true,
    dailyReminder: true,
    reminderTime: '09:00',
    specialDays: true
  }
};

const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1));

function safeParse(raw, fallback) {
  if (!raw) return structuredClone(fallback);
  try {
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function dayDiff(a, b) {
  const first = new Date(a);
  const second = new Date(b);
  first.setHours(0, 0, 0, 0);
  second.setHours(0, 0, 0, 0);
  return Math.round((first - second) / 86400000);
}

export const Store = {
  KEYS,
  get(key) {
    return safeParse(localStorage.getItem(KEYS[key]), DEFAULTS[key]);
  },
  set(key, value) {
    localStorage.setItem(KEYS[key], JSON.stringify(value));
    return value;
  },
  update(key, patch) {
    const current = this.get(key) ?? {};
    return this.set(key, { ...current, ...patch });
  },
  getAll() {
    return Object.fromEntries(Object.keys(KEYS).map((key) => [key, this.get(key)]));
  },
  clear() {
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
  },
  export() {
    return JSON.stringify(this.getAll(), null, 2);
  },
  import(json) {
    const parsed = JSON.parse(json);
    Object.keys(KEYS).forEach((key) => {
      if (Object.hasOwn(parsed, key)) this.set(key, parsed[key]);
    });
  },
  ensureDefaults() {
    Object.keys(KEYS).forEach((key) => {
      if (!localStorage.getItem(KEYS[key]) && DEFAULTS[key] !== null) {
        this.set(key, DEFAULTS[key]);
      }
    });
  },
  createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  },
  recordVisit() {
    this.ensureDefaults();
    const stats = this.get('stats');
    const now = new Date().toISOString();
    const lastVisit = stats.lastVisit;
    const delta = lastVisit ? dayDiff(now, lastVisit) : null;
    const currentStreak = delta === 1 ? stats.currentStreak + 1 : delta === 0 ? stats.currentStreak : 1;
    this.set('stats', {
      ...stats,
      totalVisits: stats.totalVisits + 1,
      currentStreak,
      longestStreak: Math.max(stats.longestStreak, currentStreak),
      lastVisit: now
    });
  },
  trackTimeViewed(seconds) {
    idle(() => {
      const stats = this.get('stats');
      this.set('stats', { ...stats, totalTimeViewed: stats.totalTimeViewed + seconds });
    });
  }
};

export function getAutoMilestones(user) {
  if (!user?.returnDate) return [];
  const target = new Date(user.returnDate).getTime();
  const labels = [
    { label: '100 days to go', days: 100, emoji: '💯' },
    { label: '50 days to go', days: 50, emoji: '✨' },
    { label: '30 days to go', days: 30, emoji: '🗓️' },
    { label: '1 week to go', days: 7, emoji: '🎒' },
    { label: 'Tomorrow!', days: 1, emoji: '🌤️' },
    { label: "Today's the day!", days: 0, emoji: '🏠' }
  ];
  return labels.map((entry) => {
    const date = new Date(target - entry.days * 86400000);
    const isComplete = Date.now() >= date.getTime();
    return {
      id: `auto_${entry.days}`,
      label: entry.label,
      emoji: entry.emoji,
      targetDate: date.toISOString(),
      note: 'Auto milestone',
      isComplete,
      completedAt: isComplete ? new Date().toISOString() : null,
      isAuto: true
    };
  });
}
