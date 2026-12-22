import type { Metadata } from "next";
import { Patrick_Hand_SC, Walter_Turncoat } from "next/font/google";
import FestivalCalendar from "@/components/calendar/FestivalCalendar";
import { pageMeta } from "@/lib/seo";

const month = Walter_Turncoat({ subsets: ["latin"], weight: "400", variable: "--font-month" });
const note = Patrick_Hand_SC({ subsets: ["latin"], weight: "400", variable: "--font-note" });

export const metadata: Metadata = pageMeta({
  title: "2027 Festival Calendar",
  description: "An illustrated 2027 calendar with a small painting for every day, following the seasons and festivals of each month.",
  path: "/calendar-2027",
});

export default function CalendarPage() {
  return (
    <main className={`${month.variable} ${note.variable}`}>
      <h1 className="sr-only">2027 festival calendar</h1>
      <FestivalCalendar className="min-h-dvh" />
    </main>
  );
}
