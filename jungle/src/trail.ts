// At 5.7 units/second even the shortest walk to the 2.25-unit gate
// radius takes over ten seconds, excluding stops and detours.
export const courseLength = 62;
export const stations = [
  [0, 114],
  [0, 52],
  [0, -10],
];
export const entrance = (stage: number) => stations[stage][1] + courseLength;
export const logHeight = 0.81;
export const logRadius = 0.44;
export type Side = -1 | 1;
export const sides: Side[] = [-1, 1];
// Gem counts are part of the comparison and accumulation quizzes.
export const groups = [4, 3, 5];
export const totalAt = (stage: number) =>
  groups.slice(0, stage + 1).reduce((a, b) => a + b, 0);
// The page ID determines the route even if the syllabus is reordered.
export function makeTrail(page: string) {
  const seed = Array.from(page).reduce(
    (h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0,
    37,
  );
  let state = seed;
  function rand() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const fixed = page === "LoopAccumulation" || page === "ConditionComparisons";
  // Preserve gem indices from earlier checkpoints, including the old
  // random draws for two logs per stage, forks, and gem coordinates.
  for (let i = 0; i < 9; i++) rand();
  const counts = fixed
    ? groups
    : stations.map(() =>
        sides.reduce<number>((sum) => {
          const n = 1 + Math.floor(rand() * 4);
          for (let i = 0; i < 2 + n + Number(n === 1); i++) rand();
          return sum + n;
        }, 0),
      );
  const mazes = counts.map((count, stage) => buildMaze(stage, count, rand));
  // Shift each hurdle inside its corridor without changing the next maze's seed.
  for (const maze of mazes)
    for (const log of maze.logs) {
      log[log.axis] += (rand() - 0.5) * (log.axis === "x" ? 1.5 : 2.5);
    }
  const trail = mazes.flatMap(({ nodes, gems }, stage) =>
    gems.map((node) => ({ x: nodes[node].x, z: nodes[node].z, stage, node })),
  );
  function totalAt(stage: number) {
    return counts.slice(0, stage + 1).reduce((a, b) => a + b, 0);
  }
  return { trail, seed, mazes, groups: counts, totalAt };
}
export type Route = ReturnType<typeof makeTrail>;
export const start = 35,
  gate = 36;
export type Direction = "up" | "down" | "left" | "right";
type Node = { x: number; z: number; links: number[] };
export function direction(from: Node, to: Node): Direction {
  return from.x === to.x
    ? to.z < from.z
      ? "up"
      : "down"
    : to.x < from.x
      ? "left"
      : "right";
}
type Edge = { a: number; b: number; x: number; z: number; axis: "x" | "z" };
type Maze = {
  nodes: Node[];
  edges: Edge[];
  walls: Edge[];
  logs: Edge[];
  flower: Edge;
  gems: number[];
};
function buildMaze(stage: number, count: number, rand: () => number): Maze {
  function shuffle<T>(list: T[]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  const z0 = entrance(stage);
  const nodes: Node[] = Array.from({ length: start }, (_, i) => ({
    x: ((i % 5) - 2) * 6,
    z: z0 - 7 - Math.floor(i / 5) * 8,
    links: [],
  }));
  nodes.push(
    { x: 0, z: z0, links: [] },
    { x: 0, z: stations[stage][1], links: [] },
  );
  function edge(a: number, b: number) {
    const p = nodes[a],
      q = nodes[b];
    return {
      a,
      b,
      x: (p.x + q.x) / 2,
      z: (p.z + q.z) / 2,
      axis: p.x === q.x ? ("z" as const) : ("x" as const),
    };
  }

  const edges: Edge[] = [],
    walls: Edge[] = [],
    candidates: Edge[] = [];
  function connect(e: Edge) {
    edges.push(e);
    nodes[e.a].links.push(e.b);
    nodes[e.b].links.push(e.a);
  }
  // Kruskal tree plus a few loops. Leave a break in the central lane.
  for (let i = 0; i < start; i++) {
    if (i % 5 < 4) candidates.push(edge(i, i + 1));
    if (i < 30) (i === 12 ? walls : candidates).push(edge(i, i + 5));
  }
  const component = nodes.map((_, i) => i);
  const spare: Edge[] = [];
  for (const e of shuffle(candidates)) {
    const a = component[e.a],
      b = component[e.b];
    if (a === b) {
      spare.push(e);
      continue;
    }
    connect(e);
    component.forEach((v, i) => {
      if (v === b) component[i] = a;
    });
  }
  connect(edge(start, 2));
  connect(edge(32, gate));
  const cells = shuffle(
    component
      .slice(0, start)
      .map((_, i) => i)
      .filter((i) => i !== 2 && i !== 32),
  );
  const dead = cells.find((i) => nodes[i].links.length === 1);
  // A single winding path between entry and exit has no side branch.
  if (dead === undefined) return buildMaze(stage, count, rand);
  let loops = 2 + Math.floor(rand() * 3);
  for (const e of shuffle(spare)) {
    if (loops > 0 && e.a !== dead && e.b !== dead) {
      connect(e);
      loops--;
    } else walls.push(e);
  }
  const across = cells.find((i) => nodes[i].x * (nodes[dead].x || 1) < 0)!;
  const gems = [...new Set([dead, across, ...cells])].slice(0, count);
  // Guard the only approach to a required gem. Mix lateral and forward jumps.
  const paths = shuffle(edges.filter((e) => e.a < start && e.b < start));
  const first = paths.find((e) => e.a === dead || e.b === dead)!;
  const other = paths.find(
    (e) => e.axis !== first.axis && e.a !== first.a && e.b !== first.b,
  )!;
  const logs = [...new Set([first, other, ...paths])].slice(
    0,
    2 + Math.floor(rand() * 3),
  );
  const pads = paths.filter(
    (e) =>
      !logs.includes(e) &&
      !logs.some((l) => [l.a, l.b].includes(e.a) || [l.a, l.b].includes(e.b)),
  );
  const flower =
    pads.find((e) => [2, 7, 1, 3].some((n) => e.a === n || e.b === n)) ??
    pads[0];
  return { nodes, edges, walls, logs, flower, gems };
}
