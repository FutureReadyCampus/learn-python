import type { notebook } from "./checkpoint";
import { tricks } from "./tricks";
import { bonuses } from "./bonus";
import type { Cue } from "./Feedback";
import { wildlife } from "./wildlife";
import {
  stations,
  entrance,
  logHeight,
  logRadius,
  direction,
  start,
  gate,
  type Direction,
} from "./trail";
import * as T from "three";
import { island } from "./island";

function explorer() {
  const body = new T.Group();
  const cube = new T.BoxGeometry();
  function part(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent = body,
  ) {
    const p = new T.Mesh(cube, new T.MeshStandardMaterial({ color: c }));
    p.scale.set(w, h, d);
    p.position.set(x, y, z);
    p.castShadow = true;
    parent.add(p);
    return p;
  }
  const skin = "#efab68",
    boot = "#432b28",
    shirt = "#13a59b";
  part(shirt, 0, 1, 0, 0.74, 0.76, 0.48);
  part(skin, 0, 1.69, 0, 0.7, 0.62, 0.65);
  part(boot, 0, 1.72, 0.28, 0.76, 0.57, 0.16);
  part("#ec9829", 0, 2, 0, 1.15, 0.12, 1);
  part("#ffcd62", 0, 2.16, 0, 0.76, 0.26, 0.73);
  part(boot, 0, 2.07, 0, 0.8, 0.1, 0.76);
  part("#ee4827", 0, 1.37, 0, 0.83, 0.16, 0.6);
  part("#c05d20", 0, 1, 0.32, 0.62, 0.65, 0.32);
  part("#ffb332", 0, 1.11, 0.5, 0.5, 0.25, 0.08);
  part("#fff3b3", 0, 1, 0.55, 0.12, 0.17, 0.05);
  const limbs: T.Group[] = [];
  for (const side of [-1, 1]) {
    part(boot, side * 0.16, 1.73, -0.33, 0.078, 0.11, 0.03);
    const leg = new T.Group(),
      arm = new T.Group();
    leg.position.set(side * 0.195, 0.68, 0);
    arm.position.set(side * 0.49, 1.28, 0);
    body.add(leg, arm);
    limbs.push(leg, arm);
    part("#253e56", 0, -0.27, 0, 0.32, 0.55, 0.37, leg);
    part(boot, 0, -0.56, -0.04, 0.36, 0.22, 0.48, leg);
    part(shirt, 0, -0.14, 0, 0.26, 0.32, 0.4, arm);
    part(skin, 0, -0.47, 0, 0.24, 0.36, 0.32, arm);
  }
  return { body, limbs };
}

export function mountWorld(
  canvas: HTMLCanvasElement,
  report: (
    near: boolean,
    count: number,
    cell: number,
    next: number | null,
    taken: number[],
  ) => void,
  position: (x: number, z: number) => void,
  onJump: (needed: boolean) => void,
  onDistance: (meters: number) => void,
  openMission: () => void,
  reduced: boolean,
  play: (cue: Cue) => void,
  onBonus: (n: number) => void,
  book: ReturnType<typeof notebook>,
) {
  const { trail, mazes, totalAt, seed } = book.route;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(57, 1, 0.1, 85);
  scene.background = new T.Color("#96e8f5");
  scene.fog = new T.FogExp2(
    ["#99dccc", "#9edada", "#ffd09e", "#b4c4bc", "#8799d5"][seed % 5],
    0.027,
  );
  scene.add(new T.HemisphereLight("#fffbe4", "#76adbf", 1.38));
  const sun = new T.DirectionalLight(
    ["#ffe1a0", "#fff4d1", "#ffc384", "#ffe7c3", "#b9ceff"][seed % 5],
    2.35,
  );
  sun.position.set(12, 26, 10);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -25,
    right: 25,
    top: 25,
    bottom: -25,
    near: 0.5,
    far: 65,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.045;
  scene.add(sun, sun.target);
  const { falls, curtains, doors } = island(scene, book.route);
  const animate = wildlife(scene);
  animate(0, new T.Vector3(), 0);
  const { body, limbs } = explorer();
  scene.add(body);
  const stunt = tricks(scene, body, reduced);
  body.traverse((o) => (o.castShadow = false));
  const pos = body.position;
  pos.set(0, 0.09, entrance(0));
  const shade = new T.Mesh(
    new T.CircleGeometry(0.58, 24),
    new T.MeshBasicMaterial({
      color: 0x101510,
      transparent: true,
      opacity: 0.36,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  scene.add(shade);
  const beacon = new T.Group(),
    lamp = new T.PointLight(0xffc044, 22, 6);
  const gem = new T.OctahedronGeometry(0.42);
  const marker = new T.Mesh(gem, new T.MeshBasicMaterial({ color: 0xffe849 }));
  const ring = new T.Mesh(
    new T.TorusGeometry(1.34, 0.065, 8, 48),
    marker.material,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.36;
  lamp.position.y = 2;
  beacon.add(marker, ring, lamp);
  scene.add(beacon);
  const gems = Array.from({ length: trail.length }, (_, i) => {
    const obj = new T.Mesh(
      gem,
      new T.MeshStandardMaterial({
        color: "#46fff7",
        emissive: "#0088a1",
        flatShading: true,
      }),
    );
    obj.position.set(trail[i].x, 1, trail[i].z);
    obj.scale.set(0.56, 0.91, 0.56);
    scene.add(obj);
    return obj;
  });
  const dust = new T.BufferGeometry();
  const coords = new Float32Array(480 * 3);
  for (let i = 0; i < coords.length; i++)
    coords[i] = i % 3 === 1 ? Math.random() * 6 : Math.random() * 36 - 18;
  dust.setAttribute("position", new T.BufferAttribute(coords, 3));
  const flies = new T.Points(
    dust,
    new T.PointsMaterial({ color: 0xfff08a, size: 0.075 }),
  );
  scene.add(flies);
  const burst = new T.Group();
  scene.add(burst);
  const bits = Array.from({ length: 24 }, (_, i) => {
    const bit = new T.Mesh(
      gem,
      new T.MeshBasicMaterial({ color: i % 2 ? 0xffde52 : 0x86fffb }),
    );
    burst.add(bit);
    return bit;
  });
  let age = 2;
  function celebrate(where: T.Vector3) {
    age = 0;
    burst.position.copy(where);
    burst.position.y = Math.max(1, where.y);
  }
  const keys = new Set<string>();
  let waiting = false,
    previous = 0,
    clock = 0,
    walk = 0,
    vy = 0,
    goal = 0,
    stop = false,
    near = false,
    count = 0;
  const collected = new Set<number>();
  let cell = start,
    next: number | null = null;
  function notify() {
    report(near, count, cell, next, [...collected]);
  }
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w && h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  });
  resize.observe(canvas);
  const events = new AbortController(),
    opts = { signal: events.signal };
  // Embedded browsers may focus the modal instead of the canvas, or
  // dispatch both key events between frames. Keep a short tap in simulation time.
  const taps = new Map<string, number>();
  const moves = new Set([
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
  ]);
  function clearInput() {
    keys.clear();
    taps.clear();
  }
  function jump() {
    if (!stop && vy === 0) {
      vy = 6.8;
      stunt.launch(vy);
      play("jump");
    }
  }
  function step(dir: Direction) {
    if (stop) return;
    const { nodes } = mazes[goal];
    if (next !== null) {
      if (direction(nodes[next], nodes[cell]) !== dir) return;
      [cell, next] = [next, cell];
    } else {
      const to = nodes[cell].links.find(
        (id) => direction(nodes[cell], nodes[id]) === dir,
      );
      if (to === undefined || (to === gate && count !== totalAt(goal))) return;
      next = to;
    }
    canvas.focus();
    notify();
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        stop ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !canvas.closest("dialog[open]") ||
        !(
          e.target instanceof Node &&
          canvas.closest("dialog")?.contains(e.target)
        )
      )
        return;
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("input, textarea, select, [contenteditable=true]")
      )
        return;
      const code = e.code;
      if (code === "KeyE" && near) {
        e.preventDefault();
        if (!e.repeat) openMission();
        return;
      }
      if (code === "Space") {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        if (!e.repeat) jump();
        return;
      }
      if (!moves.has(code) && code !== "ShiftLeft") return;
      e.preventDefault();
      if (!e.repeat && moves.has(code)) {
        taps.clear();
        taps.set(code, clock + 0.18);
      }
      keys.add(code);
    },
    opts,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
  window.addEventListener("blur", clearInput, opts);
  document.addEventListener("visibilitychange", clearInput, opts);
  canvas.addEventListener("pointerdown", () => canvas.focus(), opts);
  const held = (code: string) =>
    keys.has(code) || (taps.get(code) ?? 0) > clock;
  const pressed = (k: string, alt = "") => Number(held(k) || held(alt));
  let lastMeters = -1;
  const extras = bonuses(scene, mazes);
  let score = 0;
  const target = new T.Vector3();
  let initialized = false,
    lastSave = -1,
    lastState = "";
  function save() {
    if (!initialized) return;
    const current = JSON.stringify([
      goal,
      cell,
      next,
      pos.x,
      pos.y,
      pos.z,
      vy,
      score,
      count,
      near,
    ]);
    if (current === lastState) return;
    lastState = current;
    book.write("world", {
      goal,
      x: pos.x,
      z: pos.z,
      y: pos.y,
      vy,
      cell,
      next,
      score,
      gems: [...collected],
      rings: extras.saved(),
      near,
    });
  }
  window.addEventListener("pagehide", save, opts);
  document.addEventListener("visibilitychange", save, opts);

  function render(now: number) {
    const elapsed = Math.max(0, (now - previous) / 1000);
    previous = now;
    if (
      !initialized ||
      document.hidden ||
      (stop && renderer.info.render.frame > 0)
    )
      return;
    const dt = Math.min(0.05, stunt.step(elapsed));
    clock += dt;
    if (!reduced) animate(clock, pos, dt);
    const { nodes, logs } = mazes[goal];
    const complete = count === totalAt(goal);
    const horizontal =
      pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft");
    const vertical = pressed("KeyS", "ArrowDown") - pressed("KeyW", "ArrowUp");
    if (horizontal) step(horizontal > 0 ? "right" : "left");
    else if (vertical) step(vertical > 0 ? "down" : "up");
    const clearance = logRadius + 0.35;
    let blocked = false,
      walking = false,
      onLog = false;
    if (next !== null) {
      const to = nodes[next];
      const dx = to.x - pos.x,
        dz = to.z - pos.z;
      const distance = Math.hypot(dx, dz);
      let travel = Math.min(dt * (pressed("ShiftLeft") ? 9 : 5.7), distance);
      const log = logs.find(
        (e) => (e.a === cell && e.b === next) || (e.b === cell && e.a === next),
      );
      if (log) {
        const beyond = Math.abs(to[log.axis] - log[log.axis]);
        const ahead = distance - beyond;
        if (pos.y < logHeight && ahead >= clearance - 0.0001) {
          travel = Math.min(travel, Math.max(0, ahead - clearance));
          blocked = ahead - travel < 1.65;
        }
        onLog = Math.abs(ahead - travel) < clearance - 0.0001;
      }
      if (travel > 0) {
        pos.x += (dx * travel) / distance;
        pos.z += (dz * travel) / distance;
        body.rotation.y = Math.atan2(-dx, -dz);
        walking = true;
        walk += travel * 1.8;
      }
      if (distance <= travel) {
        pos.x = to.x;
        pos.z = to.z;
        cell = next;
        next = null;
        notify();
      }
    }
    position(pos.x, pos.z);
    if (blocked !== waiting) {
      waiting = blocked;
      onJump(blocked);
    }
    curtains.forEach((b, i) => {
      const open = i < goal || (i === goal && complete);
      b.position.y = reduced
        ? open
          ? -6
          : 0
        : T.MathUtils.damp(b.position.y, open ? -6 : 0, 9, dt);
      doors[i].position.y = reduced
        ? i < goal
          ? -4
          : 0
        : T.MathUtils.damp(doors[i].position.y, i < goal ? -4 : 0, 6, dt);
    });
    let ground: number = stations.some(
      ([a, b]) => Math.hypot(pos.x - a, pos.z - b) < 1.8,
    )
      ? 0.32
      : 0.09;
    if (onLog && pos.y >= logHeight) ground = logHeight;
    vy -= 18 * dt;
    pos.y += vy * dt;
    if (pos.y <= ground) {
      pos.y = ground;
      vy = 0;
    }
    if (extras.spring(pos, reduced)) {
      vy = 10.5;
      stunt.launch(vy);
      play("spring");
    }
    const bonus = extras.collect(pos, clock, reduced);
    if (bonus) {
      stunt.collect();
      onBonus(++score);
      save();
      play("ring");
      celebrate(bonus);
    }
    stunt.animate(dt, pos.y <= ground && vy === 0);
    shade.position.set(pos.x, ground + 0.01, pos.z);
    limbs.forEach(
      (l, i) =>
        (l.rotation.x =
          (i === 0 || i === 3 ? 1 : -1) *
          (vy ? 0.48 : walking ? Math.sin(walk) * 0.72 : 0)),
    );
    const [gx, gz] = stations[goal];
    beacon.position.set(gx, 0, gz);
    const distance = Math.hypot(gx - pos.x, gz - pos.z);
    const meters = Math.ceil(distance);
    if (meters !== lastMeters) {
      lastMeters = meters;
      onDistance(meters);
    }
    beacon.visible = complete && distance < 12;
    const arrived = distance < 2.25 && count === totalAt(goal);
    if (arrived !== near) {
      near = arrived;
      notify();
    }
    marker.position.y = 2.65 + (reduced ? 0 : Math.sin(clock * 3) * 0.23);
    if (!reduced) {
      marker.rotation.y = clock * 2;
      flies.position.y = Math.sin(clock) * 0.35;
      for (const f of falls.children)
        f.position.y = (f.position.y + 8 - dt * 6) % 8;
    }
    gems.forEach((g, i) => {
      const item = trail[i];
      g.visible = !collected.has(i) && item.stage === goal;
      if (!g.visible) return;
      if (!reduced) {
        g.rotation.y = clock * 2;
        g.position.y = 1 + Math.sin(clock * 3 + g.position.z) * 0.12;
      }
      if (Math.hypot(pos.x - item.x, pos.z - item.z) < 1.05) {
        g.visible = false;
        celebrate(g.position);
        play("gem");
        collected.add(i);
        count++;
        save();
        notify();
      }
    });
    age += dt;
    burst.visible = !reduced && age < 0.84;
    if (burst.visible)
      bits.forEach((b, i) => {
        const r = age * (2 + (i % 4));
        b.scale.setScalar((0.84 - age) * 0.31);
        b.position.set(
          Math.cos(i * 2.4) * r,
          age * (4 + (i % 5) - 8 * age),
          Math.sin(i * 2.4) * r,
        );
      });
    target.set(pos.x, 1.12, pos.z - 0.7);
    camera.position.set(pos.x, 9.2, pos.z + 8.2);
    camera.lookAt(target);
    if (Math.abs(sun.target.position.z - pos.z) > 13) {
      sun.target.position.z = pos.z;
      sun.position.z = pos.z + 10;
      renderer.shadowMap.needsUpdate = true;
    }
    flies.position.z = pos.z;
    if (clock - lastSave > 0.5) {
      save();
      lastSave = clock;
    }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(render);
  return {
    step,
    jump,
    motion(value: boolean) {
      reduced = value;
      stunt.motion(value);
    },
    update(index: number, paused: boolean) {
      if (goal !== index) {
        celebrate(pos);
        pos.set(0, 0.09, entrance(index));
        cell = start;
        next = null;
        vy = 0;
        if (index < goal) onBonus((score = 0));
        extras.reset(index);
        stunt.reset();
        // A sidebar jump can start at the previous gate. Clear it before
        // the first frame so its foliage doesn't cover the explorer.
        for (let i = 0; i < index; i++) {
          curtains[i].position.y = -6;
          doors[i].position.y = -4;
        }
        goal = index;
        count = totalAt(index - 1);
        near = false;
        collected.clear();
      }
      if (!initialized) {
        const saved = book.read<{
          goal: number;
          x: number;
          z: number;
          y: number;
          vy: number;
          cell: number;
          next: number | null;
          score: number;
          gems: number[];
          rings: boolean[];
          near: boolean;
        } | null>("world", null);
        if (
          saved &&
          saved.goal === index &&
          Array.isArray(saved.gems) &&
          Array.isArray(saved.rings) &&
          Number.isFinite(saved.x + saved.y + saved.z + saved.vy)
        ) {
          const { nodes } = mazes[goal];
          if (
            nodes[saved.cell] &&
            (saved.next === null ||
              nodes[saved.cell].links.includes(saved.next))
          ) {
            cell = saved.cell;
            next = saved.next;
            pos.set(saved.x, saved.y, saved.z);
            vy = saved.vy;
          } else if (saved.near) {
            cell = gate;
            pos.set(0, 0.32, stations[goal][1]);
          }
          for (const i of saved.gems)
            if (trail[i]?.stage === goal) collected.add(i);
          count = totalAt(index - 1) + collected.size;
          extras.restore(saved.rings);
          onBonus((score = saved.score));
          near = saved.near;
        }
        initialized = true;
      }
      notify();
      save();
      stop = paused;
      clearInput();
    },
    dispose() {
      save();
      events.abort();
      resize.disconnect();
      renderer.setAnimationLoop(null);
      const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
      scene.traverse((obj) => {
        if (
          obj instanceof T.Mesh ||
          obj instanceof T.Points ||
          obj instanceof T.Sprite
        ) {
          if (obj instanceof T.InstancedMesh) obj.dispose();
          if (!(obj instanceof T.Sprite)) resources.add(obj.geometry);
          resources.add(obj.material);
          if (obj.material.map) resources.add(obj.material.map);
        }
      });
      resources.forEach((r) => r.dispose());
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
