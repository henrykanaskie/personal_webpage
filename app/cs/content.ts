import type { InfoBoxProps } from "@/components/InfoBox";
import { ROLES, roleDates } from "@/lib/profile";

// ─── The CS page's words ────────────────────────────────────────────────────
// Jobs, dates and degrees are in lib/profile.ts, projects in lib/projects.ts.

export const ABOUT =
  "My primary motivation is creating meaningful impact. I want to develop technology that drives progress and improves lives, particularly in medicine, robotics, and aerospace. I'm a graduate researcher at Oregon State University, where I apply machine learning to electric propulsion and plasma-based medicine while pursuing an M.S. in Mechanical Engineering. I'm actively seeking opportunities to learn, grow, and contribute, especially in machine learning. Outside of engineering, I'm usually behind a camera, on the slopes, or lifting.";

// ── Experience ────────────────────────────────────────────────────────────────
// Cards alternate sides down the page; each one's "More Info" bubble buds off
// its far side. Here: only how each role is drawn.

const LOOKS: Record<string, { industry: string } & Pick<InfoBoxProps, "svgDrawing" | "svgSize" | "svgDrawDuration" | "svgRotate" | "svgOffset">> = {
  "plasma-lab": { industry: "Aerospace Research", svgDrawing: "thruster", svgDrawDuration: 6, svgSize: 64, svgRotate: -45, svgOffset: { x: -150, y: -70 } },
  daimler: { industry: "Commercial Vehicles", svgDrawing: "daimler", svgSize: 70, svgDrawDuration: 5, svgOffset: { x: -50, y: -30 } },
  dzyne: { industry: "Defense Technology", svgDrawing: "drones", svgSize: 60, svgDrawDuration: 3 },
  "clark-group": { industry: "Electrical Engineering Research", svgDrawing: "fpga", svgSize: 65, svgOffset: { x: -45, y: 10 }, svgDrawDuration: 4 },
};

export const EXPERIENCE: InfoBoxProps[] = ROLES.map((role, i) => {
  const { industry, ...look } = LOOKS[role.id] ?? { industry: role.area, svgDrawing: "cpu" };
  return {
    // counted from the oldest, so a new job on top leaves the others where their drawings fit
    side: (ROLES.length - i) % 2 ? "right" : "left",
    title: role.title,
    company: role.org,
    role: role.area,
    dates: roleDates(role),
    description: role.story,
    extraInfo:
      role.start && role.location
        ? { startDate: role.start, endDate: role.end ?? "Present", techStack: role.stack.join(", "), location: role.location, industry }
        : undefined,
    ...look,
  };
});
