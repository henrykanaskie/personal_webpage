// Written by scripts/liquid-titles/render.py. All sizes are in em of the title's type.

/** The page titles that exist as liquid chrome, with each picture's width (its margins included). */
export const LIQUID_TITLES: Record<string, { slug: string; width: number }> = {
  "Computer": {
    "slug": "computer",
    "width": 5.763
  },
  "Science": {
    "slug": "science",
    "width": 4.642
  },
  "Henry Kanaskie": {
    "slug": "henry-kanaskie",
    "width": 8.4
  },
  "Experience": {
    "slug": "experience",
    "width": 6.192
  },
  "Projects": {
    "slug": "projects",
    "width": 4.922
  },
  "Education": {
    "slug": "education",
    "width": 5.834
  },
  "Resume": {
    "slug": "resume",
    "width": 4.741
  }
};

/** The card titles' words, all on one sheet per theme (public/titles/cards-*.webp): x, y and width. */
export const LIQUID_WORDS: Record<string, [number, number, number]> = {
  "A": [13.4167, 23.1562, 1.0208],
  "AccliMate:": [6.0625, 6.0938, 5.9896],
  "Agent": [3.6042, 20.7188, 3.5208],
  "Agents": [4.2292, 18.2812, 4.1458],
  "Aggregate": [0.0, 6.0938, 6.0],
  "Analytics:": [0.0, 7.3125, 5.6771],
  "Applied": [8.875, 15.8438, 4.2917],
  "Art": [13.8542, 1.2188, 2.0312],
  "Assistant": [0.0, 9.75, 5.5625],
  "Brain:": [0.0, 21.9375, 3.3542],
  "C": [12.3229, 23.1562, 1.0312],
  "Capacitor": [5.7188, 8.5312, 5.6458],
  "Chat": [0.0, 23.1562, 2.9062],
  "Classifier": [5.4792, 10.9688, 5.375],
  "Codebase": [5.7396, 7.3125, 5.6771],
  "Control": [0.0, 17.0625, 4.2708],
  "Control:": [9.6562, 14.625, 4.5417],
  "Dashboard": [6.4167, 3.6562, 6.25],
  "Engineering": [6.6458, 2.4375, 6.5417],
  "Explorer": [4.9167, 14.625, 4.6771],
  "From": [12.9062, 17.0625, 3.0417],
  "GPT": [5.5417, 23.1562, 2.4167],
  "Ground": [8.625, 17.0625, 4.2188],
  "Group": [11.6354, 19.5, 3.5417],
  "GrowthApp:": [7.0104, 1.2188, 6.7812],
  "Habit": [6.8333, 21.9375, 3.1979],
  "Handwriting": [0.0, 1.2188, 6.9479],
  "Idella:": [3.4167, 21.9375, 3.3542],
  "Intern": [10.7396, 20.7188, 3.4375],
  "Learning": [10.9167, 10.9688, 4.9583],
  "Library": [8.4375, 18.2812, 4.1042],
  "Machine": [0.0, 14.625, 4.8542],
  "Margin": [0.0, 19.5, 4.0729],
  "Matching": [0.0, 10.9688, 5.4167],
  "Mission": [11.4792, 7.3125, 4.4375],
  "Model": [0.0, 20.7188, 3.5417],
  "NFL": [8.0208, 23.1562, 2.3438],
  "Network": [10.5521, 13.4062, 4.8958],
  "Onboarding": [0.0, 2.4375, 6.5833],
  "Orchestrate:": [8.5208, 0.0, 7.125],
  "Oregon": [0.0, 18.2812, 4.1667],
  "Paper": [12.6042, 18.2812, 3.3854],
  "Pixel": [13.25, 2.4375, 2.6562],
  "Pollinator": [0.0, 12.1875, 5.375],
  "Rankings": [10.7917, 12.1875, 5.2083],
  "Real": [13.2708, 21.9375, 2.5312],
  "Repository": [6.1667, 4.875, 6.0938],
  "Research": [5.4375, 12.1875, 5.2917],
  "Researcher": [0.0, 3.6562, 6.3542],
  "Resumes": [5.3438, 13.4062, 5.1458],
  "Robotic": [0.0, 15.8438, 4.3854],
  "Room:": [12.3229, 4.875, 3.5833],
  "Scratch": [11.4271, 8.5312, 4.5625],
  "Shell": [13.2292, 15.8438, 2.7708],
  "Software": [0.0, 13.4062, 5.2812],
  "Solver": [7.9896, 19.5, 3.5833],
  "Sorting": [4.3333, 17.0625, 4.2292],
  "Sprite": [7.1875, 20.7188, 3.4896],
  "State": [12.7292, 3.6562, 3.2708],
  "Teams": [12.1146, 6.0938, 3.8125],
  "Tracker": [4.4479, 15.8438, 4.3646],
  "TrashBot:": [5.625, 9.75, 5.5312],
  "Undergraduate": [0.0, 0.0, 8.4583],
  "University": [0.0, 8.5312, 5.6562],
  "Unix": [2.9688, 23.1562, 2.5104],
  "Waste": [4.1354, 19.5, 3.7917],
  "Work": [10.0938, 21.9375, 3.1146],
  "as": [14.2604, 14.625, 1.5729],
  "for": [10.4271, 23.1562, 1.8333],
  "groupStat:": [0.0, 4.875, 6.1042],
  "in": [14.2396, 20.7188, 1.1771],
  "smallsh:": [11.2188, 9.75, 4.7083],
};
