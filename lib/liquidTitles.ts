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
  "A": [14.6979, 15.8438, 1.0208],
  "AccliMate:": [6.0625, 4.875, 5.9896],
  "Agent": [0.0, 17.0625, 3.5208],
  "Agents": [0.0, 14.625, 4.1458],
  "Aggregate": [0.0, 4.875, 6.0],
  "Analytics:": [5.8125, 6.0938, 5.6771],
  "Applied": [0.0, 13.4062, 4.2917],
  "Art": [13.9688, 17.0625, 2.0312],
  "Assistant": [5.7083, 8.5312, 5.5625],
  "Bee": [13.7292, 18.2812, 2.2292],
  "C": [14.9688, 10.9688, 1.0312],
  "Capacitor": [0.0, 8.5312, 5.6458],
  "Carlo": [0.0, 18.2812, 3.1354],
  "Character": [0.0, 6.0938, 5.75],
  "Classification": [0.0, 2.4375, 7.7708],
  "Codebase": [0.0, 7.3125, 5.6771],
  "Control": [4.3542, 13.4062, 4.2708],
  "Engine": [12.1146, 4.875, 3.8229],
  "Engineering": [0.0, 3.6562, 6.5417],
  "Everything": [9.8125, 0.0, 6.0625],
  "From": [12.9167, 13.4062, 3.0417],
  "GPT": [0.0, 19.5, 2.4167],
  "Habitat": [11.4583, 7.3125, 4.3958],
  "I've": [4.8854, 19.5, 2.0],
  "Intern": [7.1354, 17.0625, 3.4375],
  "Learning": [0.0, 10.9688, 4.9583],
  "Machine": [0.0, 12.1875, 4.8542],
  "Margin": [4.2083, 14.625, 4.0729],
  "Matching": [0.0, 9.75, 5.4167],
  "Mission": [11.5521, 6.0938, 4.4375],
  "Model": [11.0938, 15.8438, 3.5417],
  "Monte": [0.0, 15.8438, 3.7396],
  "NFL": [2.4792, 19.5, 2.3438],
  "Network": [10.0104, 10.9688, 4.8958],
  "Network:": [10.8229, 9.75, 5.1771],
  "Neural": [12.2188, 14.625, 3.7604],
  "Onboarding": [7.8333, 2.4375, 6.5833],
  "Orchestrate:": [8.5208, 1.2188, 7.125],
  "Oregon": [8.6875, 13.4062, 4.1667],
  "Pixel": [3.1979, 18.2812, 2.6562],
  "Portfolio": [5.0208, 10.9688, 4.9271],
  "Recommendation": [0.0, 0.0, 9.75],
  "Researcher": [6.6042, 3.6562, 6.3542],
  "Risk": [11.1771, 18.2812, 2.4896],
  "Room:": [3.8021, 15.8438, 3.5833],
  "Scratch": [11.3333, 8.5312, 4.5625],
  "Shell": [13.0208, 3.6562, 2.7708],
  "Software": [5.4792, 9.75, 5.2812],
  "Solver": [7.4479, 15.8438, 3.5833],
  "Sprite": [3.5833, 17.0625, 3.4896],
  "State": [10.6354, 17.0625, 3.2708],
  "System": [9.6875, 12.1875, 4.3438],
  "Teams": [8.3438, 14.625, 3.8125],
  "Undergraduate": [0.0, 1.2188, 8.4583],
  "University": [5.7396, 7.3125, 5.6562],
  "Unix": [8.6042, 18.2812, 2.5104],
  "as": [6.9479, 19.5, 1.5729],
  "built": [5.9167, 18.2812, 2.625],
  "for": [14.0938, 12.1875, 1.8333],
  "in": [14.4792, 2.4375, 1.1771],
  "smallsh:": [4.9167, 12.1875, 4.7083],
};
