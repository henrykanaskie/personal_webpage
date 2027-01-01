// ─── Facts about Henry ──────────────────────────────────────────────────────
// Every page reads these, so changing a job, a date or a degree here changes it
// everywhere: /cs, /resume, search text and the data for search engines (app/layout.tsx).

export const NAME = "Henry Kanaskie";
export const LOCATION = "Corvallis, Oregon";

/** One sentence: what he does and what he's looking for. */
export const HEADLINE =
  "I'm a graduate researcher applying machine learning to electric propulsion and plasma medicine, and I'm seeking machine learning roles in robotics and medicine.";

/** What he is, in a few words, for the home page. */
export const ROLE_LINE = "Machine learning researcher at Oregon State";

const LAB = "Plasma, Energy & Space Propulsion Laboratory";

export interface Role {
  id: string;
  title: string;
  org: string;
  area: string;
  /** "May 2024". Left out while it isn't confirmed. */
  start?: string;
  /** Left out while the role is current. */
  end?: string;
  /** A current role; it can't also have an end date (test/facts.test.mjs). */
  current?: true;
  /** The work in a few words, for "Now" in the About facts. Left out, it's the title. */
  work?: string;
  location?: string;
  stack: string[];
  /** What was broken, what he did, what changed. Shown on /cs. */
  story: string;
  /** Shown on /resume. */
  bullets: string[];
}

export const ROLES: Role[] = [
  {
    id: "plasma-lab",
    title: "Applied Machine Learning Researcher",
    org: LAB,
    area: "Oregon State University",
    start: "May 2024",
    current: true,
    work: "Machine learning research",
    location: "Corvallis, OR",
    stack: ["Python", "MATLAB", "OR-Tools"],
    story:
      "I apply machine learning and signal processing to electric thrusters and plasma-based medicine. I have built data pipelines that extract thruster health information from noisy sensors, engineered features for a cancer-focused treatment model, and developed the optimization solver that became my honors thesis. I joined as an undergraduate and now continue the work as a graduate researcher.",
    bullets: [
      "Developed a constraint solver with Google OR-Tools that selects matching-network capacitors from parts in stock, replacing manual selection. This became my honors thesis.",
      "Built a Python pipeline that extracts thruster health data from noisy sensor signals.",
      "Parallelized the lab's MATLAB signal processing to shorten the time between a run and its analysis.",
      "Engineered features from plasma treatment data for a cancer-focused predictive model.",
      "Undergraduate researcher until June 2026, now a graduate researcher.",
    ],
  },
  {
    id: "daimler",
    title: "Intern",
    org: "Daimler Truck North America",
    area: "Commercial Vehicles",
    end: "Sep 2026",
    stack: [],
    story: "I developed internal engineering tools as an intern.",
    bullets: ["Developed internal engineering tools."],
  },
  {
    id: "dzyne",
    title: "Software Engineering Intern",
    org: "DZYNE Technologies",
    area: "Embedded Systems & Full-Stack",
    start: "Mar 2025",
    end: "Sep 2025",
    location: "Portland, OR",
    stack: ["C", "C++", "Python", "React", "Flask", "SQL"],
    story:
      "I developed software for counter-drone systems. I refactored embedded C and C++ into reusable modules, improved the Python test framework, and built a React and Flask control interface that replaced an operator workflow of more than three minutes and cut test-run response time to under 30 seconds.",
    bullets: [
      "Built a React and Flask interface for real-time control of power, tracking, movement, and logging. It replaced an operator workflow of more than three minutes and cut test-run response time to under 30 seconds.",
      "Refactored embedded C and C++ for counter-drone systems into modules that can be reused across products.",
      "Restructured the Python test framework to reduce manual intervention.",
    ],
  },
  {
    id: "clark-group",
    title: "Undergraduate Researcher",
    org: "Jason Clark Research Group",
    area: "FPGA & DSP Engineering",
    start: "Feb 2024",
    end: "Mar 2025",
    location: "Corvallis, OR",
    stack: ["VHDL", "FPGA", "Moku"],
    story:
      "I developed FPGA-based signal processing in VHDL that gave the lab its first nanoampere measurements from micro-scale sensors. I also verified the designs in simulation and used hardware-in-the-loop testing to improve sensor stability.",
    bullets: [
      "Developed VHDL modules for FPGA-based signal processing that gave the lab its first nanoampere measurements.",
      "Integrated artificial damping through hardware-in-the-loop testing with Moku instruments to improve sensor stability.",
      "Wrote VHDL testbenches to verify signal responses in simulation.",
    ],
  },
];

export const CURRENT_ROLE = ROLES.find((r) => r.current)!;

/** "May 2024 - Present", "Mar 2025 - Sep 2025", or "Until Sep 2026" with no start on file. */
export function roleDates(r: Pick<Role, "start" | "end" | "current">): string {
  const end = r.current ? "Present" : r.end;
  return r.start ? `${r.start} - ${end}` : `Until ${end}`;
}

export const EDUCATION = {
  school: "Oregon State University",
  degree: "M.S. Mechanical Engineering",
  timeline: "2026 - Present",
  earlier: {
    degree: "Honors B.S. Computer Science",
    timeline: "Sep 2022 - Jun 2026",
    thesis: "Choosing capacitors with constraint programming and uncertainty analysis. Defended May 2026.",
  },
  gpa: "3.95 / 4.0",
  coursework: ["Data Structures & Algorithms", "Databases", "Software Engineering", "Artificial Intelligence", "Machine Learning", "Deep Learning"],
};
