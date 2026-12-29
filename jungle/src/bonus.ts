import * as T from "three";
import type { Route } from "./trail";

export function bonuses(scene: T.Scene, mazes: Route["mazes"]) {
  const flower = new T.Group();
  const petal = new T.SphereGeometry(1, 12, 8);
  const pink = new T.MeshStandardMaterial({
    color: 0xff4779,
    emissive: 0x740e35,
  });
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    const leaf = new T.Mesh(petal, pink);
    leaf.scale.set(0.78, 0.22, 0.4);
    leaf.rotation.y = -angle;
    leaf.position.set(0.93 * Math.cos(angle), 0.2, 0.93 * Math.sin(angle));
    flower.add(leaf);
  }
  const gold = new T.MeshStandardMaterial({
    color: 0xffd039,
    emissive: 0xb46400,
  });
  const center = new T.Mesh(petal, gold);
  center.scale.set(0.93, 0.4, 0.93);
  center.position.y = 0.21;
  flower.add(center);
  scene.add(flower);
  const hoop = new T.TorusGeometry(0.88, 0.13, 8, 32);
  const star = new T.OctahedronGeometry(0.2);
  const light = new T.MeshBasicMaterial({ color: 0xfffcc1 });
  const rings = Array.from(
    { length: Math.max(...mazes.map((m) => m.logs.length)) + 1 },
    () => {
      const ring = new T.Mesh(hoop, gold);
      for (let i = 0; i < 4; i++) {
        const gem = new T.Mesh(star, light);
        gem.position.set(
          0.88 * Math.cos((i * Math.PI) / 2),
          0.88 * Math.sin((i * Math.PI) / 2),
          0,
        );
        ring.add(gem);
      }
      scene.add(ring);
      return ring;
    },
  );
  let launched = false;
  function reset(stage: number) {
    launched = false;
    const { flower: pad, logs } = mazes[stage];
    flower.position.set(pad.x, 0, pad.z);
    const spots = [pad, ...logs];
    rings.forEach((ring, i) => {
      const e = spots[i];
      ring.visible = !!e;
      if (!e) return;
      ring.rotation.y = e.axis === "x" ? Math.PI / 2 : 0;
      ring.position.set(e.x, i === 0 ? 3.45 : 2.3, e.z);
    });
  }
  reset(0);
  function spring(pos: T.Vector3, reduced: boolean) {
    const touching =
      Math.hypot(pos.x - flower.position.x, pos.z - flower.position.z) < 1.15;
    if (!touching) launched = false;
    const fire = touching && !launched && pos.y < 0.6;
    if (fire) launched = true;
    flower.scale.y = launched && !reduced ? 0.5 : 1;
    return fire;
  }
  function collect(pos: T.Vector3, time: number, reduced: boolean) {
    for (const ring of rings) {
      if (!ring.visible) continue;
      if (!reduced) ring.rotation.z = time * 1.6;
      if (
        Math.abs(pos.z - ring.position.z) < 1.15 &&
        Math.abs(pos.x - ring.position.x) < 1.15 &&
        Math.abs(pos.y + 1.1 - ring.position.y) < 1
      ) {
        ring.visible = false;
        return ring.position;
      }
    }
  }
  return {
    reset,
    spring,
    collect,
    saved: () => rings.map((r) => !r.visible),
    restore: (taken: boolean[]) =>
      rings.forEach((r, i) => {
        r.visible = r.visible && !taken[i];
      }),
  };
}
