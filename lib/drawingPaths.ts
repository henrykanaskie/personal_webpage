// ─── Line drawings' path data, loaded on demand ─────────────────────────────
// The drawings were about 4MB of path strings. Imported statically they went
// out twice with the CS page (in its HTML and in its JS) before anything was
// interactive. Each is now its own chunk, fetched when the drawing comes
// near the screen (`AnimatedSvg`), and shared by every copy of it.

const loaders = {
  acclimate: () => import("@/svgs/acclimatePaths").then((m) => m.acclimatePaths),
  aggregateAnalytics: () => import("@/svgs/aggregateAnalyticsPaths").then((m) => m.aggregateAnalyticsPaths),
  bee: () => import("@/svgs/beePaths").then((m) => m.beePaths),
  capMatch: () => import("@/svgs/capMatchPaths").then((m) => m.capMatchPaths),
  cpu: () => import("@/svgs/cpuPaths").then((m) => m.cpuPaths),
  daimler: () => import("@/svgs/daimlerPaths").then((m) => m.daimlerPaths),
  drones: () => import("@/svgs/dronesPaths").then((m) => m.dronesPaths),
  fpga: () => import("@/svgs/fpgaPaths").then((m) => m.fpgaPaths),
  gptScratch: () => import("@/svgs/gptScratchPaths").then((m) => m.gptScratchPaths),
  groundControl: () => import("@/svgs/groundControlPaths").then((m) => m.groundControlPaths),
  groupStat: () => import("@/svgs/groupStatPaths").then((m) => m.groupStatPaths),
  growthApp: () => import("@/svgs/growthAppPaths").then((m) => m.growthAppPaths),
  idella: () => import("@/svgs/idellaPaths").then((m) => m.idellaPaths),
  nn: () => import("@/svgs/nnPaths").then((m) => m.nnPaths),
  orchestrate: () => import("@/svgs/orchestratePaths").then((m) => m.orchestratePaths),
  researchBrain: () => import("@/svgs/researchBrainPaths").then((m) => m.researchBrainPaths),
  rocket: () => import("@/svgs/rocketPaths").then((m) => m.rocketPaths),
  sat: () => import("@/svgs/satPaths").then((m) => m.satPaths),
  smallsh: () => import("@/svgs/smallshPaths").then((m) => m.smallshPaths),
  spriteRoom: () => import("@/svgs/spriteRoomPaths").then((m) => m.spriteRoomPaths),
  thruster: () => import("@/svgs/thrusterPaths").then((m) => m.thrusterPaths),
  trashBot: () => import("@/svgs/trashBotPaths").then((m) => m.trashBotPaths),
} satisfies Record<string, () => Promise<string[]>>;

export type DrawingName = keyof typeof loaders;

const cache = new Map<DrawingName, Promise<string[]>>();

export function loadDrawing(name: DrawingName): Promise<string[]> {
  let p = cache.get(name);
  if (!p) {
    p = loaders[name]();
    // a failed fetch can be tried again the next time it's asked for
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return p;
}
