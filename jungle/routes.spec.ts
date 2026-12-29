import { test, expect } from "@playwright/test";
import { makeTrail, groups, start, gate, direction } from "./src/trail";
import missions from "./missions.json" with { type: "json" };

test("each puzzle has a repeatable, connected maze with detours and a required jump", () => {
  const old = ["ConditionComparisons", "LoopAccumulation"];
  const ids = [...Object.keys(missions), ...old];
  const layouts = new Set<string>(),
    counts = new Set<number>(),
    jumps = new Set<string>();
  for (const id of ids) {
    const route = makeTrail(id);
    expect(
      JSON.stringify(makeTrail(id).mazes) === JSON.stringify(route.mazes),
      id,
    ).toBeTruthy();
    if (old.includes(id)) expect(route.groups).toEqual(groups);
    for (const [
      i,
      { edges, logs, nodes, flower, gems },
    ] of route.mazes.entries()) {
      const signature = (list: typeof edges) =>
        list
          .map((e) => [e.a, e.b].join("-"))
          .sort()
          .join(",");
      layouts.add(signature(edges));
      counts.add(logs.length);
      jumps.add(
        logs
          .map((l) =>
            [l.x.toFixed(1), (l.z - nodes[gate].z).toFixed(1)].join("/"),
          )
          .sort()
          .join(","),
      );
      expect(
        logs.every((l) =>
          [l.a, l.b].every(
            (n) => Math.abs(nodes[n][l.axis] - l[l.axis]) >= 2.25,
          ),
        ),
      ).toBeTruthy();
      const seen = new Set([start]);
      for (const n of seen) for (const to of nodes[n].links) seen.add(to);
      expect(seen.size, id).toBe(nodes.length);
      expect(
        nodes.every(
          (n) =>
            new Set(n.links.map((i) => direction(n, nodes[i]))).size ===
            n.links.length,
        ),
      ).toBeTruthy();
      expect(nodes[gate].links.length).toBe(1);
      expect(edges.length).toBeGreaterThan(nodes.length);
      expect(nodes[12].links).not.toContain(17);
      expect(new Set(gems).size).toBe(route.groups[i]);
      expect(
        gems.some(
          (n) =>
            nodes[n].links.length === 1 &&
            logs.some((e) => e.a === n || e.b === n),
        ),
        id,
      ).toBeTruthy();
      expect(new Set(logs.map((l) => l.axis)).size).toBe(2);
      expect(
        edges.includes(flower) &&
          !logs.includes(flower) &&
          logs.every((e) => edges.includes(e)),
      ).toBeTruthy();
    }
  }
  expect(layouts.size).toBe(ids.length * 3);
  expect([...counts].sort()).toEqual([2, 3, 4]);
  expect(jumps.size).toBe(ids.length * 3);
});
