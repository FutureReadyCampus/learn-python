import * as T from "three";
import { stations } from "./trail";

export function wildlife(scene: T.Scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, "rgba(255,254,211,1)");
  glow.addColorStop(0.23, "rgba(255,191,49,.62)");
  glow.addColorStop(1, "rgba(255,104,9,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(canvas);
  const fire = new T.SpriteMaterial({
    map,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const flames = stations.flatMap(([x, z]) =>
    [-1, 1].map((side) => {
      const sprite = new T.Sprite(fire);
      sprite.position.set(x + side * 2.22, 2.3, z);
      sprite.scale.setScalar(2);
      scene.add(sprite);
      return sprite;
    }),
  );
  const ray = new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.105,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const plane = new T.PlaneGeometry(1, 1);
  for (let i = 0; i < 18; i++) {
    const light = new T.Mesh(plane, ray);
    light.position.set(10 * Math.sin(i * 1.7), 4, 10 * Math.cos(i * 1.2));
    light.rotation.z = -0.54;
    light.scale.set(i % 3 === 0 ? 3 : 1, 19, 1);
    scene.add(light);
  }
  const wings = new T.SphereGeometry(0.5, 6, 4);
  const colors = [0xff7300, 0x00fff0, 0xff3687].map(
    (color) => new T.MeshBasicMaterial({ color }),
  );
  const swarm = Array.from({ length: 24 }, (_, i) => {
    const pair = new T.Group();
    for (const sign of [-1, 1]) {
      const wing = new T.Mesh(wings, colors[i % 3]);
      wing.scale.set(0.24, 0.035, 0.19);
      wing.position.x = sign * 0.115;
      pair.add(wing);
    }
    scene.add(pair);
    return {
      pair,
      x: Math.sin(i * 3.74) * 10,
      z: Math.cos(i * 1.44) * 11,
      lift: 0,
    };
  });
  return (t: number, pos: T.Vector3, dt: number) => {
    flames.forEach((f, i) =>
      f.scale.setScalar(2 + 0.35 * Math.sin(11 * t + i)),
    );
    swarm.forEach((b, i) => {
      const { pair, x, z } = b;
      const localZ = z + Math.round((pos.z - z) / 24) * 24;
      const close = Math.hypot(x - pos.x, localZ - pos.z) < 3;
      b.lift = T.MathUtils.damp(b.lift, close ? 2.2 : 0, 3, dt);
      pair.position.set(
        x + Math.cos(t + i),
        0.9 + b.lift + 0.36 * Math.sin(t * 2 + i),
        localZ + Math.sin(t + i),
      );
      pair.rotation.y = t + i;
      pair.children.forEach(
        (wing, k) => (wing.rotation.z = (k ? 1 : -1) * Math.sin(t * 16 + i)),
      );
    });
  };
}
