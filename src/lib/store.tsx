import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { COURSES_DATA, getCourse, lessonsOf, type Course } from "../data/courses";

export type Device = "mobile" | "pc" | "both";
export type Level = "مبتدئ" | "متوسط" | "متقدم";

export interface Profile {
  device: Device;
  favorite: string;
  name: string;
  level: Level;
}

interface Saved {
  profile: Profile | null;
  completed: string[];
  notes: Record<string, string>;
  lastByApp: Record<string, string>;
  lastApp: string | null;
  activeDays: string[];
  certs: Record<string, { date: string; serial: string }>;
}

const KEY = "montage-studio:v1";
const EMPTY: Saved = { profile: null, completed: [], notes: {}, lastByApp: {}, lastApp: null, activeDays: [], certs: {} };

export const XP_LESSON = 50;
export const XP_COURSE = 200;
export const RANKS = [
  { name: "هاوي مونتاج", min: 0, icon: "🎬" },
  { name: "مونتير صاعد", min: 300, icon: "✂️" },
  { name: "محترف تايم لاين", min: 1000, icon: "🎞️" },
  { name: "مخرج إبداعي", min: 2500, icon: "🏆" },
];

export const displayName = (p: Profile | null) => p?.name.trim() || "يا مبدع";

const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function streakOf(days: string[]) {
  const set = new Set(days);
  const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

const newSerial = (id: string) =>
  `MS-${id.toUpperCase()}-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export function progressOf(course: Course, completed: Set<string>) {
  const all = lessonsOf(course);
  const done = all.filter((l) => completed.has(l.id)).length;
  return { done, total: all.length, pct: Math.round((done / all.length) * 100) };
}

function useStoreValue() {
  const [state, setState] = useState<Saved>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* التخزين غير متاح (وضع خاص) */
    }
  }, [state]);

  const completed = useMemo(() => new Set(state.completed), [state.completed]);
  const finishedApps = useMemo(() => COURSES_DATA.filter((c) => progressOf(c, completed).pct === 100), [completed]);
  const validDone = useMemo(
    () => COURSES_DATA.reduce((n, c) => n + progressOf(c, completed).done, 0),
    [completed],
  );

  const xp = validDone * XP_LESSON + finishedApps.length * XP_COURSE;
  const rankIndex = RANKS.reduce((acc, r, i) => (xp >= r.min ? i : acc), 0);
  const nextRank = RANKS[rankIndex + 1];
  const rankPct = nextRank
    ? Math.round(((xp - RANKS[rankIndex].min) / (nextRank.min - RANKS[rankIndex].min)) * 100)
    : 100;

  const setProfile = useCallback((profile: Profile) => setState((s) => ({ ...s, profile })), []);

  const toggleLesson = useCallback((appId: string, lessonId: string) => {
    setState((s) => {
      const set = new Set(s.completed);
      const adding = !set.has(lessonId);
      if (adding) set.add(lessonId);
      else set.delete(lessonId);
      const course = getCourse(appId)!;
      const certs = { ...s.certs };
      if (adding && progressOf(course, set).pct === 100 && !certs[appId]) {
        certs[appId] = { date: new Date().toISOString(), serial: newSerial(appId) };
      }
      const today = dayKey();
      const activeDays = adding && !s.activeDays.includes(today) ? [...s.activeDays, today] : s.activeDays;
      return { ...s, completed: [...set], certs, activeDays };
    });
  }, []);

  const visit = useCallback((appId: string, lessonId: string) => {
    setState((s) =>
      s.lastApp === appId && s.lastByApp[appId] === lessonId
        ? s
        : { ...s, lastApp: appId, lastByApp: { ...s.lastByApp, [appId]: lessonId } },
    );
  }, []);

  const setNote = useCallback(
    (lessonId: string, text: string) => setState((s) => ({ ...s, notes: { ...s.notes, [lessonId]: text } })),
    [],
  );

  return {
    ...state,
    completed,
    finishedApps,
    lessonsDone: validDone,
    xp,
    rank: RANKS[rankIndex],
    nextRank,
    rankPct,
    streak: streakOf(state.activeDays),
    setProfile,
    toggleLesson,
    visit,
    setNote,
  };
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx)!;
