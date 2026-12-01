"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { addDays, format } from "date-fns";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { ArtisanServiceOffer, TEAM_ARTISANS, TeamArtisan } from "@/data/discoverData";
import { DiscoverSvgSprite } from "@/components/discover/DiscoverIcons";

interface BookedItem {
  id: string;
  personName: string;
  role: string;
  serviceName: string;
  price: number;
  duration: number;
  dateLabel: string;
  time: string;
  customerName: string;
  paymentChoice: "before" | "after";
  image: string;
}

const DAY_CARDS = [
  { mood: "Open until 7 PM", photo: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=600&q=80" },
  { mood: "Fresh morning & afternoon", photo: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80" },
  { mood: "Start your week sharp", photo: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80" },
  { mood: "Quiet midday hours", photo: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=600&q=80" },
  { mood: "Midweek relax", photo: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=600&q=80" },
];

const TIME_SLOTS = [
  { time: "9:30 AM", period: "Morning" },
  { time: "11:00 AM", period: "Morning" },
  { time: "1:00 PM", period: "Afternoon" },
  { time: "2:30 PM", period: "Afternoon" },
  { time: "4:00 PM", period: "Afternoon" },
  { time: "5:30 PM", period: "Evening" },
  { time: "6:30 PM", period: "Evening" },
];

function mod1(n: number) {
  return ((n % 1) + 1) % 1;
}

function shortestDelta(from: number, to: number) {
  let d = mod1(to) - mod1(from);
  if (d > 0.5) d -= 1;
  if (d < -0.5) d += 1;
  return d;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Progressive Images-First Reveal Booking Flow:
 * Stage 1: ONLY the Barber & Spa portraits first (drag/spin or tap to explore).
 * Stage 2: Select a person -> their 3 Service Photo cards come out!
 * Stage 3: Select a service photo -> the Day cards come out!
 * Stage 4: Select a day -> the Time options come out!
 * Stage 5: Select a time -> the final Guest Note card comes out -> Book!
 * Stage 6: Confirmed!
 */
function ProgressiveBookInner() {
  const searchParams = useSearchParams();
  const personQuery = searchParams.get("person");

  const N = TEAM_ARTISANS.length;

  const [isLight, setIsLight] = useState(true);
  const [filterKind, setFilterKind] = useState<"all" | "barber" | "spa">("all");

  // Stage 1..6 progressive reveal
  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  // Turntable state for Stage 1 (Images First!)
  const [displayAng, setDisplayAng] = useState(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const activeIdx = useMemo(() => {
    return Math.round(mod1(displayAng) * N) % N;
  }, [displayAng, N]);

  // Selected items as each stage comes out
  const [chosenPerson, setChosenPerson] = useState<TeamArtisan>(TEAM_ARTISANS[0]);
  const [chosenOffer, setChosenOffer] = useState<ArtisanServiceOffer>(
    TEAM_ARTISANS[0].offers[0]
  );

  const next5Days = useMemo(
    () => Array.from({ length: 5 }, (_, i) => addDays(new Date(), i)),
    []
  );
  const [chosenDate, setChosenDate] = useState<string>(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const [chosenTime, setChosenTime] = useState<string>("2:30 PM");
  const [paymentChoice, setPaymentChoice] = useState<"before" | "after">(
    "after"
  );
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [formHint, setFormHint] = useState(false);

  const [bagBumpKey, setBagBumpKey] = useState(0);
  const [bookedItems, setBookedItems] = useState<BookedItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);

  // Turntable physics refs
  const angRef = useRef(0);
  const velRef = useRef(0);
  const draggingRef = useRef(false);
  const dragDistanceRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTRef = useRef(0);
  const idleRef = useRef(0);
  const tweenRef = useRef<{
    startAng: number;
    delta: number;
    startTime: number;
    duration: number;
  } | null>(null);
  const stageRef = useRef(1);

  const bookBtnRef = useRef<HTMLButtonElement>(null);
  const bagPillRef = useRef<HTMLButtonElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  // Sync theme with landing page
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem("discover-light");
        if (stored === "false") setIsLight(false);
      } catch {
        // ignore
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    setIsLight((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("discover-light", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const spinTo = useCallback((target: number) => {
    const cur = mod1(angRef.current);
    const delta = shortestDelta(cur, target);
    velRef.current = 0;
    idleRef.current = 0;
    tweenRef.current = {
      startAng: cur,
      delta,
      startTime: performance.now(),
      duration: 800 + Math.abs(delta) * 800,
    };
  }, []);

  // If opened via /book?person=Marcus+Vance, center them on the turntable (and if clicked directly, show their images!)
  useEffect(() => {
    if (!personQuery) return;
    const idx = TEAM_ARTISANS.findIndex(
      (a) => a.name.toLowerCase() === personQuery.toLowerCase()
    );
    if (idx === -1) return;
    angRef.current = idx / N;
    const frame = requestAnimationFrame(() => {
      setDisplayAng(idx / N);
      setChosenPerson(TEAM_ARTISANS[idx]);
      setChosenOffer(TEAM_ARTISANS[idx].offers[0]);
    });
    return () => cancelAnimationFrame(frame);
  }, [personQuery, N]);

  // Auto-focus name blank when Stage 5 comes out
  useEffect(() => {
    if (stage === 5) {
      const t = setTimeout(() => nameInputRef.current?.focus(), 250);
      return () => clearTimeout(t);
    }
  }, [stage]);

  // 60fps turntable physics loop (active during Stage 1)
  useEffect(() => {
    let rafId = 0;
    let prev = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      if (stageRef.current === 1) {
        if (tweenRef.current) {
          const tw = tweenRef.current;
          const p = Math.min(1, (now - tw.startTime) / tw.duration);
          const eased = easeInOutCubic(p);
          angRef.current = mod1(tw.startAng + tw.delta * eased);
          if (p >= 1) tweenRef.current = null;
        } else if (!draggingRef.current) {
          idleRef.current += dt;
          const nearestStation = Math.round(mod1(angRef.current) * N) / N;
          const distToStation = shortestDelta(angRef.current, nearestStation);

          if (idleRef.current > 6) {
            const targetVel = 0.03;
            velRef.current += (targetVel - velRef.current) * Math.min(1, dt * 0.8);
            angRef.current = mod1(angRef.current + velRef.current * dt);
          } else {
            velRef.current += (0 - velRef.current) * Math.min(1, dt * 3.2);
            angRef.current = mod1(
              angRef.current + velRef.current * dt + distToStation * Math.min(1, dt * 4.5)
            );
          }
        }
        setDisplayAng(mod1(angRef.current));
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [N]);

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    draggingRef.current = true;
    dragDistanceRef.current = 0;
    setIsDraggingUI(true);
    tweenRef.current = null;
    velRef.current = 0;
    idleRef.current = 0;
    lastXRef.current = e.clientX;
    lastTRef.current = performance.now();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    idleRef.current = 0;
    if (!draggingRef.current) return;
    const now = performance.now();
    const dx = e.clientX - lastXRef.current;
    dragDistanceRef.current += Math.abs(dx);
    const dtMs = Math.max(8, now - lastTRef.current);
    const dAng = -dx / 850;

    angRef.current = mod1(angRef.current + dAng);
    const instVel = (dAng / dtMs) * 1000;
    velRef.current = instVel * 0.6 + velRef.current * 0.4;

    lastXRef.current = e.clientX;
    lastTRef.current = now;
  };

  const handlePointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDraggingUI(false);
    velRef.current = Math.max(-2.5, Math.min(2.5, velRef.current));
    idleRef.current = 0;
  };

  const handleFilterClick = (kind: "all" | "barber" | "spa") => {
    setFilterKind(kind);
    setStage(1);
    const frontPerson = TEAM_ARTISANS[activeIdx];
    if (kind !== "all" && frontPerson.kind !== kind) {
      const idx = TEAM_ARTISANS.findIndex((a) => a.kind === kind);
      if (idx !== -1) spinTo(idx / N);
    }
  };

  // Pick a person in Stage 1 -> brings out Stage 2 (their Service Photo Cards!)
  const handlePickPerson = (person: TeamArtisan) => {
    setChosenPerson(person);
    setChosenOffer(person.offers[0]);
    setStage(2);
  };

  const friendlyDateLabel = useMemo(() => {
    const todayIso = format(new Date(), "yyyy-MM-dd");
    const tomorrowIso = format(addDays(new Date(), 1), "yyyy-MM-dd");
    if (chosenDate === todayIso) return "Today";
    if (chosenDate === tomorrowIso) return "Tomorrow";
    return format(new Date(`${chosenDate}T12:00:00`), "EEE, MMM d");
  }, [chosenDate]);

  // Fly card into Booked/0 pill
  const launchFlyCard = () => {
    const fromBtn = bookBtnRef.current;
    const toBag = bagPillRef.current;
    if (!fromBtn || !toBag || typeof document === "undefined") return;

    const r1 = fromBtn.getBoundingClientRect();
    const r2 = toBag.getBoundingClientRect();
    const startX = r1.left + r1.width / 2 - 32;
    const startY = r1.top + r1.height / 2 - 42;
    const endX = r2.left + r2.width / 2 - 32;
    const endY = r2.top + r2.height / 2 - 42;
    const midX = (startX + endX) / 2 - 40;
    const midY = Math.min(startY, endY) - 120;

    const flyer = document.createElement("div");
    flyer.style.position = "fixed";
    flyer.style.left = "0px";
    flyer.style.top = "0px";
    flyer.style.width = "64px";
    flyer.style.height = "84px";
    flyer.style.padding = "4px";
    flyer.style.borderRadius = "14px";
    flyer.style.background = "#d9be96";
    flyer.style.boxShadow = "0 16px 32px rgba(18,12,8,0.28)";
    flyer.style.zIndex = "9999";
    flyer.style.pointerEvents = "none";
    flyer.innerHTML = `<img src="${chosenOffer.image}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:10px;display:block;" />`;
    document.body.appendChild(flyer);

    flyer.animate(
      [
        {
          transform: `translate(${startX}px, ${startY}px) scale(1) rotate(0deg)`,
          opacity: 1,
        },
        {
          transform: `translate(${midX}px, ${midY}px) scale(0.82) rotate(-8deg)`,
          opacity: 1,
          offset: 0.5,
        },
        {
          transform: `translate(${endX}px, ${endY}px) scale(0.18) rotate(-14deg)`,
          opacity: 0.4,
        },
      ],
      {
        duration: 900,
        easing: "cubic-bezier(0.5, 0, 0.3, 1)",
        fill: "forwards",
      }
    );

    setTimeout(() => {
      flyer.remove();
      setBagBumpKey((k) => k + 1);
    }, 900);
  };

  const handleFinishBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestPhone.trim()) {
      setFormHint(true);
      return;
    }
    setFormHint(false);

    launchFlyCard();

    const newBooking: BookedItem = {
      id: `${Date.now()}`,
      personName: chosenPerson.name,
      role: chosenPerson.role,
      serviceName: chosenOffer.name,
      price: chosenOffer.price,
      duration: chosenOffer.duration,
      dateLabel: friendlyDateLabel,
      time: chosenTime,
      customerName: guestName.trim(),
      paymentChoice,
      image: chosenPerson.image,
    };

    setTimeout(() => {
      setBookedItems((prev) => [newBooking, ...prev]);
      setStage(6);
    }, 650);

    if (isSupabaseConfigured) {
      try {
        const [{ data: dbBarbers }, { data: dbServices }] = await Promise.all([
          supabase.from("barbers").select("id,name").eq("is_active", true),
          supabase.from("services").select("id,name").eq("is_active", true),
        ]);
        if (dbBarbers?.length && dbServices?.length) {
          const b =
            dbBarbers.find(
              (x) => x.name.toLowerCase() === chosenPerson.name.toLowerCase()
            ) || dbBarbers[0];
          const s =
            dbServices.find((x) =>
              x.name
                .toLowerCase()
                .includes(chosenOffer.name.split(" ")[0].toLowerCase())
            ) || dbServices[0];
          await supabase.from("appointments").insert({
            barber_id: b.id,
            service_id: s.id,
            appointment_date: chosenDate,
            appointment_time: chosenTime,
            status: "pending",
          });
        }
      } catch {
        // Saved locally in Booked slip
      }
    }
  };

  const frontTurntablePerson = TEAM_ARTISANS[activeIdx];
  const degNumber = Math.round(mod1(displayAng) * 360) % 360;
  const degStr = String(degNumber).padStart(3, "0");

  return (
    <div
      className={`discover-shell ${
        isLight ? "light" : ""
      } min-h-[100dvh] w-full overflow-x-hidden flex flex-col justify-between`}
    >
      <DiscoverSvgSprite />

      {/* ==================================================================== */}
      {/* TOP HEADER (Matches Landing Page Design)                             */}
      {/* ==================================================================== */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
        {/* Left Logo */}
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 text-[var(--fonts-100)] no-underline"
        >
          <svg className="h-9 w-9 transition-opacity group-hover:opacity-65">
            <use href="#discover-logo" />
          </svg>
          <span className="hidden sm:inline text-xl font-medium tracking-[-0.03em]">
            Discover
          </span>
        </Link>

        {/* Center Champagne Pill: Filter + Theme Toggle */}
        <div className="flex h-11 items-center gap-1 rounded-full bg-[var(--menu)] p-1.5 text-[var(--pill-ink)] shadow-sm">
          {(
            [
              { k: "all", label: "All (8)" },
              { k: "barber", label: "Barbers" },
              { k: "spa", label: "Spa" },
            ] as const
          ).map((f) => (
            <button
              key={f.k}
              type="button"
              onClick={() => handleFilterClick(f.k)}
              className={`h-8 rounded-full px-3.5 text-xs sm:text-[13px] font-medium border-0 cursor-pointer transition-all ${
                filterKind === f.k && stage === 1
                  ? "bg-[var(--mainbg)] text-[var(--fonts-100)] shadow-sm"
                  : "bg-transparent text-[var(--pill-ink)]/80 hover:text-[var(--pill-ink)]"
              }`}
            >
              {f.label}
            </button>
          ))}

          <span className="mx-1 h-4 w-[1px] bg-[var(--menu-colors)]" />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Switch light or dark theme"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--menu-colors)] bg-transparent text-[var(--pill-ink)] cursor-pointer hover:border-[var(--fonts-64)]"
          >
            {isLight ? (
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="M10 2.2V4M10 16V17.8M2.2 10H4M16 10H17.8M4.5 4.5L5.8 5.8M14.2 14.2L15.5 15.5M15.5 4.5L14.2 5.8M5.8 14.2L4.5 15.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none">
                <path
                  d="M13.2 9.8A5.6 5.6 0 0 1 6.2 2.8a5.6 5.6 0 1 0 7 7Z"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>

        {/* Right: Home + Bouncing Booked/0 Pill */}
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden md:inline-flex h-10 items-center rounded-full border border-[var(--fonts-20)] px-4 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--fonts-64)]"
          >
            ← Home
          </Link>
          <button
            ref={bagPillRef}
            type="button"
            onClick={() => setBagOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-full bg-[var(--btn-bg)] px-4 text-xs sm:text-[13px] font-medium text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)]"
          >
            <span>Booked /</span>
            <b key={bagBumpKey} className={bagBumpKey ? "spin-bag-bump" : ""}>
              {bookedItems.length}
            </b>
          </button>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* VISUAL TRAIL BAR (Only appears once you select someone in Stage 2+)  */}
      {/* Shows small photo chips of each choice you already made!             */}
      {/* ==================================================================== */}
      {stage > 1 && stage < 6 && (
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-2 px-4 pb-2">
          {/* Chip 1: Selected Person */}
          <button
            type="button"
            onClick={() => setStage(1)}
            title="Click to pick a different person"
            className="reveal-next-card inline-flex items-center gap-2 rounded-full border border-[var(--lines)] bg-[var(--secondbg)] py-1 pl-1.5 pr-3.5 text-xs font-medium text-[var(--fonts-100)] cursor-pointer hover:border-[var(--accent)]"
          >
            <img
              src={chosenPerson.image}
              alt={chosenPerson.name}
              className="h-6 w-6 rounded-full object-cover"
            />
            <span>{chosenPerson.firstName}</span>
            <span className="text-[var(--fonts-50)]">×</span>
          </button>

          {/* Chip 2: Selected Service Photo */}
          {stage > 2 && (
            <button
              type="button"
              onClick={() => setStage(2)}
              title="Click to pick a different service"
              className="reveal-next-card inline-flex items-center gap-2 rounded-full border border-[var(--lines)] bg-[var(--secondbg)] py-1 pl-1.5 pr-3.5 text-xs font-medium text-[var(--fonts-100)] cursor-pointer hover:border-[var(--accent)]"
            >
              <img
                src={chosenOffer.image}
                alt={chosenOffer.name}
                className="h-6 w-6 rounded-full object-cover"
              />
              <span>
                {chosenOffer.name} · ${chosenOffer.price}
              </span>
              <span className="text-[var(--fonts-50)]">×</span>
            </button>
          )}

          {/* Chip 3: Selected Day */}
          {stage > 3 && (
            <button
              type="button"
              onClick={() => setStage(3)}
              className="reveal-next-card inline-flex items-center gap-1.5 rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-3.5 py-1.5 text-xs font-medium text-[var(--fonts-100)] cursor-pointer hover:border-[var(--accent)]"
            >
              <span>{friendlyDateLabel}</span>
              <span className="text-[var(--fonts-50)]">×</span>
            </button>
          )}

          {/* Chip 4: Selected Time */}
          {stage > 4 && (
            <button
              type="button"
              onClick={() => setStage(4)}
              className="reveal-next-card inline-flex items-center gap-1.5 rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-3.5 py-1.5 text-xs font-medium text-[var(--fonts-100)] cursor-pointer hover:border-[var(--accent)]"
            >
              <span>{chosenTime}</span>
              <span className="text-[var(--fonts-50)]">×</span>
            </button>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MAIN PROGRESSIVE STAGE                                               */}
      {/* ==================================================================== */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-3 sm:px-8">
        {/* ------------------------------------------------------------------ */}
        {/* STAGE 1: IMAGES FIRST! (Pure 360° Portrait Stage — Zero Side Boxes) */}
        {/* ------------------------------------------------------------------ */}
        {stage === 1 && (
          <div className="flex w-full flex-col items-center">
            <div className="mb-2 text-center">
              <h1 className="text-2xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
                Spin &amp; choose <span className="it text-[1.08em]">who</span>{" "}
                you want
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[var(--fonts-64)]">
                Drag the photos or tap any face below — click a person to see what
                they do
              </p>
            </div>

            {/* Pure 360° Draggable Portrait Stage */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`spin-stage-mask relative h-[430px] sm:h-[520px] w-full max-w-[780px] overflow-hidden touch-none select-none ${
                isDraggingUI ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {TEAM_ARTISANS.map((member, idx) => {
                const d = shortestDelta(displayAng, idx / N);
                const absD = Math.abs(d);
                if (absD > 0.32) return null;

                const xPct = d * 300;
                const sc = 1 - absD * 0.6;
                const op = Math.max(0, 1 - absD * 3.1);
                const z = Math.round((1 - absD) * 100);
                const isFront = idx === activeIdx;

                return (
                  <div
                    key={member.id}
                    style={{
                      transform: `translateX(${xPct}%) scale(${sc})`,
                      opacity: op,
                      zIndex: z,
                    }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div
                      onClick={() => {
                        if (dragDistanceRef.current > 8) return;
                        if (isFront) {
                          handlePickPerson(member);
                        } else {
                          spinTo(idx / N);
                        }
                      }}
                      className="pointer-events-auto group relative h-[92%] w-[290px] sm:w-[355px] overflow-hidden rounded-[2.2rem] border border-[var(--lines)] shadow-[0_24px_60px_rgba(18,12,8,0.2)] cursor-pointer"
                    >
                      <img
                        src={member.image}
                        alt={member.name}
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      {/* Clean Image Overlay + One-Tap Select CTA */}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-6 text-white">
                        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-white/80">
                          {member.kind === "barber" ? "Barber" : "Spa Care"} ·{" "}
                          {member.role}
                        </div>
                        <div className="mt-0.5 text-2xl sm:text-3xl font-normal leading-tight">
                          {member.firstName}{" "}
                          <span className="it text-[1.08em]">
                            {member.lastName}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-xs text-white/85">
                            From $
                            {Math.min(...member.offers.map((o) => o.price))}
                          </span>
                          <span className="rounded-full bg-[#d9be96] px-4 py-1.5 text-xs font-semibold text-[#22170f] transition-transform group-hover:scale-105">
                            Choose {member.firstName} →
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Drag Readout + 8 Circular Face Avatars */}
            <div className="mt-1 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--fonts-64)]">
              <span>Drag to spin</span>
              <span className="relative inline-block h-[1px] w-[100px] bg-[var(--lines)]">
                <span
                  style={{ left: `${mod1(displayAng) * 100}%` }}
                  className="absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)]"
                />
              </span>
              <span className="text-[var(--fonts-100)]">{degStr}°</span>
            </div>

            <div className="mt-4 flex items-end justify-center gap-2.5 overflow-x-auto px-2 pb-2 max-w-full">
              {TEAM_ARTISANS.map((m, idx) => {
                const dimmed = filterKind !== "all" && m.kind !== filterKind;
                const isAct = idx === activeIdx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (isAct) {
                        handlePickPerson(m);
                      } else {
                        spinTo(idx / N);
                      }
                    }}
                    className={`flex shrink-0 flex-col items-center gap-1.5 bg-transparent border-0 p-0 cursor-pointer transition-opacity ${
                      dimmed ? "opacity-30 hover:opacity-80" : "opacity-100"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full bg-[var(--accent)] transition-opacity ${
                        isAct ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <span
                      className={`block h-11 w-11 sm:h-12 sm:w-12 overflow-hidden rounded-full transition-all ${
                        isAct
                          ? "ring-2 ring-[var(--accent)] scale-105"
                          : "opacity-65 grayscale hover:opacity-100 hover:grayscale-0"
                      }`}
                    >
                      <img
                        src={m.image}
                        alt={m.name}
                        className="h-full w-full object-cover"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STAGE 2: SERVICE PHOTO CARDS COME OUT!                             */}
        {/* ------------------------------------------------------------------ */}
        {stage === 2 && (
          <div key={`s2-${chosenPerson.id}`} className="w-full">
            <div className="mb-6 text-center reveal-next-card">
              <h1 className="text-2xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
                What would you like{" "}
                <span className="it text-[1.08em]">
                  {chosenPerson.firstName}
                </span>{" "}
                to do?
              </h1>
              <p className="mt-1.5 max-w-lg mx-auto text-xs sm:text-sm text-[var(--fonts-64)]">
                {chosenPerson.description}
              </p>
            </div>

            {/* 3 Visual Service Photo Cards Come Out Side-by-Side */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {chosenPerson.offers.map((offer, i) => (
                <button
                  key={offer.id}
                  type="button"
                  onClick={() => {
                    setChosenOffer(offer);
                    setStage(3);
                  }}
                  style={{ animationDelay: `${i * 90}ms` }}
                  className="reveal-next-card group relative h-[360px] sm:h-[420px] w-full overflow-hidden rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-0 text-left shadow-lg cursor-pointer"
                >
                  <img
                    src={offer.image}
                    alt={offer.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  {/* Top Price Pill */}
                  <div className="absolute right-4 top-4 rounded-full bg-[#d9be96] px-3.5 py-1 text-sm font-semibold text-[#22170f] shadow">
                    ${offer.price}
                  </div>

                  {/* Bottom Service Info Overlay */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-6 text-white">
                    <div className="text-[11px] uppercase tracking-[0.06em] text-white/75">
                      {offer.duration} minutes
                    </div>
                    <div className="mt-1 text-xl sm:text-2xl font-normal leading-snug">
                      {offer.name}
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-white/80">
                      {offer.whatItIs}
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#edd0a3]">
                      <span>Choose this</span>
                      <span className="transition-transform group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STAGE 3: DAY PHOTO CARDS COME OUT!                                 */}
        {/* ------------------------------------------------------------------ */}
        {stage === 3 && (
          <div key="s3" className="w-full max-w-5xl">
            <div className="mb-6 text-center reveal-next-card">
              <h1 className="text-2xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
                Which <span className="it text-[1.08em]">day</span> works best
                for you?
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[var(--fonts-64)]">
                Tap a day to see open times with {chosenPerson.firstName}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {next5Days.map((day, idx) => {
                const iso = format(day, "yyyy-MM-dd");
                const dayTitle =
                  idx === 0
                    ? "Today"
                    : idx === 1
                    ? "Tomorrow"
                    : format(day, "EEEE");
                const cardMeta = DAY_CARDS[idx];
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      setChosenDate(iso);
                      setStage(4);
                    }}
                    style={{ animationDelay: `${idx * 70}ms` }}
                    className="reveal-next-card group relative h-[230px] sm:h-[290px] overflow-hidden rounded-[1.8rem] border border-[var(--lines)] p-0 text-left shadow-md cursor-pointer"
                  >
                    <img
                      src={cardMeta.photo}
                      alt={dayTitle}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15 p-5 flex flex-col justify-end text-white">
                      <div className="text-[11px] uppercase tracking-[0.06em] text-[#edd0a3]">
                        {format(day, "MMM d")}
                      </div>
                      <div className="text-xl sm:text-2xl font-normal">
                        {dayTitle}
                      </div>
                      <div className="mt-1 text-xs text-white/75">
                        {cardMeta.mood}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STAGE 4: TIME CARDS COME OUT!                                      */}
        {/* ------------------------------------------------------------------ */}
        {stage === 4 && (
          <div key="s4" className="w-full max-w-3xl">
            <div className="mb-6 text-center reveal-next-card">
              <h1 className="text-2xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
                Pick an open <span className="it text-[1.08em]">time</span> on{" "}
                {friendlyDateLabel}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[var(--fonts-64)]">
                Your {chosenPerson.kind === "barber" ? "chair" : "spa room"} will
                be ready right when you walk in
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {TIME_SLOTS.map((slot, idx) => (
                <button
                  key={slot.time}
                  type="button"
                  onClick={() => {
                    setChosenTime(slot.time);
                    setStage(5);
                  }}
                  style={{ animationDelay: `${idx * 55}ms` }}
                  className="reveal-next-card group flex flex-col items-start justify-between rounded-[1.5rem] border border-[var(--lines)] bg-[var(--secondbg)] p-5 text-left transition-all hover:border-transparent hover:bg-[var(--btn-bg)] cursor-pointer"
                >
                  <span className="text-[11px] uppercase tracking-[0.06em] text-[var(--fonts-64)] group-hover:text-[var(--btn-ink)]/75">
                    {slot.period}
                  </span>
                  <span className="mt-3 text-xl sm:text-2xl font-medium text-[var(--fonts-100)] group-hover:text-[var(--btn-ink)]">
                    {slot.time}
                  </span>
                  <span className="mt-2 text-xs text-[var(--accent)] group-hover:text-[var(--btn-ink)]">
                    Select →
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STAGE 5: FINAL VISUAL STORY CARD COMES OUT -> BOOK!                */}
        {/* ------------------------------------------------------------------ */}
        {stage === 5 && (
          <form
            key="s5"
            onSubmit={handleFinishBooking}
            className="reveal-next-card grid w-full max-w-3xl grid-cols-1 md:grid-cols-12 overflow-hidden rounded-[2.2rem] border border-[var(--lines)] bg-[var(--secondbg)] shadow-2xl"
          >
            {/* Left Visual Pair: Person + Chosen Service Photo */}
            <div className="relative h-[220px] md:h-auto md:col-span-5 overflow-hidden">
              <img
                src={chosenOffer.image}
                alt={chosenOffer.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5 flex flex-col justify-end text-white">
                <div className="flex items-center gap-2.5 mb-2">
                  <img
                    src={chosenPerson.image}
                    alt={chosenPerson.name}
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-[#d9be96]"
                  />
                  <div>
                    <div className="text-xs text-white/75">With</div>
                    <div className="text-sm font-medium">{chosenPerson.name}</div>
                  </div>
                </div>
                <div className="text-lg font-medium">{chosenOffer.name}</div>
                <div className="text-xs text-[#edd0a3]">
                  {friendlyDateLabel} at {chosenTime} · ${chosenOffer.price}
                </div>
              </div>
            </div>

            {/* Right: Simple 2-Blank Guest Note */}
            <div className="md:col-span-7 flex flex-col justify-between p-6 sm:p-8 select-text">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--fonts-64)]">
                  Final Step
                </span>
                <h2 className="mt-1 text-2xl sm:text-3xl font-normal text-[var(--fonts-100)]">
                  Who should we <span className="it text-[1.08em]">welcome?</span>
                </h2>

                <div className="mt-5 rounded-[1.4rem] border border-[var(--lines)] bg-[var(--card-surface)] p-5 text-[16px] leading-[1.9] text-[var(--fonts-100)]">
                  &ldquo;Please save this spot for{" "}
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={guestName}
                    onChange={(e) => {
                      setGuestName(e.target.value);
                      if (formHint) setFormHint(false);
                    }}
                    placeholder="your name"
                    className="w-[150px] border-0 border-b-2 border-[var(--accent)] bg-transparent px-1 text-[16px] font-medium text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:outline-none"
                  />{" "}
                  — text my reminder to{" "}
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => {
                      setGuestPhone(e.target.value);
                      if (formHint) setFormHint(false);
                    }}
                    placeholder="phone number"
                    className="w-[160px] border-0 border-b-2 border-[var(--accent)] bg-transparent px-1 text-[16px] font-medium text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:outline-none"
                  />
                  .&rdquo;
                </div>

                {/* Pay Before or Pay After Service Selector */}
                <div className="mt-4">
                  <div className="mb-2 text-xs font-medium text-[var(--fonts-64)]">
                    When would you like to pay?
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentChoice("before")}
                      className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        paymentChoice === "before"
                          ? "border-[var(--accent)] bg-[var(--btn-bg)] text-[var(--btn-ink)]"
                          : "border-[var(--lines)] bg-[var(--card-surface)] text-[var(--fonts-100)]"
                      }`}
                    >
                      <div className="text-xs font-semibold">
                        Pay Before Service
                      </div>
                      <div className="mt-0.5 text-[11px] opacity-80">
                        Pay ${chosenOffer.price} online now
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentChoice("after")}
                      className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                        paymentChoice === "after"
                          ? "border-[var(--accent)] bg-[var(--btn-bg)] text-[var(--btn-ink)]"
                          : "border-[var(--lines)] bg-[var(--card-surface)] text-[var(--fonts-100)]"
                      }`}
                    >
                      <div className="text-xs font-semibold">
                        Pay After Service
                      </div>
                      <div className="mt-0.5 text-[11px] opacity-80">
                        Pay ${chosenOffer.price} after your visit
                      </div>
                    </button>
                  </div>
                </div>

                {formHint && (
                  <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                    Please fill in your name and phone number above
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStage(4)}
                  className="h-11 rounded-full border border-[var(--lines)] bg-[var(--card-surface)] px-5 text-xs font-medium text-[var(--fonts-100)] cursor-pointer hover:border-[var(--fonts-64)]"
                >
                  ← Back
                </button>
                <button
                  ref={bookBtnRef}
                  type="submit"
                  className="h-11 flex-1 rounded-full bg-[var(--btn-bg)] px-6 text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer transition-colors hover:bg-[var(--accent)]"
                >
                  {paymentChoice === "before"
                    ? `Pay $${chosenOffer.price} & Book →`
                    : `Book & Pay After ($${chosenOffer.price}) →`}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STAGE 6: CONFIRMED CARD                                            */}
        {/* ------------------------------------------------------------------ */}
        {stage === 6 && (
          <div
            key="s6"
            className="reveal-next-card mx-auto w-full max-w-lg rounded-[2.2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-8 text-center shadow-xl"
          >
            <div className="mx-auto mb-4 flex items-center justify-center -space-x-3">
              <img
                src={chosenPerson.image}
                alt={chosenPerson.name}
                className="h-16 w-16 rounded-full object-cover ring-2 ring-[var(--mainbg)]"
              />
              <img
                src={chosenOffer.image}
                alt={chosenOffer.name}
                className="h-16 w-16 rounded-full object-cover ring-2 ring-[var(--mainbg)]"
              />
            </div>

            <span className="inline-block rounded-full bg-[var(--btn-bg)] px-3.5 py-1 text-xs font-medium text-[var(--btn-ink)]">
              ✓ Saved to Booked / {bookedItems.length}
            </span>

            <h2 className="mt-3 text-3xl font-normal text-[var(--fonts-100)]">
              See you{" "}
              <span className="it text-[1.08em]">
                {friendlyDateLabel.toLowerCase()},
              </span>{" "}
              {guestName.split(" ")[0]}!
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[var(--fonts-64)]">
              <strong className="text-[var(--fonts-100)]">
                {chosenPerson.name}
              </strong>{" "}
              will be ready at{" "}
              <strong className="text-[var(--fonts-100)]">{chosenTime}</strong>{" "}
              for{" "}
              <strong className="text-[var(--fonts-100)]">
                {chosenOffer.name}
              </strong>{" "}
              (${chosenOffer.price} ·{" "}
              {paymentChoice === "before"
                ? "Paid before service"
                : "Pay after service"}
              ).
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setGuestName("");
                  setGuestPhone("");
                  setStage(1);
                }}
                className="h-11 rounded-full border border-[var(--lines)] bg-[var(--card-surface)] px-6 text-xs font-medium text-[var(--fonts-100)] cursor-pointer hover:border-[var(--accent)]"
              >
                Book Another Person
              </button>
              <Link
                href="/"
                className="inline-flex h-11 items-center rounded-full bg-[var(--btn-bg)] px-6 text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
              >
                ← Back to Home
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Minimal Bottom Progress Hint */}
      <footer className="px-6 py-4 text-center text-xs text-[var(--fonts-64)]">
        {stage === 1 && "Step 1 of 5 · Pick your barber or spa person"}
        {stage === 2 && "Step 2 of 5 · Pick what you want"}
        {stage === 3 && "Step 3 of 5 · Pick your day"}
        {stage === 4 && "Step 4 of 5 · Pick your time"}
        {stage === 5 && "Step 5 of 5 · Add your name & phone"}
        {stage === 6 && "All done!"}
      </footer>

      {/* SLIDE-OVER BOOKED VISITS SLIP */}
      {bagOpen && (
        <div
          onClick={() => setBagOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-sm flex-col justify-between border-l border-[var(--lines)] bg-[var(--mainbg)] p-7 shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[var(--lines)] pb-4">
                <span className="text-[15px] font-medium text-[var(--fonts-100)]">
                  Booked Visits ({bookedItems.length})
                </span>
                <button
                  type="button"
                  onClick={() => setBagOpen(false)}
                  className="rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-3 py-1 text-xs text-[var(--fonts-100)] cursor-pointer"
                >
                  Close
                </button>
              </div>

              {bookedItems.length === 0 ? (
                <p className="mt-8 text-sm leading-relaxed text-[var(--fonts-64)]">
                  No visits booked yet. Pick a person&apos;s photo first, and each
                  next step will come out automatically.
                </p>
              ) : (
                <div className="mt-4 space-y-3 overflow-y-auto max-h-[70vh]">
                  {bookedItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-3.5 rounded-[1.2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-3"
                    >
                      <img
                        src={item.image}
                        alt={item.personName}
                        className="h-16 w-14 rounded-[0.8rem] object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1 text-xs leading-[1.45]">
                        <div className="font-semibold text-[var(--fonts-100)]">
                          {item.serviceName} — ${item.price}
                        </div>
                        <div className="text-[var(--fonts-64)]">
                          With {item.personName} ({item.role})
                        </div>
                        <div className="text-[var(--fonts-64)]">
                          {item.dateLabel} at {item.time} ·{" "}
                          {item.paymentChoice === "before"
                            ? "Paid before"
                            : "Pay after"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/"
              className="flex h-11 w-full items-center justify-center rounded-full bg-[var(--btn-bg)] text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
            >
              ← Back to Discover Home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense
      fallback={
        <div className="discover-shell light flex h-screen w-full items-center justify-center">
          <span className="text-sm text-[var(--fonts-64)]">Loading…</span>
        </div>
      }
    >
      <ProgressiveBookInner />
    </Suspense>
  );
}
