// Three kinds of evening: night, dusk and day.

const LIGHT = {
  night: {
    hemi: ['#b9cbe6', '#33502a', 0.3],
    suns: [
      [34, 30, 30, '#f3f6ff', 1.75],
      [-30, 28, -34, '#f3f6ff', 1.2],
      [30, 28, -36, '#f3f6ff', 0.62],
      [-34, 28, 34, '#f3f6ff', 0.55],
    ],
    sky: ['#04070d', '#0a111c', '#182232'],
    fog: '#111925',
    env: ['#0d141f', 1.6, 34],
    exp: 0.8,
    crowd: 0.3,
    lamp: 1,
  },
  dusk: {
    hemi: ['#8fa9d6', '#3a4a2c', 0.5],
    suns: [
      [34, 30, 30, '#fff3e2', 1.35],
      [-60, 17, -22, '#ffb27a', 1.25],
      [30, 28, -36, '#f3f6ff', 0.45],
      [-34, 28, 34, '#f3f6ff', 0.4],
    ],
    sky: ['#22355e', '#6f7fa6', '#e8a27a'],
    fog: '#77809a',
    env: ['#4a5c84', 1.5, 20],
    exp: 0.82,
    crowd: 0.42,
    lamp: 1,
  },
  day: {
    hemi: ['#dbe6f2', '#4c6038', 0.95],
    suns: [
      [-26, 40, 24, '#fff6e8', 2.1],
      [30, 34, -30, '#dfe9f5', 0.35],
      [30, 28, -36, '#dfe9f5', 0.25],
      [-34, 28, 34, '#dfe9f5', 0.25],
    ],
    sky: ['#7fa3c4', '#b9cbd9', '#dfe5e8'],
    fog: '#c3cdd4',
    env: ['#a9bccd', 1.7, 2],
    exp: 0.72,
    crowd: 0.6,
    lamp: 0.6,
  },
};

const environments = {};

function setLight(name, bare) {
  const light = LIGHT[name];
  hemi.color.copy(linearColor(light.hemi[0]));
  hemi.groundColor.copy(linearColor(light.hemi[1]));
  hemi.intensity = light.hemi[2];
  suns.forEach((sun, i) => {
    const s = light.suns[i];
    sun.userData.o = new Vector3(s[0], s[1], s[2]);
    sun.color.copy(linearColor(s[3]));
    sun.intensity = s[4];
  });
  aimSuns();
  if (!environments[name]) {
    const e = new THREE.Scene();
    const b = (col, n, x, y, z, s, t) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(s, t || s * 0.5, s),
        new THREE.MeshBasicMaterial({ color: linearColor(col).multiplyScalar(n) }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
    e.background = linearColor(light.env[0]).multiplyScalar(light.env[1]);
    b('#4f7a35', 0.5, 0, -6, 0, 60, 0.5);
    for (const [x, z] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      b('#f4f7ff', light.env[2], x * 22, 17, z * 22, 7, 4);
    }
    b('#5a6675', 0.6, 0, 3, -30, 50, 6);
    b('#5a6675', 0.6, 0, 3, 30, 50, 6);
    const p = new THREE.PMREMGenerator(renderer);
    environments[name] = {
      env: p.fromScene(e, 0.03).texture,
      sky: canvasTexture(
        canvas(4, 256, ctx => {
          const q = ctx.createLinearGradient(0, 0, 0, 256);
          q.addColorStop(0, light.sky[0]);
          q.addColorStop(0.36, light.sky[1]);
          q.addColorStop(0.5, light.sky[2]);
          q.addColorStop(1, light.sky[2]);
          ctx.fillStyle = q;
          ctx.fillRect(0, 0, 4, 256);
        }),
      ),
    };
    p.dispose();
  }
  scene.environment = environments[name].env;
  dome.material.map = environments[name].sky;
  dome.material.needsUpdate = true;
  if (scene.fog) {
    scene.fog.color.copy(linearColor(light.fog));
  }
  renderer.toneMappingExposure = light.exp;
  crowdLight.v = light.crowd;
  lamps.forEach(m => m.color.setScalar(light.lamp));
}

const aimSuns = () =>
  suns.forEach(l => {
    l.target.position.copy(focus);
    l.position.copy(focus).add(l.userData.o);
  });
