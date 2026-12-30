// The ball, the beach ball, the offside line and the ring that marks the contact.

const bounceHeight = (height, speed, elapsed) => {
  let left = elapsed;
  let from = height;
  let up = speed;
  for (let i = 0; i < 6; i++) {
    const untilBounce = (up + Math.sqrt(Math.max(0, up * up + 19.6 * (from - BALL_RADIUS)))) / 9.8;
    if (left < untilBounce) {
      return from + up * left - 4.9 * left * left;
    }
    left -= untilBounce;
    up = Math.abs(up - 9.8 * untilBounce) * 0.55;
    from = BALL_RADIUS;
    if (up < 0.4) {
      return BALL_RADIUS;
    }
  }
  return BALL_RADIUS;
};

let ballMesh, beachBallMesh, offsideLine, contactRing;

function buildProps() {
  // a proper panelled ball
  const panelCentres = [];
  const golden = (1 + Math.sqrt(5)) / 2;
  for (const a of [-1, 1]) {
    for (const b of [-golden, golden]) {
      panelCentres.push(new Vector3(0, a, b), new Vector3(a, b, 0), new Vector3(b, 0, a));
    }
  }
  panelCentres.forEach(p => p.normalize());
  const g = new THREE.SphereGeometry(BALL_RADIUS, 48, 32);
  const v = new Vector3();
  const ballTexture = canvasTexture(
    canvas(1024, 512, (c, w, h) => {
      const im = c.createImageData(w, h);
      for (let y = 0, i = 0; y < h; y++) {
        const th = ((y + 0.5) / h) * Math.PI;
        const st = Math.sin(th);
        const ct = Math.cos(th);
        for (let x = 0; x < w; x++, i += 4) {
          const f = ((x + 0.5) / w) * 2 * Math.PI;
          v.set(-Math.cos(f) * st, ct, Math.sin(f) * st);
          let a = -1;
          let b = -1;
          for (const q of panelCentres) {
            const d = q.dot(v);
            if (d > a) {
              b = a;
              a = d;
            } else if (d > b) {
              b = d;
            }
          }
          const k = clamp((a - 0.938) / 0.004, 0, 1);
          const e = 1 - 0.42 * clamp((0.013 - (a - b)) / 0.005, 0, 1);
          const n = 1 - 0.05 * Math.random();
          im.data[i] = lerp(216 * e, 24, k) * n;
          im.data[i + 1] = lerp(218 * e, 26, k) * n;
          im.data[i + 2] = lerp(220 * e, 34, k) * n;
          im.data[i + 3] = 255;
        }
      }
      c.putImageData(im, 0, 0);
    }),
  );
  ballMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: ballTexture, roughness: 0.4 }));
  ballMesh.castShadow = ballMesh.receiveShadow = true;
  scene.add(ballMesh);

  // the other ball: red and inflatable
  beachBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 36, 24),
    new THREE.MeshStandardMaterial({
      map: canvasTexture(
        canvas(512, 256, (ctx, w, h) => {
          ctx.fillStyle = '#d3161f';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#f4f1ea';
          for (const x of [0, 256]) {
            ctx.fillRect(x, 0, 64, h);
          }
          ctx.fillRect(0, 0, w, 14);
          ctx.fillRect(0, h - 14, w, 14);
          ctx.strokeStyle = '#0003';
          ctx.lineWidth = 2;
          for (let x = 0; x <= 512; x += 64) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }
        }),
      ),
      roughness: 0.24,
    }),
  );
  beachBallMesh.castShadow = true;
  beachBallMesh.visible = false;
  scene.add(beachBallMesh);
  offsideLine = new THREE.Group();
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 2.1),
    new THREE.MeshBasicMaterial({
      color: 0x35c8ff,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  plane.rotation.y = Math.PI / 2;
  plane.position.y = 1.15;
  plane.renderOrder = 4;
  const l = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.012, 1),
    new THREE.MeshBasicMaterial({ color: 0x35c8ff, toneMapped: false }),
  );
  l.position.y = 0.02;
  offsideLine.add(plane, l);
  scene.add(offsideLine);
  contactRing = new THREE.Mesh(
    new THREE.RingGeometry(0.21, 0.235, 48),
    new THREE.MeshBasicMaterial({ color: 0x35c8ff, depthTest: false, transparent: true, toneMapped: false }),
  );
  contactRing.renderOrder = 9;
  scene.add(contactRing);
}
