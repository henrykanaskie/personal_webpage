import type { DrawingName } from "./drawingPaths";

// ─── Projects ───────────────────────────────────────────────────────────────
// The cards on /cs, strongest first. The first LEAD are always on the page, the
// rest wait behind "Show more projects"; the first three are also on /resume.
// Lines say what it does and who it was made with. A number needs what it is
// compared with, and a source in the project's own repository.

export interface Project {
  /** Its address on the page: /cs#id */
  id: string;
  title: string;
  /** Where it came from: a thesis, a course, a team. */
  context?: string;
  /** What it is, on the card. */
  line: string;
  /** A little more, in the card's About bubble. */
  about: string;
  stack: string[];
  drawing: DrawingName;
  /** Smaller than the usual 62 for a wide drawing, so it stays on the page and off the title. */
  drawingSize?: number;
  /** A picture of it, 16:9: a real screen, or one made from its own code. */
  picture: string;
  pictureAlt: string;
  /** Said on the picture when it isn't a screen of the thing running. */
  pictureNote?: string;
  /** Left out for a private project, which then says so. */
  repo?: string;
  site?: string;
  /** Something a visitor can use, opened from the card. */
  demo?: "capacitors";
}

export const PROJECTS: Project[] = [
  {
    id: "capacitor-matching",
    title: "Capacitor Matching Network Solver",
    context: "My honors thesis, defended May 2026",
    line: "An optimization solver that selects capacitors for a plasma system's matching network from the parts a lab has in stock.",
    about:
      "I developed this solver for my honors thesis. A matching network delivers power to a plasma instead of reflecting it, but the capacitance it needs is rarely sold as one part. The solver combines four parts to reach the target while keeping the network balanced. It replaced manual selection.",
    stack: ["Python", "OR-Tools", "NumPy"],
    drawing: "capMatch",
    picture: "/projects/cap-match-net.webp",
    pictureAlt: "The solver's report in a terminal: the four capacitors it chose, the target, and an error of 0.06 pF.",
    pictureNote: "Real run, output shortened",
    repo: "https://github.com/henrykanaskie/Cap_Match_Net",
    demo: "capacitors",
  },
  {
    id: "trashbot",
    title: "TrashBot: Robotic Waste Sorting",
    context: "Machine learning and vision, on a robotics course team of four",
    line: "A system designed for a Franka robot arm to take an item from a person, classify it as recycling or trash, and place it in the matching bin.",
    about:
      "I was responsible for machine learning and computer vision, including the model that finds and classifies the item through a camera on the wrist. The current version has been tested in software and has not yet been verified on the robot.",
    stack: ["Python", "ROS 2", "YOLO"],
    drawing: "trashBot",
    picture: "/projects/trashbot.webp",
    pictureAlt: "Render of a white Franka robot arm reaching for a plastic bottle held out by a person, with trash and recycling bins beside it.",
    pictureNote: "3D render of the planned handover",
  },
  {
    id: "gpt-from-scratch",
    title: "GPT From Scratch",
    context: "Built through the NeetCode machine learning course",
    line: "A small language model in PyTorch, with attention, transformer blocks, and a training loop on Shakespeare.",
    about:
      "I took the course to understand how a transformer works, and it supplied some of the code. I assembled the model from PyTorch's own layers, wrote its training loop, and wrote attention and the transformer block as separate exercises. The course version rounds its output, which stops it from learning, so the repository also has a version that trains.",
    stack: ["Python", "PyTorch"],
    drawing: "gptScratch",
    picture: "/projects/gpt-scratch.webp",
    pictureAlt: "Shakespeare-like text the model wrote after 3,000 training steps, beside its training and validation loss.",
    pictureNote: "A real run, redrawn",
    repo: "https://github.com/henrykanaskie/gpt-scratch",
  },
  {
    id: "research-brain",
    title: "Research Brain: A Paper Library",
    line: "A local library for research papers with highlights, notes, search, and a map of related work.",
    about: "The library is stored on my computer, and an AI model is sent passages from it only when I ask it to. A browser extension saves papers, and the library connects each one to related work and to my notes.",
    stack: ["Python", "Chrome extension"],
    drawing: "researchBrain",
    picture: "/projects/research-brain.webp",
    pictureAlt: "Research Brain's map linking plasma medicine papers to an electric propulsion book, with notes on the selected paper beside it.",
    pictureNote: "Sample library",
    repo: "https://github.com/henrykanaskie/research-brain",
  },
  {
    id: "idella",
    title: "Idella: Resumes From Real Work",
    line: "An app that keeps a record of someone's work in their own words and writes a resume for one job from that record.",
    about:
      "An AI model sorts each entry into facts and writes the lines. The app then shows which facts each line came from and marks lines that don't match what the person said. The check can miss one, so the person has the last word.",
    stack: ["Python", "SwiftUI", "PostgreSQL"],
    drawing: "idella",
    picture: "/projects/idella.webp",
    pictureAlt: "Two resume lines in Idella, each beside the saved facts it came from, for an invented person.",
    pictureNote: "Sample data",
  },
  {
    id: "pollinator-explorer",
    title: "Oregon Pollinator Explorer",
    context: "Parts of the recommendation model and data loading, on a team of five",
    line: "A web app that recommends plants to support native bees in each Oregon county, built on Oregon Bee Atlas data.",
    about:
      "The app uses records of which bees visit which plants to suggest species for habitat restoration. I was one of five Oregon State students who built it, and I worked on parts of the recommendation model and how its data is loaded.",
    stack: ["Python", "FastAPI", "React"],
    drawing: "bee",
    picture: "/projects/bee-atlas.webp",
    pictureAlt: "The explorer, with a map of Oregon and one county selected.",
    repo: "https://github.com/Kellen-Sullivan/bee-plant-data-exploration",
    site: "https://oregon-bee-project.github.io/oregon-wild-bee-and-plant-guide/",
  },
  {
    id: "acclimate",
    title: "AccliMate: Codebase Onboarding Assistant",
    context: "Question answering and code search, on a BeaverHacks 2026 team of four",
    line: "A tool that answers questions about an unfamiliar codebase and cites the relevant lines.",
    about: "It splits source code along its functions and classes, retrieves the parts that relate to a question, and asks a language model to answer from them. I wrote the question answering and the agent that searches the code.",
    stack: ["Python", "FastAPI", "ChromaDB", "D3.js"],
    drawing: "acclimate",
    picture: "/projects/acclimate.webp",
    pictureAlt: "AccliMate after indexing a repository, with a map of how its services connect.",
    repo: "https://github.com/henrykanaskie/accliMate",
  },
  {
    id: "sprite-room",
    title: "Sprite Room: Agents as Pixel Art",
    line: "A Mac app that shows running coding agents as characters in a pixel-art room.",
    about: "The app opens from the notch. Each agent is a character, and what it is doing decides how the character moves. It only reads activity and never controls an agent.",
    stack: ["Swift", "SpriteKit", "AppKit"],
    drawing: "spriteRoom",
    picture: "/projects/sprite-room.webp",
    pictureAlt: "A pixel-art office where three agents work at their desks, each with a sign showing what it is doing.",
    pictureNote: "Illustration of the app",
  },
  {
    id: "ground-control",
    title: "Ground Control: Repository Dashboard",
    line: "A dashboard that shows the status of my repositories and the coding agents working in them.",
    about: "It collects branches, unsaved changes, and agent activity from each repository in the folders I choose into one view, so I can see unfinished work at a glance.",
    stack: ["Node.js", "Swift"],
    drawing: "groundControl",
    picture: "/projects/ground-control.webp",
    pictureAlt: "Ground Control showing six sample projects as cards, with recent commits, languages, and uncommitted files.",
    pictureNote: "Sample projects",
    repo: "https://github.com/henrykanaskie/Ground-Control",
  },
  {
    id: "orchestrate",
    title: "Orchestrate: Mission Control for Agent Teams",
    line: "A tool that coordinates multiple coding agents on one project, starting each when the work it depends on is ready.",
    about: "Each team is a graph of tasks. A finished report is passed to the agents that depend on it, and the graph is drawn as the work progresses.",
    stack: ["Node.js", "Swift"],
    drawing: "orchestrate",
    picture: "/projects/orchestrate.webp",
    pictureAlt: "A five-agent documentation team drawn as a graph in Orchestrate: two agents finished, two running, one waiting.",
    pictureNote: "Sample project",
  },
  {
    id: "emnist",
    title: "Handwriting Classifier From Scratch",
    line: "A neural network that recognizes handwritten letters and digits, with backpropagation implemented in NumPy.",
    about: "The network, its weight initialization, and its training loop use no machine learning framework. I built it to understand how training works before relying on one.",
    stack: ["Python", "NumPy", "Pandas"],
    drawing: "nn",
    drawingSize: 48,
    picture: "/projects/emnist.webp",
    pictureAlt: "Handwritten digits and letters that share a shape, such as 0, O and o, each with its label.",
    pictureNote: "Drawn with characters from the dataset",
    repo: "https://github.com/henrykanaskie/emnist",
  },
  {
    id: "small-shell",
    title: "smallsh: A Unix Shell in C",
    context: "Operating systems course",
    line: "A Unix shell with background processes, I/O redirection, and signal handling.",
    about: "It runs commands in the foreground or background, redirects input and output, replaces $$ with its process ID, and handles interrupt and stop signals itself. It is course work and has known limits.",
    stack: ["C", "POSIX"],
    drawing: "smallsh",
    drawingSize: 50,
    picture: "/projects/smallsh.webp",
    pictureAlt: "A session in the shell, with its colon prompt.",
    pictureNote: "Session redrawn",
    repo: "https://github.com/henrykanaskie/small-shell",
  },
  {
    id: "aggregate-analytics",
    title: "Aggregate Analytics: NFL Margin Model",
    line: "A model that rates NFL teams after each game and compares its predicted margins with the betting line.",
    about: "Ratings account for the size of each win and for home field, and carry over between seasons. In backtests it picks slightly fewer winners than simply taking the betting favorite, and its page says so.",
    stack: ["Python", "Polars", "FastAPI"],
    drawing: "aggregateAnalytics",
    picture: "/projects/aggregate-analytics.webp",
    pictureAlt: "Six finished NFL games with final scores beside the model's projected scores and win probabilities.",
  },
  {
    id: "groupstat",
    title: "groupStat: Group Chat Rankings",
    line: "A program that ranks a group chat by message reactions, using a local copy of the macOS Messages database.",
    about: "Everything is calculated on my own computer, and no messages leave it.",
    stack: ["Python"],
    drawing: "groupStat",
    picture: "/projects/groupstat.webp",
    pictureAlt: "groupStat leaderboards for Funniest and Most Liked, with ranked bars, for an invented group chat.",
    pictureNote: "Sample data",
  },
  {
    id: "growth",
    title: "GrowthApp: Habit Tracker",
    context: "In progress",
    line: "An iPhone habit tracker that draws each habit as a strand of one graph.",
    about: "Each day a habit is kept adds a point to its strand, so the home screen becomes a picture of the record.",
    stack: ["SwiftUI", "SwiftData"],
    drawing: "growthApp",
    picture: "/projects/growth.webp",
    pictureAlt: "The habit tracker's home screen on a phone beside its orb, a glowing network where each dot is a day a habit was kept.",
    pictureNote: "Drawn from the app's code, sample data",
  },
];

/** How many cards are on the page before "Show more projects". */
export const LEAD = 6;

export const FEATURED = PROJECTS.slice(0, 3);
