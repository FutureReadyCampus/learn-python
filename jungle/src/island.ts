import * as T from "three";

import {
  stations,
  type Route,
  sides,
  entrance,
  logRadius,
  logHeight,
} from "./trail";
const tau = Math.PI * 2;
export function island(scene: T.Scene, route: Route) {
  const { mazes } = route;
  let seed = 1 + (route.seed % 2147483646);
  const biome = route.seed % 5;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const box = new T.BoxGeometry(),
    stone = new T.DodecahedronGeometry(0.5),
    trunk = new T.CylinderGeometry(0.38, 0.55, 1, 9),
    spike = new T.OctahedronGeometry(0.5);
  const leaf = new T.SphereGeometry(0.5, 7, 4);
  const materials = new Map<string, T.MeshStandardMaterial>();
  function material(color: string) {
    let m = materials.get(color);
    if (!m) {
      m = new T.MeshStandardMaterial({
        color,
        flatShading: true,
        roughness: 0.88,
      });
      materials.set(color, m);
    }
    return m;
  }
  // Batch all fixed pieces of the same shape and surface in one draw.
  const batches = new Map<T.BufferGeometry, Map<T.Material, T.Matrix4[]>>();
  const transform = new T.Object3D();
  function put(
    g: T.BufferGeometry,
    c: string | T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tilt = 0,
  ) {
    const m = typeof c === "string" ? material(c) : c;
    if (!batches.has(g)) batches.set(g, new Map());
    const batch = batches.get(g)!;
    if (!batch.has(m)) batch.set(m, []);
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(0, yaw, tilt, "YXZ");
    transform.updateMatrix();
    batch.get(m)!.push(transform.matrix.clone());
  }
  function paint(base: string, count: number, size: number, repeat: number) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = rand() < 0.5 ? "#24361725" : "#ffed9e30";
      ctx.fillRect(
        rand() * 512,
        rand() * 512,
        rand() * size + 1,
        rand() * size * 0.55 + 1,
      );
    }
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(repeat, repeat);
    texture.anisotropy = 4;
    return new T.MeshStandardMaterial({
      map: texture,
      roughness: 1,
      flatShading: true,
    });
  }
  const moss = paint(
      ["#679341", "#548270", "#929048", "#517455", "#455b73"][biome],
      8500,
      12,
      12,
    ),
    rock = paint("#879587", 5000, 24, 1),
    sand = paint(
      ["#daa962", "#d4bfa0", "#d58a4c", "#b8ad76", "#a4b4cc"][biome],
      6000,
      16,
      1,
    );
  const bark = paint("#754128", 4200, 30, 1);
  const gold = "#ffbd37",
    jade = "#18cfac",
    green = ["#246638", "#147562", "#69802f", "#28634c", "#315873"][biome];
  const glow = new T.MeshBasicMaterial({ color: "#fff4a1" });
  const depth = entrance(0) + 30;
  moss.map!.repeat.y = depth / 4;
  put(box, moss, 0, -0.36, depth / 2 - 24, 70, 0.7, depth);
  for (let i = 0; i < 100; i++) {
    const a = (i * tau) / 100,
      r = 23 + rand() * 6,
      h = 3 + rand() * 10;
    const x = r * Math.sin(a),
      z = r * Math.cos(a);
    if (z > 0 && Math.abs(x) < 19) continue;
    put(stone, "#47645b", x, h * 0.29, z, 5 + rand() * 5, h, 6, a);
    put(stone, green, x, h * 0.75, z, 6, 2, 6, a);
  }
  for (const maze of mazes)
    for (const { a, b } of maze.edges) {
      const start = [maze.nodes[a].x, maze.nodes[a].z],
        end = [maze.nodes[b].x, maze.nodes[b].z];
      const dx = end[0] - start[0],
        dz = end[1] - start[1],
        steps = Math.ceil(Math.hypot(dx, dz));
      for (let i = 0; i <= steps; i++) {
        const x = start[0] + (dx * i) / steps,
          z = start[1] + (dz * i) / steps;
        put(
          stone,
          sand,
          x,
          0.012,
          z,
          2.6 + rand() * 0.65,
          0.1,
          2.4,
          Math.atan2(dx, dz),
        );
        for (let j = 0; j < 2; j++)
          put(
            stone,
            "#f4cd86",
            x + rand() * 3 - 1.5,
            0.065,
            z + rand(),
            0.18,
            0.04,
            0.12,
            rand() * tau,
          );
      }
    }
  function plant(x: number, z: number, s: number) {
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        dx = Math.cos(a) * s * 0.35,
        dz = -Math.sin(a) * s * 0.35;
      put(
        leaf,
        ["#218641", "#78bd3b", "#116b50"][j % 3],
        x + dx,
        s * (0.22 + rand() * 0.2),
        z + dz,
        s,
        0.13 * s,
        0.33 * s,
        a,
        0.3 + rand() * 0.8,
      );
    }
    if (rand() < 0.5) {
      const c =
        rand() < 0.5
          ? ["#ff543f", "#ec78b2", "#ff972d", "#bd8af1", "#60ede3"][biome]
          : "#ffcf48";
      for (let j = 0; j < 5; j++)
        put(
          spike,
          c,
          x + Math.sin(j * 1.26) * 0.12,
          s * 0.73,
          z + Math.cos(j * 1.26) * 0.12,
          0.2,
          0.44,
          0.22,
          j * 1.26,
          0.46,
        );
      put(stone, gold, x, s * 0.87, z, 0.18, 0.23, 0.18);
    }
  }
  // Dense tree line beyond both banks, even when the camera follows a side path.
  for (const side of sides)
    for (let z = -15; z < entrance(0) + 6; z += 3) {
      const x = side * (23 + rand() * 3),
        h = 6 + rand() * 7;
      put(stone, green, x, h * 0.28, z, 7, h * 0.7, 7);
      put(trunk, bark, x, h / 2, z, 1.5, h, 1.5);
      put(stone, "#267547", x, h, z, 8, 5, 8);
    }
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 42 - 21,
      z = rand() * depth - 21;
    if (Math.abs(x) < (i < 350 ? 18 : 15.5)) continue;
    if (i < 350) {
      const h = 4.4 + rand() * 7;
      put(trunk, bark, x, h / 2, z, 0.85, h, 0.85);
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4,
          dx = Math.cos(a),
          dz = -Math.sin(a);
        put(
          leaf,
          [green, "#43983e", "#18835b"][j % 3],
          x + dx * 1.65,
          h + rand(),
          z + dz * 1.65,
          5,
          0.85,
          1.55,
          a,
          0.43 - rand() * 0.9,
        );
        if (j < 3)
          put(
            trunk,
            bark,
            x + dx * 0.43,
            0.5,
            z + dz * 0.43,
            0.44,
            1.8,
            0.44,
            a,
            0.68,
          );
        if (j % 3 === 0)
          put(
            trunk,
            green,
            x + dx * 2,
            h - 1.7,
            z + dz * 2,
            0.052,
            3 + rand() * 2,
            0.052,
          );
      }
    } else if (i < 520) {
      put(stone, rock, x, 0.22, z, 1.6, 1.4, 1.6, rand() * 3);
    } else plant(x, z, 0.42 + rand() * 1.2);
  }
  // Stepped sanctuary, inlaid lintels and hanging vines.
  for (let i = 0; i < 5; i++)
    put(box, rock, 0, i * 0.45, -15, 16 - i * 1.6, 0.48, 7 - i * 0.5);
  for (let i = 0; i < 7; i++)
    put(box, sand, 0, 0.15 + i * 0.31, -10.6 - i * 0.45, 4, 0.32, 1);
  for (const x of [-4, -2, 2, 4]) {
    put(box, rock, x, 4, -14, 1.4, 5, 2);
    for (let i = 0; i < 5; i++)
      put(box, i === 3 ? gold : green, x, 2 + i, -14, 1.6, 0.18, 2.2);
    put(spike, jade, x, 4.5, -12.94, 0.86, 1.35, 0.32);
  }
  for (let i = 0; i < 4; i++)
    put(box, i === 1 ? gold : rock, 0, 6.4 + i * 0.5, -14, 12 - i * 2, 0.6, 4);
  put(box, "#173431", 0, 4, -14.4, 4, 4.5, 0.5);
  put(spike, glow, 0, 7, -11.9, 1.36, 1.6, 0.6);
  for (let i = 0; i < 45; i++)
    put(trunk, green, rand() * 12 - 6, 6.5, -11.9, 0.09, rand() * 3, 0.09);
  // Raised camp with canvas roof and timber crates.
  for (const x of [16, 20])
    for (const z of [-5, 0]) {
      put(trunk, bark, x, 1.8, z, 0.32, 3.6, 0.32);
    }
  for (let i = 0; i < 10; i++)
    put(box, bark, 18, 0.08, -5 + i * 0.56, 5, 0.2, 0.52);
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++)
      put(
        box,
        i % 2 ? "#df5337" : "#ffd477",
        18 + side * 1.44,
        3.76,
        -5.5 + i * 0.75,
        3.5,
        0.18,
        0.76,
        0,
        -side * 0.45,
      );
  for (const x of [16, 17.2, 19.5]) {
    put(box, bark, x, 0.73, -3, 1.1, 1.1, 1.1);
    for (const y of [0.34, 1.09]) put(box, gold, x, y, -3, 1.15, 0.11, 1.15);
  }
  const falls = new T.Group();
  scene.add(falls);
  const water = new T.MeshStandardMaterial({
    color: "#20cbd8",
    roughness: 0.22,
    emissive: "#095562",
  });
  put(trunk, water, -18, 0.015, -8, 10, 0.22, 15);
  for (let i = 0; i < 13; i++) {
    const z = i * 0.52 - 11;
    put(stone, rock, -20, 3, z, 4, 12, 3);
    put(trunk, water, -18, 4, z, 1.2, 8, 1.1);
    for (let j = 0; j < 4; j++) {
      const foam = new T.Mesh(leaf, material("#e5fff9"));
      foam.position.set(-17.4 + rand() * 0.3, rand() * 8, z);
      foam.scale.set(0.15, 0.8 + rand(), 0.12);
      falls.add(foam);
      put(stone, "#e5fff9", -17 + rand(), 0.17, z + rand(), 1, 0.5, 1);
    }
  }
  for (const [x, z] of stations) {
    put(trunk, rock, x, 0.11, z, 3.8, 0.24, 3.8);
    put(trunk, gold, x, 0.23, z, 3.4, 0.07, 3.4);
    put(trunk, "#234141", x, 0.27, z, 3.1, 0.06, 3.1);
    for (const side of [-1, 1]) {
      const px = x + side * 2.22;
      put(trunk, bark, px, 1, z, 0.35, 2, 0.35);
      put(trunk, gold, px, 1.88, z, 0.66, 0.29, 0.66);
      put(spike, glow, px, 2.31, z, 0.49, 0.85, 0.49);
      plant(px, z + 0.55, 1.1);
    }
  }
  for (const [, z] of stations) {
    // Landmarks stay outside the walkable corridor.
    for (const side of sides) {
      for (let j = 0; j < 3; j++) {
        const x = side * (16 + rand()),
          pz = z + 14 + 15 * j,
          h = 3 + rand() * 4;
        if (biome === 0 || biome === 3) {
          for (let k = 0; k < 4; k++)
            put(
              box,
              rock,
              x,
              (h * (k + 0.5)) / 4,
              pz,
              2.2 - k * 0.28,
              h / 4,
              2.2 - k * 0.28,
              0.2 * k,
            );
          put(spike, glow, x, h + 0.5, pz, 0.7, 1.35, 0.7);
        } else if (biome === 1 || biome === 4) {
          put(trunk, bark, x, h / 2, pz, 0.55, h, 0.55);
          put(leaf, biome === 1 ? "#fc89a2" : "#5cdadf", x, h, pz, 4, 1.2, 4);
          for (const dx of [-1, 0, 1])
            put(leaf, glow, x + dx, h - 0.32, pz + 0.85, 0.32, 0.46, 0.32);
        } else {
          for (let k = 0; k < 5; k++)
            put(
              spike,
              k % 2 ? gold : "#ed7850",
              x + rand(),
              1,
              pz + rand() * 3,
              1,
              h * rand() + 1,
              1,
              0.5,
              k * 0.18 - 0.35,
            );
        }
      }
    }
  }
  function hedge(x: number, z: number, vertical: boolean) {
    const length = vertical ? 8 : 6,
      yaw = vertical ? Math.PI / 2 : 0;
    put(box, rock, x, 0.63, z, length, 1.26, 1.05, yaw);
    put(box, moss, x, 1.29, z, length, 0.32, 1.15, yaw);
    for (let j = -length / 2; j < length / 2; j += 2) {
      const px = x + (vertical ? 0 : j),
        pz = z + (vertical ? j : 0);
      put(stone, green, px, 1.45, pz, 2.7, 0.75 + rand() * 0.55, 1.65, yaw);
      if (rand() < 0.45) plant(px + 0.68, pz + 0.72, 0.85 + rand() * 0.45);
    }
  }
  const timber = new T.CylinderGeometry(logRadius, logRadius, 4.8, 14);
  mazes.forEach((maze, i) => {
    // Mark the corners even where four open paths meet.
    for (const x of [-9, -3, 3, 9])
      for (let j = 0; j < 6; j++) {
        const z = entrance(i) - 11 - 8 * j;
        put(box, rock, x, 0.86, z, 1.45, 1.72, 1.45);
        put(box, green, x, 1.78, z, 1.65, 0.26, 1.65);
        for (let k = 0; k < 7; k++)
          put(
            leaf,
            k % 2 ? "#318550" : "#72ae37",
            x,
            2.02,
            z,
            3.6,
            0.32,
            0.88,
            k * 2.4,
            0.26,
          );
        if (rand() < 0.38) put(spike, gold, x, 2.35, z, 0.52, 0.96, 0.52);
      }
    for (const x of [-10, -6, -3, 3, 6, 10])
      plant(x, entrance(i) - 1, 1.6 + rand());
    for (const wall of maze.walls) hedge(wall.x, wall.z, wall.axis === "x");
    for (const sign of sides) {
      for (let j = 0; j < 7; j++)
        hedge(sign * 15, entrance(i) - 7 - j * 8, true);
      for (const x of [-12, -6, 6, 12])
        hedge(x, entrance(i) - 31 + sign * 28, false);
    }
    for (const { x, z, axis } of maze.logs) {
      const yaw = axis === "x" ? Math.PI / 2 : 0;
      put(timber, bark, x, logHeight - logRadius, z, 1, 1, 1, yaw, Math.PI / 2);
      for (const offset of [-1.6, 1.6])
        put(
          trunk,
          gold,
          x + (yaw ? 0 : offset),
          0.37,
          z + (yaw ? offset : 0),
          1.03,
          0.16,
          1.03,
          yaw,
          Math.PI / 2,
        );
    }
  });
  for (const [g, list] of batches)
    for (const [m, matrices] of list) {
      const mesh = new T.InstancedMesh(g, m, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.receiveShadow = true;
      mesh.castShadow = g !== spike && matrices.length < 1400;
      scene.add(mesh);
    }
  const curtains = stations.map(([, z]) => {
    const bush = new T.Group();
    for (let i = 0; i < 32; i++) {
      const side = i % 2 ? 1 : -1;
      const frond = new T.Mesh(
        leaf,
        material([green, "#319447", "#73b634"][i % 3]),
      );
      frond.position.set(
        side * (1.25 + rand() * 0.65),
        rand() * 4,
        z + 0.5 + rand() * 0.6,
      );
      frond.rotation.z = side * (rand() - 0.7);
      frond.scale.set(4.1, 1, 1.2);
      bush.add(frond);
    }
    scene.add(bush);
    return bush;
  });
  const doors = stations.map(([, z]) => {
    const door = new T.Group();
    for (let i = -4; i <= 4; i++) {
      const slat = new T.Mesh(box, i === 0 ? material(gold) : bark);
      slat.position.set(i * 0.65, 1.6, z - 1);
      slat.scale.set(0.61, 3.2, 0.35);
      door.add(slat);
    }
    for (const y of [0.4, 2.8]) {
      const bar = new T.Mesh(box, material(gold));
      bar.position.set(0, y, z - 0.8);
      bar.scale.set(6, 0.13, 0.16);
      door.add(bar);
    }
    scene.add(door);
    return door;
  });
  return { falls, curtains, doors };
}
