// Drawing the big picture and the camera thumbnails, and the main loop.

const viewCamera = new THREE.PerspectiveCamera(20, 1, 0.1, 500);
let screenWidth = 0;
let screenHeight = 0;
let staleThumbs = 7;
let renderTargets = [];
let canSmear = 0;
let quality = 0;
let averageFrameMs = 16;
let slowFrames = 0;
let frameNumber = 0;
const fullScreen = { scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };

const postMaterial = new THREE.ShaderMaterial({
  uniforms: {
    a: { value: null },
    p: { value: null },
    mixp: { value: 0 },
    px: { value: new THREE.Vector2() },
    n: { value: 0 },
    k: { value: 1 },
  },
  depthTest: false,
  depthWrite: false,
  vertexShader: `
varying vec2 u;
void main() {
  u = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}
`,
  fragmentShader: `
varying vec2 u;
uniform sampler2D a, p;
uniform float mixp, n, k;
uniform vec2 px;
// soften stair-steps: where brightness jumps, look a little way across the edge
float lu(vec2 q) {
  return dot(texture2D(a, q).rgb, vec3(.3, .59, .11));
}
vec2 edge(vec2 q) {
  float n0 = lu(q+vec2(0., px.y)), s0 = lu(q-vec2(0., px.y)), e0 = lu(q+vec2(px.x, 0.)), w0 = lu(q-vec2(px.x, 0.)), m = lu(q), hi = max(m, max(max(n0, s0), max(e0, w0))), lo = min(m, min(min(n0, s0), min(e0, w0)));
  if(hi-lo<.2)return vec2(0.);
  float gx = abs(e0-w0), gy = abs(n0-s0), av = (n0+s0+e0+w0)*.25, b = clamp(abs(av-m)/(hi-lo)*1.2, 0., .36)*smoothstep(.2, .4, hi-lo);
  return gx>gy?vec2(abs(e0-m)>abs(w0-m)?px.x:-px.x, 0.)*b:vec2(0., abs(n0-m)>abs(s0-m)?px.y:-px.y)*b;
}
float h(vec2 q) {
  return fract(sin(dot(q, vec2(12.9898, 78.233))+n)*43758.5453);
}
void main() {
  vec2 c = u-.5;
  vec2 ca = c*dot(c, c)*.0035*k;
  vec2 e = edge(u);
  vec3 s = vec3(texture2D(a, u+ca+e).r, texture2D(a, u+e).g, texture2D(a, u-ca+e).b);
  vec3 b = (texture2D(a, u+vec2(px.x, 0.)).rgb+texture2D(a, u-vec2(px.x, 0.)).rgb+texture2D(a, u+vec2(0., px.y)).rgb+texture2D(a, u-vec2(0., px.y)).rgb)*.25;
  s += (s-b)*.38*k*(1.-min(1., length(e/px)*2.));
  if(mixp>0.)s = mix(s, texture2D(p, u).rgb, mixp);
  vec3 g = texture2D(a, u, 4.5).rgb*.6+texture2D(a, u, 6.).rgb*.4;
  s += max(g-.42, 0.)*.42;
  s = mix(vec3(dot(s, vec3(.3, .59, .11))), s, 1.06);
  s = s*s*(3.-2.*s)*.22+s*.78;
  s *= 1.-dot(c, c)*.42*k;
  s += (h(floor(gl_FragCoord.xy*.75))-.5)*.02*k;
  gl_FragColor = vec4(s, 1.);
}
`,
});

fullScreen.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial));
fullScreen.scene.children[0].frustumCulled = false;

function renderTarget(slot, width, height) {
  width = Math.max(2, Math.round(width));
  height = Math.max(2, Math.round(height));
  let existing = renderTargets[slot];
  if (existing && existing.width === width && existing.height === height) {
    return existing;
  }
  if (existing) {
    existing.dispose();
  }
  const options = {
    stencilBuffer: true,
    format: THREE.RGBAFormat,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  };
  existing = renderer.capabilities.isWebGL2
    ? new THREE.WebGLMultisampleRenderTarget(width, height, options)
    : new THREE.WebGLRenderTarget(width, height, options);
  existing.samples = 4;
  existing.texture.encoding = THREE.sRGBEncoding;
  return (renderTargets[slot] = existing);
}

const makeMipmaps = target => {
  const gl = renderer.getContext();
  const texture = renderer.properties.get(target.texture).__webglTexture;
  if (texture) {
    renderer.state.bindTexture(gl.TEXTURE_2D, texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    renderer.state.unbindTexture();
  }
};

// a slow phone gets a softer picture only while things move: stills are always drawn sharp
let drawnQuality = 0;
let skipFrame = 0;
const targetQuality = () => (drawnQuality = playing || reveal ? quality : Math.min(quality, 1));

function resize() {
  screenWidth = innerWidth;
  screenHeight = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [2.6, 2, 1.4, 0.9][targetQuality()]));
  renderer.setSize(screenWidth, screenHeight, false);
  dirty = 1;
  staleThumbs = 7;
}

const scratchVector = new Vector3();

function aimCamera(view, width, height, zoom) {
  viewCamera.position.copy(view.p);
  viewCamera.up.set(0, 1, 0);
  scratchVector.copy(view.l);
  if (view.track) {
    const ball = incident.ball(Math.max(0, time - 0.09));
    scratchVector.lerp(ball, view.track);
    if (phase !== 'cover') {
      scratchVector.y += 0.02 * Math.sin(time * 2.3 + 1);
      scratchVector.z += 0.03 * Math.sin(time * 1.7);
    }
  }
  viewCamera.near = clamp(viewCamera.position.distanceTo(scratchVector) * 0.22, 0.08, 9);
  viewCamera.lookAt(scratchVector);
  const aspect = width / height;
  viewCamera.aspect = aspect;
  const widest = view === incident.reviewCamera && /tackle|dive/.test(incident.type) ? 1.5 : 1.2;
  const tangent = Math.tan((view.fov * DEGREES) / 2) * (aspect < widest && !view.raw ? widest / aspect : 1);
  viewCamera.fov = (2 * Math.atan(tangent)) / DEGREES;
  if (zoom && zoom.z > 1) {
    const fullWidth = width * zoom.z;
    const fullHeight = height * zoom.z;
    viewCamera.setViewOffset(
      fullWidth,
      fullHeight,
      zoom.x * fullWidth - width / 2,
      zoom.y * fullHeight - height / 2,
      width,
      height,
    );
  } else if (view.shift) {
    viewCamera.setViewOffset(width, height, ...view.shift, width, height);
  } else {
    viewCamera.clearViewOffset();
  }
  viewCamera.updateProjectionMatrix();
  viewCamera.updateMatrixWorld();
}

function renderView(slot, width, height, view, zoom) {
  const scale = renderer.getPixelRatio() * (slot === 0 ? 1 : 0.8);
  const target = renderTarget(slot, width * scale, height * scale);
  aimCamera(view, width, height, zoom);
  blades.visible =
    quality < 2 &&
    slot === 0 &&
    viewCamera.position.distanceTo(incident.ballKey || (incident.ballKey = incident.ball(incident.key))) < 16;
  if (contactRing.visible) {
    contactRing.quaternion.copy(viewCamera.quaternion);
  }
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 1);
  renderer.clear();
  renderer.render(scene, viewCamera);
  makeMipmaps(target);
  renderer.setRenderTarget(null);
  return target;
}

function copyToScreen(picture, bounds, strength, previous, mix) {
  postMaterial.uniforms.a.value = picture.texture;
  postMaterial.uniforms.p.value = previous ? previous.texture : null;
  postMaterial.uniforms.mixp.value = mix || 0;
  postMaterial.uniforms.px.value.set(1 / picture.width, 1 / picture.height);
  postMaterial.uniforms.n.value = (frameNumber % 97) * 0.37;
  postMaterial.uniforms.k.value = strength;
  renderer.setViewport(bounds.left, screenHeight - bounds.bottom, bounds.width, bounds.height);
  renderer.setScissor(bounds.left, screenHeight - bounds.bottom, bounds.width, bounds.height);
  renderer.setScissorTest(true);
  renderer.render(fullScreen.scene, fullScreen.cam);
}

const ballGhosts = [];

function draw() {
  frameNumber++;
  const reviewing = phase === 'verdict' && cameraIndex === 3 && !incident.cover;
  contactRing.visible = !!(reviewing && !reveal && truth.spot);
  if (contactRing.visible) {
    contactRing.position.copy(truth.spot);
  }
  offsideLine.visible = !!incident.tool && phase !== 'cover' && phase !== 'end';
  if (offsideLine.visible) {
    offsideLine.position.set(offsideLineX, 0, 0);
    offsideLine.scale.z = 68;
  }
  renderer.setRenderTarget(null);
  renderer.setScissorTest(false);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.shadowMap.needsUpdate = true;
  if (phase === 'cover') {
    followCover();
    const bounds = {
      left: 0,
      right: screenWidth,
      top: 0,
      bottom: screenHeight,
      width: screenWidth,
      height: screenHeight,
    };
    const exposure = renderer.toneMappingExposure;
    renderer.toneMappingExposure = exposure * 0.8;
    const picture = renderView(0, screenWidth, screenHeight, coverCamera);
    renderer.toneMappingExposure = exposure;
    copyToScreen(picture, bounds, 1);
    return;
  }

  // two alternating targets for the big picture, so a playing replay smears like a camera would
  const mainBounds = $('main').getBoundingClientRect();
  const moving = playing || reveal;
  [renderTargets[0], renderTargets[4]] = [renderTargets[4], renderTargets[0]];
  smearBall(moving);
  const mainPicture = renderView(0, mainBounds.width, mainBounds.height, currentCamera(), views[cameraIndex]);
  smearBall(0);
  const lineShown = offsideLine.visible;
  offsideLine.visible = false;
  const buttons = [...document.querySelectorAll('#cams button')];
  const budget = !moving ? 3 : frameNumber % (quality + 1) ? 0 : 1;
  let drawn = 0;
  for (let i = 0; i < 3; i++) {
    const which = (i + frameNumber) % 3;
    if ((staleThumbs >> which) & 1 && drawn < budget && buttons[which]) {
      const bounds = buttons[which].getBoundingClientRect();
      if (!bounds.width) {
        staleThumbs &= ~(1 << which);
        continue;
      }
      renderView(1 + which, bounds.width, bounds.height, incident.cameras[which]);
      staleThumbs &= ~(1 << which);
      drawn++;
    }
  }
  offsideLine.visible = lineShown;
  copyToScreen(
    mainPicture,
    mainBounds,
    1,
    renderTargets[4],
    moving && canSmear && renderTargets[4] ? 0.34 : 0,
  );
  canSmear = 1;
  buttons.forEach(
    (button, i) =>
      renderTargets[1 + i] &&
      button.offsetWidth &&
      copyToScreen(renderTargets[1 + i], button.getBoundingClientRect(), 0.5),
  );
  renderer.setScissorTest(false);
}

function smearBall(on) {
  if (!ballGhosts.length) {
    for (let i = 0; i < 5; i++) {
      const ghost = new THREE.Mesh(
        ballMesh.geometry,
        new THREE.MeshStandardMaterial({
          map: ballMesh.material.map,
          roughness: 0.4,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        }),
      );
      ghost.visible = false;
      scene.add(ghost);
      ballGhosts.push(ghost);
    }
  }
  ballGhosts.forEach((ghost, i) => {
    ghost.visible = !!on;
    if (on) {
      ghost.position.copy(incident.ball(Math.max(0, time - (i + 1) * 0.0035)));
      ghost.rotation.copy(ballMesh.rotation);
    }
  });
}

let coverCamera;
let drift = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const elapsed = now - lastTick;
  const seconds = Math.min(0.05, elapsed / 1000);
  lastTick = now;
  if (document.hidden) {
    return;
  }
  if (phase === 'cover' && !reducedMotion) {
    drift += seconds;
    if (time < incident.T) {
      setTime(Math.min(time + seconds * COVER_TIMING.v, incident.T));
    }
    dirty = 1;
    followCover();
  }
  if (phase === 'check') {
    // the longer it takes, the louder the ground gets
    thinkingTime += seconds;
    const patience = clamp(1 - (thinkingTime - 6) / 54, 0, 1);
    const mood = patience > 0.72 ? 0 : patience > 0.42 ? 1 : patience > 0.05 ? 2 : 3;
    if (mood !== crowdMood) {
      setCrowdMood((crowdMood = mood));
    }
    if (playing) {
      setTime(time + seconds * (thinkingTime < incident.T + 1 ? 1 : 0.5));
      if (time >= incident.T) {
        playing = 0;
        setTime(incident.T);
      }
      updateControls();
    }
  }
  if (reveal) {
    const nextTime = time + seconds * 0.2;
    if (nextTime >= reveal.b || reducedMotion) {
      reveal = null;
      setTime(incident.key);
      lookCloser();
    } else {
      setTime(nextTime);
    }
    updateControls();
  }
  if ((playing || reveal || phase === 'cover') && elapsed < 400) {
    averageFrameMs = averageFrameMs * 0.93 + elapsed * 0.07;
    if (averageFrameMs > 30 && ++slowFrames > 25 && quality < 3) {
      quality++;
      slowFrames = 0;
      averageFrameMs = 16;
      if (quality === 2) {
        suns[1].castShadow = false;
      }
      resize();
    }
  } else {
    slowFrames = 0;
  }
  if (phase === 'cover' && quality > 1 && (skipFrame ^= 1)) {
    return;
  }
  if (drawnQuality !== (playing || reveal ? quality : Math.min(quality, 1))) {
    resize();
  }
  if (dirty || staleThumbs) {
    dirty = 0;
    draw();
  }
}
