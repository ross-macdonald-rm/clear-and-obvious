// One player: a skeleton, a kit and a move. It can draw itself at any moment of the replay,
// and it can measure where every point of the body is, which is how the answers are worked out.

const NO_SHADOW = { eyes: 1, brow: 1 };

class Player {
  constructor(kit, number, move, seed) {
    const look = LOOKS[seed % 8];
    const body = (this.B = BODIES[look.b]);
    this.fn = move;
    this.num = number;
    this.kit = kit;
    this.root = new THREE.Group();
    const skeleton = (this.skeleton = new THREE.Skeleton(
      Array.from({ length: BONE_COUNT }, () => new THREE.Bone()),
      Array.from({ length: BONE_COUNT }, () => new THREE.Matrix4()),
    ));
    skeleton.update = function () {
      if (this.boneTexture) {
        this.boneTexture.needsUpdate = true;
      }
    };
    const materials = (this.materials = playerMaterials(kit, number, seed, look, body));
    const identity = new THREE.Matrix4();
    for (const part in materials) {
      const mesh = new THREE.SkinnedMesh(body.geo[part], materials[part]);
      mesh.bind(skeleton, identity);
      mesh.frustumCulled = false;
      mesh.castShadow = !NO_SHADOW[part];
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
    this.p = Array.from({ length: BONE_COUNT }, () => new Vector3());
    this.q = Array.from({ length: BONE_COUNT }, () => new Quaternion());
    const pointOn = (bone, point) => () =>
      point.clone().sub(body.joints[BONE[bone]]).applyQuaternion(this.q[BONE[bone]]).add(this.p[BONE[bone]]);
    const joint = bone => () => this.p[BONE[bone]].clone();
    this.leg = ['L', 'R'].map((s, i) => {
      const k = i ? -1 : 1;
      const f = body.joints[BONE['foot' + s]];
      return {
        k: joint('shin' + s),
        ankle: pointOn('foot' + s, new Vector3(f.x, f.y - 0.01, f.z + 0.03)),
        toe: pointOn('foot' + s, new Vector3(f.x + k * 0.02, 0.045, body.toe)),
        thigh: pointOn('thigh' + s, new Vector3(k * body.thigh.x, body.thigh.y, body.thigh.z)),
      };
    });
    this.arm = ['L', 'R'].map(s => {
      const a = body.joints[BONE['farm' + s]];
      const bone = body.joints[BONE['hand' + s]];
      return {
        mid: pointOn('farm' + s, a.clone().lerp(bone, 0.62)),
        hd: pointOn('hand' + s, bone.clone().add(bone.clone().sub(a).multiplyScalar(0.36))),
      };
    });
    this.elbow = ['L', 'R'].map(s => pointOn('farm' + s, body.joints[BONE['farm' + s]]));
    this.rib = pointOn('chest', body.rib);
    this.brow = pointOn('head', body.brow);
    this.cap = ['L', 'R'].map((s, i) =>
      pointOn('uarm' + s, body.cap.clone().setX((i ? -1 : 1) * body.cap.x)),
    );
  }

  pose(at) {
    const state = this.fn(at);
    const { p: positions, q: rotations, B: body } = this;
    const turn = scratchQuatB.setFromAxisAngle(new Vector3(0, 1, 0), state.yaw);
    const joints = body.joints;
    for (let bone = 0; bone < BONE_COUNT; bone++) {
      rotations[bone]
        .fromArray(state.p.q, bone * 4)
        .normalize()
        .premultiply(turn);
    }
    positions[0].set(0, 0, 0);
    for (let bone = 1; bone < BONE_COUNT; bone++) {
      positions[bone]
        .copy(joints[bone])
        .sub(joints[boneParent[bone]])
        .applyQuaternion(rotations[boneParent[bone]])
        .add(positions[boneParent[bone]]);
    }
    let lowest = 9;
    const corner = new Vector3();
    for (const foot of ['footL', 'footR']) {
      for (const z of [-0.055, 0.06, body.toe - joints[BONE[foot]].z - 0.02]) {
        corner
          .set(0, -joints[BONE[foot]].y, z)
          .applyQuaternion(rotations[BONE[foot]])
          .add(positions[BONE[foot]]);
        lowest = Math.min(lowest, corner.y);
      }
    }
    const lift = state.p.g * -lowest + (1 - state.p.g) * state.p.y;
    for (let bone = 0; bone < BONE_COUNT; bone++) {
      positions[bone].x += state.x;
      positions[bone].y += lift;
      positions[bone].z += state.z;
    }
    if (state.p.g < 1) {
      for (const side of 'LR') {
        this.plant(BONE['thigh' + side], BONE['shin' + side], BONE['foot' + side]);
      }
    }
    const matrix = new THREE.Matrix4();
    const offset = new Vector3();
    const one = new Vector3(1, 1, 1);
    for (let bone = 0; bone < BONE_COUNT; bone++) {
      offset.copy(joints[bone]).applyQuaternion(rotations[bone]).negate().add(positions[bone]);
      matrix.compose(offset, rotations[bone], one).toArray(this.skeleton.boneMatrices, bone * 16);
    }
  }

  // keep a boot out of the turf: lift the ankle and bend the leg to suit
  plant(thigh, shin, foot) {
    const { p: positions, q: rotations, B: body } = this;
    const joints = body.joints;
    const corner = new Vector3();
    let lowest = 0;
    for (const z of [-0.055, 0.06, body.toe - joints[foot].z - 0.02]) {
      for (const x of [-0.04, 0.04]) {
        corner.set(x, -joints[foot].y, z).applyQuaternion(rotations[foot]).add(positions[foot]);
        lowest = Math.min(lowest, corner.y);
      }
    }
    if (lowest > -0.002) {
      return;
    }
    const thighLength = positions[thigh].distanceTo(positions[shin]);
    const shinLength = positions[shin].distanceTo(positions[foot]);
    const target = positions[foot].clone();
    target.y -= lowest;
    const direction = target.clone().sub(positions[thigh]);
    const reach = clamp(
      direction.length(),
      Math.abs(thighLength - shinLength) + 0.02,
      thighLength + shinLength - 0.002,
    );
    direction.normalize();
    const knee = positions[shin].clone().sub(positions[thigh]);
    const pole = knee.clone().addScaledVector(direction, -knee.dot(direction));
    if (pole.length() < 0.01) {
      pole.set(0, 0, 1).applyQuaternion(rotations[thigh]).addScaledVector(direction, -direction.dot(pole));
    }
    pole.normalize();
    const along = (thighLength * thighLength + reach * reach - shinLength * shinLength) / (2 * reach);
    const newKnee = positions[thigh]
      .clone()
      .addScaledVector(direction, along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, thighLength * thighLength - along * along)));
    const newAnkle = positions[thigh].clone().addScaledVector(direction, reach);
    const turnBetween = (x, y) => new Quaternion().setFromUnitVectors(x.normalize(), y.normalize());
    rotations[thigh].premultiply(turnBetween(knee, newKnee.clone().sub(positions[thigh])));
    rotations[shin].premultiply(
      turnBetween(positions[foot].clone().sub(positions[shin]), newAnkle.clone().sub(newKnee)),
    );
    positions[shin].copy(newKnee);
    positions[foot].copy(newAnkle);
  }

  // fingers straight, for a raised arm
  open() {
    for (const o of this.root.children) {
      if (o.geometry === this.B.geo.skin && this.B.palm) {
        o.geometry = this.B.palm;
      }
    }
    return this;
  }

  at(t, read) {
    this.pose(t);
    return read();
  }

  // every skinned vertex, for measuring the truth
  each(at, visit, parts = ['shirt', 'shorts', 'socks', 'boots', 'skin']) {
    this.pose(at);
    const matrices = this.skeleton.boneMatrices;
    for (const part of parts) {
      const { f: vertices, si: skinIndex, sw: skinWeight } = this.B.raw[part];
      for (let i = 0, k = 0; i < vertices.length; i += 3, k += 4) {
        let x = 0;
        let y = 0;
        let z = 0;
        let arm = 0;
        for (let j = 0; j < 4; j++) {
          const weight = skinWeight[k + j] / 255;
          if (!weight) {
            continue;
          }
          const bone = skinIndex[k + j];
          const offset = bone * 16;
          if (armBoneIndexes.has(bone)) {
            arm += weight;
          }
          x +=
            weight *
            (matrices[offset] * vertices[i] +
              matrices[offset + 4] * vertices[i + 1] +
              matrices[offset + 8] * vertices[i + 2] +
              matrices[offset + 12]);
          y +=
            weight *
            (matrices[offset + 1] * vertices[i] +
              matrices[offset + 5] * vertices[i + 1] +
              matrices[offset + 9] * vertices[i + 2] +
              matrices[offset + 13]);
          z +=
            weight *
            (matrices[offset + 2] * vertices[i] +
              matrices[offset + 6] * vertices[i + 1] +
              matrices[offset + 10] * vertices[i + 2] +
              matrices[offset + 14]);
        }
        visit(x, y, z, arm, part, i);
      }
    }
  }

  // the point of the body nearest to a spot, and whether it counts as arm: anything below the armpit does
  near(at, spot, limit = 9) {
    let best = { d: limit };
    this.each(at, (x, y, z, armShare, part, index) => {
      const distance = Math.hypot(x - spot.x, y - spot.y, z - spot.z);
      if (distance < best.d) {
        best = { d: distance, n: part, i: index, a: armShare, p: new Vector3(x, y, z) };
      }
    });
    if (best.n) {
      const vertices = this.B.raw[best.n].f;
      const joints = this.B.joints;
      const side = vertices[best.i] > 0 ? 'L' : 'R';
      const shoulder = joints[BONE['uarm' + side]];
      const upperArm = joints[BONE['farm' + side]].clone().sub(shoulder);
      best.along =
        new Vector3(vertices[best.i], vertices[best.i + 1], vertices[best.i + 2])
          .sub(shoulder)
          .dot(upperArm) / upperArm.lengthSq();
      best.arm = best.a > 0.35 && best.along > 0.38;
    }
    return best;
  }

  // roll a ball in towards a spot and stop it where it first touches this body
  touch(at, spot, direction) {
    const nearby = [];
    this.each(at, (x, y, z) => {
      if (Math.hypot(x - spot.x, y - spot.y, z - spot.z) < 0.85) {
        nearby.push(x, y, z);
      }
    });
    const centre = new Vector3();
    for (let back = 0.6; back > -0.3; back -= 0.003) {
      centre.copy(spot).addScaledVector(direction, -back);
      for (let i = 0; i < nearby.length; i += 3) {
        if (
          (nearby[i] - centre.x) ** 2 + (nearby[i + 1] - centre.y) ** 2 + (nearby[i + 2] - centre.z) ** 2 <
          BALL_RADIUS * BALL_RADIUS
        ) {
          return centre.addScaledVector(direction, -0.003);
        }
      }
    }
    return centre;
  }

  reach(at) {
    let furthest = -1e9;
    this.each(at, (x, y, z, armShare) => {
      if (armShare < 0.35 && x > furthest) {
        furthest = x;
      }
    });
    return furthest;
  }
}

let armBoneIndexes;
