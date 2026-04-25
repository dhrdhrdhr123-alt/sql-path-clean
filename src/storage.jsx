// Persistent store for progress, streak, mistakes
const KEY = "sqlpath.v1";

const defaultState = () => ({
  progress: {
    // chapterId -> { stepA: bool, stepB: bool, practice: { p1-1: 'solo'|'learn'|null, ... }, boss: 'solo'|'learn'|null }
  },
  currentChapter: 1,
  currentStep: "A", // A | B | C | D
  currentPracticeIdx: 0,
  streak: { days: 0, lastActive: null },
  mistakes: [], // { id, chapter, problemId, code, at, count, mastered }
  totalSolo: 0,
});

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch { return defaultState(); }
}

function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

function bumpStreak(s) {
  const today = new Date().toISOString().slice(0, 10);
  const last = s.streak.lastActive;
  if (last === today) return s;
  if (!last) {
    return { ...s, streak: { days: 1, lastActive: today } };
  }
  const diff = (new Date(today) - new Date(last)) / 86400000;
  if (diff === 1) {
    return { ...s, streak: { days: s.streak.days + 1, lastActive: today } };
  }
  return { ...s, streak: { days: 1, lastActive: today } };
}

window.Storage = { load, save, defaultState, bumpStreak };
