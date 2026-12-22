"use client";

import { useState, useSyncExternalStore } from "react";
import { BrushEdge, Doodle, doodleLabel } from "./doodles";
import { MONTHS, YEAR, monthDays, weekdayOf, type Day } from "./months";
import css from "./calendar.module.css";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/* Today as "month-day", or "" before hydration and outside the calendar's year. */
const never = () => () => {};
const readToday = () => {
  const now = new Date();
  return now.getFullYear() === YEAR ? `${now.getMonth()}-${now.getDate()}` : "";
};

/** The day a month opens on: today if it is in there, then the festival on its tile, then its first festival. */
const opening = (days: Day[], today: number, cover: string) =>
  days[today - 1] ?? days.find((d) => d.festival && d.doodle[0] === cover) ?? days.find((d) => d.festival) ?? days[0];

/** A year of small paintings. Pick a month below, hover or tap a day to see it large. */
export default function FestivalCalendar({ className = "" }: { className?: string }) {
  const today = useSyncExternalStore(never, readToday, () => "");
  const [todayMonth, todayDay] = today ? today.split("-").map(Number) : [-1, 0];

  const [chosenMonth, setMonth] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const month = chosenMonth ?? Math.max(todayMonth, 0);
  const { name, season, glow, festivals, cover } = MONTHS[month];
  const days = monthDays(month);
  const shown = days[(hovered ?? picked ?? 0) - 1] ?? opening(days, month === todayMonth ? todayDay : 0, cover[0]);
  const count = Object.keys(festivals).length;

  const open = (m: number) => {
    setMonth(m);
    setPicked(null);
    setHovered(null);
  };

  return (
    <section
      aria-label={`${YEAR} calendar`}
      className={`${css.stage} ${className}`}
      style={{ "--g1": glow[0], "--g2": glow[1], "--g3": glow[2], "--g4": glow[3] } as React.CSSProperties}
    >
      <BrushEdge />
      <div className={css.frame}>
        <div className={css.card}>
          <div className={css.lead}>
            <h2 className={css.month}>{name}</h2>
            <p className={css.count}>
              {count} festivals, {season}
            </p>
            <div className={css.feature} key={`${month}-${shown.day}`}>
              <Doodle of={shown.doodle} className={css.big} />
            </div>
            <p className={css.caption} aria-live="polite">
              <span>{shown.festival ?? doodleLabel(shown.doodle[0])}</span>
              <span className={css.date}>
                {WEEKDAYS[weekdayOf(month, shown.day)]} {shown.day}
              </span>
            </p>
          </div>

          <div className={css.sheet}>
            <div className={css.week} aria-hidden>
              {WEEKDAYS.map((d) => (
                <span key={d}>{d[0]}</span>
              ))}
            </div>
            <div className={css.days} key={month} onPointerLeave={() => setHovered(null)}>
              {days.map((d) => (
                <button
                  key={d.day}
                  type="button"
                  className={css.day}
                  style={{ gridColumnStart: d.day === 1 ? weekdayOf(month, 1) + 1 : undefined, "--i": d.day } as React.CSSProperties}
                  data-festival={d.festival ? "" : undefined}
                  data-shown={d.day === shown.day ? "" : undefined}
                  aria-pressed={d.day === shown.day}
                  aria-current={month === todayMonth && d.day === todayDay ? "date" : undefined}
                  aria-label={`${WEEKDAYS[weekdayOf(month, d.day)]} ${d.day} ${name}${d.festival ? `, ${d.festival}` : ""}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(d.day)}
                  onClick={() => setPicked(d.day)}
                >
                  <Doodle of={d.doodle} />
                  <span>{d.day}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <nav aria-label="Months" className={css.tiles}>
          {MONTHS.map((m, i) => (
            <button key={m.name} type="button" className={css.tile} aria-label={m.name} aria-pressed={i === month} onClick={() => open(i)}>
              <span className={css.icon}>
                <Doodle of={m.cover} />
              </span>
              <span>{m.name.slice(0, 3)}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
