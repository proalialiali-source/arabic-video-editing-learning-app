import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Award, Clapperboard, Flame, Home, PlaySquare, Settings2, Wrench } from "lucide-react";
import { COURSES_DATA, getCourse } from "./data/courses";
import { StoreProvider, useStore } from "./lib/store";
import { useRouter, type View } from "./lib/router";
import { cn } from "./utils/cn";
import Onboarding from "./components/Onboarding";
import Dashboard from "./components/Dashboard";
import CoursePlayer from "./components/CoursePlayer";
import Toolkit from "./components/Toolkit";
import Certificates from "./components/Certificates";
import { TimelineRuler } from "./components/ui";

const NAV: { view: View; label: string; icon: typeof Home }[] = [
  { view: "home", label: "الرئيسية", icon: Home },
  { view: "course", label: "المشغّل", icon: PlaySquare },
  { view: "toolkit", label: "أدوات المونتير", icon: Wrench },
  { view: "certificates", label: "شهاداتي", icon: Award },
];

function DesktopNav({ active, go }: { active: View; go: (v: View) => void }) {
  const refs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({});
  const [pill, setPill] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[active];
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    // يعيد القياس عند تحميل الخطوط أو تغيّر العرض
    const ro = new ResizeObserver(measure);
    Object.values(refs.current).forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [active]);

  return (
    <nav aria-label="التنقل الرئيسي" className="relative hidden items-center gap-1 rounded-2xl border border-white/8 bg-white/[0.03] p-1 md:flex">
      <span className="absolute inset-y-1 rounded-xl border border-violet-400/30 bg-violet-500/20 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]" style={pill} />
      {NAV.map((n) => (
        <button
          key={n.view}
          ref={(el) => {
            refs.current[n.view] = el;
          }}
          type="button"
          onClick={() => go(n.view)}
          aria-current={active === n.view ? "page" : undefined}
          className={cn("relative flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 font-display text-sm font-bold transition-colors lg:px-4", active === n.view ? "text-white" : "text-slate-400 hover:text-white")}
        >
          <n.icon size={16} className="hidden lg:block" />
          {n.label}
        </button>
      ))}
    </nav>
  );
}

function Shell() {
  const { profile, xp, rank, rankPct, streak, lastApp } = useStore();
  const { route, leaving, navigate } = useRouter();
  const [prefs, setPrefs] = useState(false);
  const closePrefs = useCallback(() => setPrefs(false), []);
  const openPrefs = useCallback(() => setPrefs(true), []);

  const playerCourse = getCourse(route.param) ?? getCourse(lastApp) ?? getCourse(profile?.favorite) ?? COURSES_DATA[0];

  const go = (v: View) => {
    if (v === "course") navigate("course", (getCourse(lastApp) ?? getCourse(profile?.favorite) ?? COURSES_DATA[0]).id);
    else navigate(v);
  };

  const activeIndex = NAV.findIndex((n) => n.view === route.view);
  const showOnboarding = !profile || prefs;

  return (
    <div className="relative min-h-screen">
      {/* إضاءة الاستوديو */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="orb -top-40 right-[-10%] h-[34rem] w-[34rem] bg-violet-600/20" />
        <div className="orb top-1/3 left-[-15%] h-[30rem] w-[30rem] bg-cyan-500/12" style={{ animationDelay: "-6s" }} />
        <div className="orb bottom-[-20%] right-1/4 h-[28rem] w-[28rem] bg-amber-500/10" style={{ animationDelay: "-12s" }} />
      </div>

      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#090b10]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <button type="button" onClick={() => navigate("home")} className="flex shrink-0 items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white shadow-[0_0_24px_-6px_#8b5cf6]">
              <Clapperboard size={19} />
            </span>
            <span className="text-start leading-tight">
              <b className="block font-display text-[15px] font-black text-white">استوديو المونتاج</b>
              <span dir="ltr" className="hidden text-right font-mono text-[10px] tracking-widest text-amber-400/80 sm:block">00:00:24:00</span>
            </span>
          </button>

          <DesktopNav active={route.view} go={go} />

          <div className="flex shrink-0 items-center gap-2">
            {streak > 0 && (
              <span className="hidden items-center gap-1 text-sm font-bold text-amber-400 xl:flex" title="أيام متتالية">
                <Flame size={16} /> {streak}
              </span>
            )}
            <button type="button" onClick={() => navigate("home")} title={`${rank.name} — ${rankPct}% للرتبة التالية`} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pe-1 ps-3">
              <span className="text-xs leading-tight">
                <b dir="ltr" className="block font-display text-white">{xp} XP</b>
                <span className="hidden text-[10px] text-slate-400 sm:block">{rank.name}</span>
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-full p-[2px]" style={{ background: `conic-gradient(#f59e0b ${rankPct}%, #ffffff18 0)` }}>
                <span className="grid h-full w-full place-items-center rounded-full bg-[#0e111b] text-sm">{rank.icon}</span>
              </span>
            </button>
            <button type="button" onClick={openPrefs} className="icon-btn" aria-label="تغيير تفضيلاتي" title="تغيير تفضيلاتي">
              <Settings2 size={18} />
            </button>
          </div>
        </div>
        <TimelineRuler className="h-3 opacity-50" />
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-32 pt-6 md:pb-16">
        {/* النقل بين الصفحات: خروج سريع ثم دخول ناعم */}
        <div key={route.view + (route.view === "course" ? playerCourse.id : "")} className={leaving ? "view-leave" : "view-enter"}>
          {route.view === "home" && <Dashboard navigate={navigate} openPrefs={openPrefs} />}
          {route.view === "course" && <CoursePlayer course={playerCourse} navigate={navigate} />}
          {route.view === "toolkit" && <Toolkit tab={route.param} sub={route.sub} navigate={navigate} />}
          {route.view === "certificates" && <Certificates highlight={route.param} navigate={navigate} />}
        </div>
      </main>

      <nav aria-label="التنقل السفلي" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0c0f17]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="relative grid grid-cols-4">
          <span className="absolute inset-y-0 right-0 w-1/4 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]" style={{ transform: `translateX(${-activeIndex * 100}%)` }}>
            <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-to-l from-violet-500 to-cyan-400 shadow-[0_0_14px_#8b5cf6]" />
            <span className="absolute inset-x-3 inset-y-1.5 rounded-2xl bg-violet-500/12" />
          </span>
          {NAV.map((n) => (
            <button key={n.view} type="button" onClick={() => go(n.view)} aria-current={route.view === n.view ? "page" : undefined} className={cn("relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition-colors", route.view === n.view ? "text-white" : "text-slate-500")}>
              <n.icon size={20} />
              {n.label}
            </button>
          ))}
        </div>
      </nav>

      {showOnboarding && (
        <Onboarding
          onClose={profile ? closePrefs : undefined}
          onDone={() => {
            setPrefs(false);
            navigate("home");
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
