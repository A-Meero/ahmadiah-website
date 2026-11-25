/**
 * Icons for the "Our story" timeline. Each milestone gets one, picked from its English title
 * (see milestoneIcon below). Every icon has two designs:
 *  - light mode: red line icon on a white tile with a hairline border
 *  - dark mode: white line icon on a solid red tile with a soft red glow
 * Plain inline SVG, so they cost no extra requests.
 */

const PATHS = {
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  elevator: "M5 3h14v18H5zM12 3v18M7.5 10.5 9 8.5l1.5 2M13.5 13.5l1.5 2 1.5-2",
  office: "M3 21h18M5 21V7l7-4 7 4v14M9 10h1M14 10h1M9 14h1M14 14h1M10 21v-3h4v3",
  coins: "M5 6c0 1.4 3.1 2.5 7 2.5S19 7.4 19 6s-3.1-2.5-7-2.5S5 4.6 5 6zM5 6v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-6",
  rings: "M14 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM20 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z",
  globe: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z",
  clock: "M8 21V8l4-5 4 5v13M6 21h12M14.2 11a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0zM12 10v1.2l.8.6",
  drop: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM9.5 15a2.5 2.5 0 0 0 2.5 2.5",
  bag: "M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2",
  tower: "M7 21V5l5-2 5 2v16M4 21h16M10 8h4M10 12h4M10 16h4",
  plane: "M21 3 3 10.5l6.5 2.5L12 20l3-5.5zM9.5 13 21 3",
  crane: "M6 21V3l14 3H6M6 6l4-3M17 6v5M15 11h4v3h-4zM3 21h7",
  hospital: "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 8v8M8 12h8",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  server: "M4 4h16a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 13h16a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
  star: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z",
} as const;

export type MilestoneIconName = keyof typeof PATHS;

/** First rule that matches the milestone's English title wins; anything else gets a star. */
const RULES: [RegExp, MilestoneIconName][] = [
  [/joint venture|partnership/i, "rings"],
  [/\bdc\b|data ?cent|terascale|server/i, "server"],
  [/\bmep\b|electric|power/i, "bolt"],
  [/mall|avenues|souk|retail/i, "bag"],
  [/hospital|cardiac|medical|clinic/i, "hospital"],
  [/airport|runway|aviation/i, "plane"],
  [/rebuild|reconstruct/i, "crane"],
  [/clock/i, "clock"],
  [/refiner|oil|gas|knpc|effluent|petro/i, "drop"],
  [/tower|headquarter|house|hotel/i, "tower"],
  [/capital|shareholding|shares?\b|ipo/i, "coins"],
  [/found/i, "flag"],
  [/hitachi|elevator|escalator|conveying/i, "elevator"],
  [/ksa|saudi|expansion|branch|abroad/i, "globe"],
  [/establish|trading|division|company/i, "office"],
  [/operation|begins|start/i, "wrench"],
];

/** Names shown in Admin > Our story > "Icon" */
export const ICON_LABELS: Record<MilestoneIconName, string> = {
  flag: "Flag (founding)", elevator: "Elevator", office: "Office building / company", coins: "Coins (capital, shares)",
  rings: "Linked rings (joint venture)", globe: "Globe (expansion abroad)", clock: "Clock tower", drop: "Oil drop (oil & gas, refinery)",
  bag: "Shopping bag (mall, retail)", tower: "Tower / headquarters", plane: "Plane (airport)", crane: "Crane (construction, rebuilding)",
  hospital: "Hospital", bolt: "Lightning bolt (MEP, power)", server: "Server (data centre)", wrench: "Wrench (operations)", star: "Star (general)",
};

/** The icon chosen in the dashboard, or else the first rule that matches the English title. */
export function milestoneIcon(titleEn: string, chosen?: string | null): MilestoneIconName {
  if (chosen && chosen in PATHS) return chosen as MilestoneIconName;
  return RULES.find(([re]) => re.test(titleEn))?.[1] ?? "star";
}

function Glyph({ name, className }: { name: MilestoneIconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={PATHS[name]} />
    </svg>
  );
}

export default function MilestoneIcon({ name }: { name: MilestoneIconName }) {
  return (
    <span className="ms-ic relative inline-grid h-12 w-12 shrink-0">
      {/* light mode */}
      <span className="ms-ic-light h-12 w-12 place-items-center rounded-xl border border-line bg-raised text-brand shadow-[0_10px_24px_-14px_rgb(0_0_0/.35)]">
        <Glyph name={name} />
      </span>
      {/* dark mode */}
      <span className="ms-ic-dark h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand to-[rgb(150_0_0)] text-white shadow-[0_10px_28px_-10px_rgb(var(--brand)/.7)] ring-1 ring-white/10">
        <Glyph name={name} />
      </span>
    </span>
  );
}
