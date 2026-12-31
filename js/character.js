import * as THREE from "three";

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

function createShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, "rgba(25, 14, 40, 0.52)");
  g.addColorStop(0.55, "rgba(25, 14, 40, 0.22)");
  g.addColorStop(1, "rgba(25, 14, 40, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/**
 * Articulated Chibi-Proportioned Fair-Skinned Female Character ("Pustika")
 * Separate pivoted parts: hips, torso, neck/head, hairBun, upperArms, forearms, hands, thighs, shins, feet.
 * Exact standing height ~1.52 units (nicely proportioned to 4.5-unit stone arches) with soles flush at y = 0.
 */
export class PustikaCharacter {
  constructor() {
    this.root = new THREE.Group();

    this.walkBlend = 0; // Smooth 0..1 transition between Idle and Walk
    this.stepPhase = 0; // 1.6 steps/sec -> advances by 1.6 * PI per second
    this.idleTime = 0;
    this.turnAngle = 0;

    // Materials (fair warm porcelain-peach skin, chestnut-dark hair, pastel lavender-rose outfit)
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf9d8c7, roughness: 0.62, metalness: 0.0 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xf69ca8, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b241d, roughness: 0.68 });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.5 });
    const sweaterMat = new THREE.MeshStandardMaterial({ color: 0xb79ced, roughness: 0.72 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xfff3f0, roughness: 0.75 });
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0x4b3b6b, roughness: 0.74 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xfff4f6, roughness: 0.55 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xffa6c1, roughness: 0.65 });
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const irisMat = new THREE.MeshBasicMaterial({ color: 0x3d241b });

    // 1. Soft ground shadow directly under feet (scales with bounce)
    this.shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({
        map: createShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.y = 0.015;
    this.root.add(this.shadowDisc);

    // 2. Hips / Pelvis Pivot (y = 0.78 when standing cleanly on y = 0)
    this.baseHipY = 0.78;
    this.hips = new THREE.Group();
    this.hips.position.set(0, this.baseHipY, 0);
    this.root.add(this.hips);

    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), skirtMat);
    pelvis.scale.set(1.12, 0.72, 0.92);
    pelvis.castShadow = true;
    this.hips.add(pelvis);

    // Cute flared pleated skirt sitting on hips
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.28, 0.24, 20), skirtMat);
    skirt.position.y = -0.03;
    skirt.castShadow = true;
    this.hips.add(skirt);

    // 3. Torso Pivot (waist)
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.06, 0);
    this.hips.add(this.torso);

    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.19, 8, 16), sweaterMat);
    chest.position.y = 0.18;
    chest.scale.set(1.08, 1.0, 0.84);
    chest.castShadow = true;
    this.torso.add(chest);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.032, 8, 18), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.36;
    this.torso.add(collar);

    // 4. Neck & Head Pivot
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.4, 0);
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.1, 12), skinMat);
    neck.position.y = 0.04;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 24, 22), skinMat);
    head.position.y = 0.24;
    head.scale.set(1.0, 1.03, 0.96);
    head.castShadow = true;
    this.headGroup.add(head);

    // Cute nose & gentle smile
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), skinMat);
    nose.position.set(0, 0.215, 0.218);
    this.headGroup.add(nose);

    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.034, 0.008, 6, 12, Math.PI * 0.75),
      new THREE.MeshBasicMaterial({ color: 0xd96b78 })
    );
    smile.position.set(0, 0.175, 0.205);
    smile.rotation.z = -Math.PI * 0.875;
    smile.rotation.x = 0.25;
    this.headGroup.add(smile);

    // Expressive eyes + catchlights + rosy cheeks
    [-1, 1].forEach((side) => {
      const eyeBg = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), eyeWhiteMat);
      eyeBg.scale.set(1.0, 1.15, 0.55);
      eyeBg.position.set(side * 0.08, 0.25, 0.192);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), irisMat);
      iris.scale.set(1.0, 1.1, 0.55);
      iris.position.set(side * 0.078, 0.25, 0.205);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), eyeWhiteMat);
      glint.position.set(side * 0.086, 0.264, 0.218);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), blushMat);
      blush.scale.set(1.2, 0.65, 0.35);
      blush.position.set(side * 0.125, 0.195, 0.175);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), skinMat);
      ear.position.set(side * 0.215, 0.22, 0);

      // Side hair framing face
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 10), hairMat);
      sideLock.position.set(side * 0.185, 0.2, 0.08);
      sideLock.rotation.z = side * 0.14;

      this.headGroup.add(eyeBg, iris, glint, blush, ear, sideLock);
    });

    // Hair crown + bangs
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.242, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCrown.position.y = 0.255;
    hairCrown.rotation.x = -0.28;
    hairCrown.castShadow = true;
    this.headGroup.add(hairCrown);

    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.232, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.34), hairMat);
    bangs.position.set(0, 0.27, 0.02);
    bangs.rotation.x = 0.42;
    this.headGroup.add(bangs);

    // Pivoted Hair Bun + Ponytail Ribbon (bounces with delay!)
    this.hairBun = new THREE.Group();
    this.hairBun.position.set(0, 0.41, -0.17);
    this.headGroup.add(this.hairBun);

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), hairMat);
    bun.position.set(0, 0.03, -0.04);
    bun.castShadow = true;
    const scrunchy = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.024, 8, 16), ribbonMat);
    scrunchy.rotation.x = Math.PI * 0.35;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 10), hairMat);
    tail.position.set(0, -0.12, -0.08);
    tail.rotation.x = 0.35;
    this.hairBun.add(bun, scrunchy, tail);

    // 5. Left & Right Arms (Upper Arm -> Forearm -> Relaxed Hand)
    const buildArm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.19, 0.33, 0);
      this.torso.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 6, 12), sweaterMat);
      upperArm.position.y = -0.11;
      upperArm.castShadow = true;
      shoulder.add(upperArm);

      const forearmPivot = new THREE.Group();
      forearmPivot.position.set(0, -0.22, 0);
      shoulder.add(forearmPivot);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.15, 6, 12), skinMat);
      forearm.position.y = -0.1;
      forearm.castShadow = true;
      forearmPivot.add(forearm);

      const handPivot = new THREE.Group();
      handPivot.position.set(0, -0.2, 0);
      forearmPivot.add(handPivot);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), skinMat);
      hand.scale.set(0.85, 1.18, 0.72);
      hand.position.y = -0.03;
      handPivot.add(hand);

      return { shoulder, forearm: forearmPivot, hand: handPivot };
    };

    this.leftArm = buildArm(1);
    this.rightArm = buildArm(-1);

    // 6. Left & Right Legs (Thigh -> Shin -> Foot + Sole Ground Markers)
    const buildLeg = (side) => {
      const thighPivot = new THREE.Group();
      thighPivot.position.set(side * 0.095, -0.03, 0);
      this.hips.add(thighPivot);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 8, 12), skinMat);
      thigh.position.y = -0.17;
      thigh.castShadow = true;
      thighPivot.add(thigh);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.34, 0);
      thighPivot.add(shinPivot);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.24, 8, 12), skinMat);
      shin.position.y = -0.17;
      shin.castShadow = true;
      shinPivot.add(shin);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.34, 0);
      shinPivot.add(footPivot);

      // Cute sneaker upper + sole touching exact y = -0.07 relative to ankle
      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.1, 8, 12), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.025, 0.045);
      shoe.castShadow = true;

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.024, 0.205), soleMat);
      sole.position.set(0, -0.058, 0.045);

      const heelMarker = new THREE.Object3D();
      heelMarker.position.set(0, -0.07, -0.045);
      const toeMarker = new THREE.Object3D();
      toeMarker.position.set(0, -0.07, 0.145);

      footPivot.add(shoe, sole, heelMarker, toeMarker);

      return { thigh: thighPivot, shin: shinPivot, foot: footPivot, heelMarker, toeMarker };
    };

    this.leftLeg = buildLeg(1);
    this.rightLeg = buildLeg(-1);

    // Initialize clean natural Idle posture right away (ZERO T-pose!)
    this.update({ isMoving: false, mode: "explore", dt: 0.016, elapsed: 0 });
  }

  update({ isMoving = false, mode = "explore", dt = 0.016, elapsed = 0, targetHeading = null } = {}) {
    const smooth = 1 - Math.exp(-10 * dt);
    this.idleTime += dt;

    // Smooth character facing rotation
    if (targetHeading !== null) {
      this.turnAngle = lerpAngle(this.turnAngle, targetHeading, Math.min(1, dt * 10));
      this.root.rotation.y = this.turnAngle;
    }

    // Special modes: Sit by fire / Dance / Hug
    if (mode === "fire") {
      this.walkBlend = lerp(this.walkBlend, 0, smooth);
      this.hips.position.y = lerp(this.hips.position.y, 0.42, smooth);
      this.hips.position.x = lerp(this.hips.position.x, 0, smooth);
      this.hips.rotation.y = lerp(this.hips.rotation.y, 0, smooth);

      this.torso.rotation.x = lerp(this.torso.rotation.x, 0.08, smooth);
      this.torso.rotation.y = lerp(this.torso.rotation.y, 0, smooth);

      this.leftLeg.thigh.rotation.x = lerp(this.leftLeg.thigh.rotation.x, -1.48, smooth);
      this.rightLeg.thigh.rotation.x = lerp(this.rightLeg.thigh.rotation.x, -1.48, smooth);
      this.leftLeg.shin.rotation.x = lerp(this.leftLeg.shin.rotation.x, 1.48, smooth);
      this.rightLeg.shin.rotation.x = lerp(this.rightLeg.shin.rotation.x, 1.48, smooth);
      this.leftLeg.foot.rotation.x = lerp(this.leftLeg.foot.rotation.x, 0, smooth);
      this.rightLeg.foot.rotation.x = lerp(this.rightLeg.foot.rotation.x, 0, smooth);

      this.leftArm.shoulder.rotation.set(
        lerp(this.leftArm.shoulder.rotation.x, -0.45, smooth),
        0,
        lerp(this.leftArm.shoulder.rotation.z, 0.14, smooth)
      );
      this.rightArm.shoulder.rotation.set(
        lerp(this.rightArm.shoulder.rotation.x, -0.45, smooth),
        0,
        lerp(this.rightArm.shoulder.rotation.z, -0.14, smooth)
      );
      this.leftArm.forearm.rotation.x = lerp(this.leftArm.forearm.rotation.x, -0.55, smooth);
      this.rightArm.forearm.rotation.x = lerp(this.rightArm.forearm.rotation.x, -0.55, smooth);
      this.headGroup.rotation.x = lerp(this.headGroup.rotation.x, 0.05 + Math.sin(elapsed * 1.5) * 0.03, smooth);
      this.shadowDisc.scale.setScalar(1.0);
      this.shadowDisc.material.opacity = 0.7;
      return;
    }

    if (mode === "dance") {
      const dp = elapsed * 5.2;
      this.hips.position.y = this.baseHipY + Math.abs(Math.sin(dp)) * 0.09;
      this.hips.position.x = Math.sin(dp * 0.5) * 0.06;
      this.hips.rotation.y = Math.sin(dp * 0.5) * 0.28;
      this.torso.rotation.x = -0.04;
      this.torso.rotation.y = -Math.sin(dp * 0.5) * 0.2;
      this.leftArm.shoulder.rotation.set(-1.35 + Math.sin(dp) * 0.4, 0, 0.45);
      this.rightArm.shoulder.rotation.set(-1.35 - Math.sin(dp) * 0.4, 0, -0.45);
      this.leftArm.forearm.rotation.x = -0.65;
      this.rightArm.forearm.rotation.x = -0.65;
      this.leftLeg.thigh.rotation.x = Math.sin(dp) * 0.25;
      this.rightLeg.thigh.rotation.x = -Math.sin(dp) * 0.25;
      this.leftLeg.shin.rotation.x = Math.max(0, Math.cos(dp)) * 0.4;
      this.rightLeg.shin.rotation.x = Math.max(0, -Math.cos(dp)) * 0.4;
      this.hairBun.rotation.x = Math.sin(dp - 0.8) * 0.16;
      this.shadowDisc.scale.setScalar(0.86);
      return;
    }

    if (mode === "hug") {
      this.hips.position.y = lerp(this.hips.position.y, this.baseHipY, smooth);
      this.hips.position.x = lerp(this.hips.position.x, 0, smooth);
      this.hips.rotation.y = lerp(this.hips.rotation.y, 0, smooth);
      this.torso.rotation.x = lerp(this.torso.rotation.x, 0.06, smooth);
      this.leftLeg.thigh.rotation.x = lerp(this.leftLeg.thigh.rotation.x, 0, smooth);
      this.rightLeg.thigh.rotation.x = lerp(this.rightLeg.thigh.rotation.x, 0, smooth);
      this.leftLeg.shin.rotation.x = lerp(this.leftLeg.shin.rotation.x, 0, smooth);
      this.rightLeg.shin.rotation.x = lerp(this.rightLeg.shin.rotation.x, 0, smooth);

      this.leftArm.shoulder.rotation.set(-0.75, 0.55, -0.35);
      this.rightArm.shoulder.rotation.set(-0.75, -0.55, 0.35);
      this.leftArm.forearm.rotation.set(-1.15, 0, -0.65);
      this.rightArm.forearm.rotation.set(-1.15, 0, 0.65);
      this.headGroup.rotation.x = 0.12 + Math.sin(elapsed * 2.2) * 0.03;
      this.shadowDisc.scale.setScalar(1.0);
      return;
    }

    // Smooth Idle <-> Walk blend (1.6 steps per second = 1.6 * PI rad/sec)
    this.walkBlend = lerp(this.walkBlend, isMoving ? 1 : 0, 1 - Math.exp(-8 * dt));
    if (isMoving || this.walkBlend > 0.02) {
      this.stepPhase += dt * 1.6 * Math.PI * Math.max(0.35, this.walkBlend);
    }

    const p = this.stepPhase;
    const wb = this.walkBlend;

    // 1.6 steps/s human walk kinematics blended smoothly with idle breathing
    const idleBreathe = Math.sin(this.idleTime * 2.1) * 0.012;
    const walkBob = Math.abs(Math.sin(p)) * 0.045;
    const hipSwayX = Math.sin(p) * 0.035 * wb;
    const hipTwistY = Math.sin(p) * 0.055 * wb;

    // Legs swing opposite: left forward (-sin) when right back (+sin)
    const thighL = -Math.sin(p) * 0.56 * wb;
    const thighR = Math.sin(p) * 0.56 * wb;

    // Knees bend naturally as leg lifts & swings forward
    const shinL = Math.max(0, Math.cos(p)) * 0.72 * wb;
    const shinR = Math.max(0, -Math.cos(p)) * 0.72 * wb;

    // Feet roll heel-to-toe smoothly
    const footL = (-Math.cos(p) * 0.24 - Math.sin(p) * 0.12) * wb;
    const footR = (Math.cos(p) * 0.24 + Math.sin(p) * 0.12) * wb;

    // Arms swing opposite to legs, elbows slightly bent, hands relaxed
    const armSwingL = Math.sin(p) * 0.44 * wb;
    const armSwingR = -Math.sin(p) * 0.44 * wb;
    const elbowL = -0.22 - (0.18 + Math.max(0, -Math.sin(p)) * 0.22) * wb;
    const elbowR = -0.22 - (0.18 + Math.max(0, Math.sin(p)) * 0.22) * wb;

    // Torso leans forward 3 degrees (0.052 rad), shoulders counter-rotate slightly
    const torsoLean = 0.052 * wb + idleBreathe * 0.5;
    const shoulderCounterY = -Math.sin(p) * 0.075 * wb;

    // Head stays stable with tiny bob; hair bun bounces with delay!
    const headPitch = -torsoLean * 0.65 + Math.sin(this.idleTime * 1.6) * 0.02 * (1 - wb);
    const bunBounce = Math.sin(p - 0.85) * 0.11 * wb + Math.sin(this.idleTime * 2.1 - 0.6) * 0.025;

    // Apply rotations cleanly with lerp smoothing
    this.hips.position.x = lerp(this.hips.position.x, hipSwayX, smooth);
    this.hips.rotation.y = lerp(this.hips.rotation.y, hipTwistY, smooth);

    this.torso.rotation.x = lerp(this.torso.rotation.x, torsoLean, smooth);
    this.torso.rotation.y = lerp(this.torso.rotation.y, shoulderCounterY, smooth);

    this.headGroup.rotation.x = lerp(this.headGroup.rotation.x, headPitch, smooth);
    this.headGroup.rotation.y = lerp(
      this.headGroup.rotation.y,
      -hipTwistY * 0.6 + Math.sin(this.idleTime * 0.8) * 0.04 * (1 - wb),
      smooth
    );
    this.hairBun.rotation.x = lerp(this.hairBun.rotation.x, bunBounce, smooth);

    this.leftLeg.thigh.rotation.x = lerp(this.leftLeg.thigh.rotation.x, thighL, smooth);
    this.rightLeg.thigh.rotation.x = lerp(this.rightLeg.thigh.rotation.x, thighR, smooth);
    this.leftLeg.shin.rotation.x = lerp(this.leftLeg.shin.rotation.x, shinL, smooth);
    this.rightLeg.shin.rotation.x = lerp(this.rightLeg.shin.rotation.x, shinR, smooth);
    this.leftLeg.foot.rotation.x = lerp(this.leftLeg.foot.rotation.x, footL, smooth);
    this.rightLeg.foot.rotation.x = lerp(this.rightLeg.foot.rotation.x, footR, smooth);

    // Arms relaxed at sides (NEVER T-pose!): small outward splay 0.14 rad
    this.leftArm.shoulder.rotation.set(
      lerp(this.leftArm.shoulder.rotation.x, armSwingL, smooth),
      0,
      lerp(this.leftArm.shoulder.rotation.z, 0.14, smooth)
    );
    this.rightArm.shoulder.rotation.set(
      lerp(this.rightArm.shoulder.rotation.x, armSwingR, smooth),
      0,
      lerp(this.rightArm.shoulder.rotation.z, -0.14, smooth)
    );
    this.leftArm.forearm.rotation.set(lerp(this.leftArm.forearm.rotation.x, elbowL, smooth), 0, 0);
    this.rightArm.forearm.rotation.set(lerp(this.rightArm.forearm.rotation.x, elbowR, smooth), 0, 0);
    this.leftArm.hand.rotation.z = lerp(this.leftArm.hand.rotation.z, -0.1, smooth);
    this.rightArm.hand.rotation.z = lerp(this.rightArm.hand.rotation.z, 0.1, smooth);

    // Exact ground-plane pinning: ensure lowest heel/toe marker sits on y >= 0, plus natural bounce!
    this.hips.position.y = this.baseHipY + idleBreathe + walkBob;
    this.root.updateMatrixWorld(true);
    const rootY = this.root.position.y;
    const markers = [
      this.leftLeg.heelMarker,
      this.leftLeg.toeMarker,
      this.rightLeg.heelMarker,
      this.rightLeg.toeMarker,
    ];
    let minFootLocalY = Infinity;
    const tmpV = new THREE.Vector3();
    for (const m of markers) {
      m.getWorldPosition(tmpV);
      minFootLocalY = Math.min(minFootLocalY, tmpV.y - rootY);
    }
    if (minFootLocalY < 0) {
      this.hips.position.y -= minFootLocalY;
    } else if (minFootLocalY > 0.015 && !isMoving && wb < 0.05) {
      this.hips.position.y -= minFootLocalY;
    }

    // Soft shadow scales down subtly as character bounces up
    const lift = Math.max(0, minFootLocalY);
    const shadowScale = Math.max(0.72, 1.0 - lift * 1.4);
    this.shadowDisc.scale.setScalar(shadowScale);
    this.shadowDisc.material.opacity = Math.max(0.42, 0.85 - lift * 1.8);
  }
}
