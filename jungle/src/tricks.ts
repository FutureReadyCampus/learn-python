import * as T from "three";

// Spin the model around its waist. Physics, steering and the camera follow the feet.
export function tricks(scene: T.Scene, body: T.Group, reduced: boolean) {
  const pivot = new T.Group();
  pivot.position.y = 1.1;
  for (const mesh of [...body.children]) {
    mesh.position.y -= 1.1;
    pivot.add(mesh);
  }
  body.add(pivot);
  const arc = new T.TorusGeometry(1.29, 0.036, 6, 32, Math.PI * 1.4);
  const ribbons = [0xffe273, 0x70fff0].map((color, i) => {
    const ribbon = new T.Mesh(
      arc,
      new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
    );
    ribbon.rotation.z = i * Math.PI;
    ribbon.visible = false;
    pivot.add(ribbon);
    return ribbon;
  });
  const ripple = new T.Mesh(
    new T.RingGeometry(0.93, 1, 40),
    new T.MeshBasicMaterial({
      color: 0xffec96,
      transparent: true,
      depthWrite: false,
    }),
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.visible = false;
  scene.add(ripple);
  let air = 0,
    duration = 0,
    slow = 0,
    landing = 1;
  function reset() {
    air = duration = slow = 0;
    landing = 1;
    pivot.rotation.set(0, 0, 0);
    ripple.visible = false;
    for (const ribbon of ribbons) ribbon.visible = false;
  }
  return {
    reset,
    motion(value: boolean) {
      reduced = value;
      if (reduced) reset();
    },
    launch(speed: number) {
      if (!reduced) {
        air = 0;
        duration = (2 * speed) / 18;
      }
    },
    collect() {
      if (!reduced) slow = duration > 1 ? 0.52 : 0.26;
    },
    // Use real time for recovery, including at low frame rates.
    step(seconds: number) {
      slow = Math.max(0, slow - seconds);
      return seconds * (1 - 0.69 * T.MathUtils.smoothstep(slow, 0, 0.18));
    },
    animate(dt: number, grounded: boolean) {
      if (reduced) return;
      if (grounded && duration) {
        ripple.position.copy(body.position);
        ripple.position.y += 0.04;
        landing = 0;
        duration = 0;
      }
      landing += dt / 0.36;
      ripple.visible = landing < 1;
      if (ripple.visible) {
        ripple.scale.setScalar(0.45 + 1.6 * landing);
        ripple.material.opacity = 0.9 * (1 - landing);
      }
      air += dt;
      const phase = duration
        ? T.MathUtils.smoothstep(air / duration, 0.1, 0.88)
        : 0;
      const angle = -2 * Math.PI * phase;
      const spring = duration > 1;
      pivot.rotation.set(spring ? angle : 0, spring ? 0 : angle, 0);
      for (const ribbon of ribbons) {
        ribbon.visible = phase > 0 && phase < 1;
        ribbon.rotation.y = spring
          ? ribbon === ribbons[0]
            ? 0.65
            : -0.65
          : 0.15;
        ribbon.rotation.x = spring ? 0.25 : 1.3;
        ribbon.material.opacity = 0.88 * Math.sin(phase * Math.PI);
      }
    },
  };
}
