import * as THREE from 'three';

function boxMat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.68,
    metalness: 0.08,
    flatShading: true,
  });
}

function makePixelPart(w, h, d, color) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, boxMat(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds and animates the customizable 3D PBR pixel-art avatar with
 * walk cycles, airborne jump pose, squash-and-stretch landing, and contact shadow.
 */
export class AvatarBuilder {
  constructor(scene) {
    this.root = new THREE.Group();
    this.root.name = 'PlayerAvatar';
    this.root.position.set(0, 0, 14.5);
    scene.add(this.root);

    this.modelGroup = new THREE.Group();
    this.root.add(this.modelGroup);

    // Subtle ground contact shadow disc that stays on floor when jumping
    const shadowGeo = new THREE.CircleGeometry(0.46, 12);
    shadowGeo.rotateX(-Math.PI / 2);
    this.contactShadow = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.32 })
    );
    this.contactShadow.position.y = 0.09;
    this.root.add(this.contactShadow);

    this.parts = {};
    this.walkTime = 0;
    this.isMoving = false;
    this.facingAngle = Math.PI;
  }

  rebuild(avatarConfig) {
    // Clean previous meshes
    while (this.modelGroup.children.length > 0) {
      const child = this.modelGroup.children[0];
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      this.modelGroup.remove(child);
    }

    const {
      gender = 'male',
      outfitStyle = 'casual',
      skinTone,
      hairStyle,
      hairColor,
      outfitColor,
      pantsColor,
      accessory,
    } = avatarConfig;
    const isFemale = gender === 'female';
    const legSpread = isFemale ? 0.13 : 0.15;
    const legW = isFemale ? 0.19 : 0.22;
    const shoulderX = isFemale ? 0.34 : 0.4;
    const armW = isFemale ? 0.16 : 0.2;
    const chestW = isFemale ? 0.48 : 0.58;
    const chestD = isFemale ? 0.27 : 0.32;

    // Legs (pivoted at hip y = 0.65)
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-legSpread, 0.65, 0);
    const usesBareLeg = isFemale && outfitStyle === 'skirt';
    const leftLeg = makePixelPart(legW, 0.62, 0.22, usesBareLeg ? skinTone : pantsColor);
    leftLeg.position.y = -0.31;
    const leftShoe = makePixelPart(legW + 0.02, 0.14, 0.28, isFemale ? '#334155' : '#1e293b');
    leftShoe.position.set(0, -0.58, 0.03);
    leftLegPivot.add(leftLeg, leftShoe);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(legSpread, 0.65, 0);
    const rightLeg = makePixelPart(legW, 0.62, 0.22, usesBareLeg ? skinTone : pantsColor);
    rightLeg.position.y = -0.31;
    const rightShoe = makePixelPart(legW + 0.02, 0.14, 0.28, isFemale ? '#334155' : '#1e293b');
    rightShoe.position.set(0, -0.58, 0.03);
    rightLegPivot.add(rightLeg, rightShoe);

    // Torso & Gender/Outfit Silhouette
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.98, 0);
    const chest = makePixelPart(chestW, 0.64, chestD, outfitColor);
    torsoGroup.add(chest);

    if (isFemale) {
      const upperNeck = makePixelPart(0.3, 0.08, 0.29, '#f8fafc');
      upperNeck.position.set(0, 0.29, 0.01);
      torsoGroup.add(upperNeck);
      if (outfitStyle === 'skirt') {
        const skirtUpper = makePixelPart(0.54, 0.16, 0.32, pantsColor);
        skirtUpper.position.set(0, -0.31, 0);
        const skirtHem = makePixelPart(0.62, 0.18, 0.38, pantsColor);
        skirtHem.position.set(0, -0.44, 0);
        torsoGroup.add(skirtUpper, skirtHem);
      } else if (outfitStyle === 'tunic') {
        const belt = makePixelPart(0.51, 0.07, 0.3, '#facc15');
        belt.position.set(0, -0.18, 0);
        const flare = makePixelPart(0.56, 0.22, 0.34, outfitColor);
        flare.position.set(0, -0.34, 0);
        torsoGroup.add(belt, flare);
      }
    } else {
      const collar = makePixelPart(0.32, 0.1, 0.34, '#f8fafc');
      collar.position.set(0, 0.29, 0.01);
      torsoGroup.add(collar);
    }

    if (outfitStyle === 'hoodie') {
      const hoodBack = makePixelPart(chestW - 0.06, 0.22, 0.16, outfitColor);
      hoodBack.position.set(0, 0.26, -(chestD / 2 + 0.05));
      const pocket = makePixelPart(0.34, 0.18, 0.06, outfitColor);
      pocket.position.set(0, -0.16, chestD / 2 + 0.02);
      torsoGroup.add(hoodBack, pocket);
    }

    // Arms (pivoted at shoulder y = 1.26)
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-shoulderX, 1.26, 0);
    const leftSleeve = makePixelPart(armW, 0.42, armW + 0.02, outfitColor);
    leftSleeve.position.y = -0.18;
    const leftHand = makePixelPart(armW - 0.02, 0.18, armW, skinTone);
    leftHand.position.y = -0.46;
    leftArmPivot.add(leftSleeve, leftHand);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(shoulderX, 1.26, 0);
    const rightSleeve = makePixelPart(armW, 0.42, armW + 0.02, outfitColor);
    rightSleeve.position.y = -0.18;
    const rightHand = makePixelPart(armW - 0.02, 0.18, armW, skinTone);
    rightHand.position.y = -0.46;
    rightArmPivot.add(rightSleeve, rightHand);

    // Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.58, 0);
    const head = makePixelPart(0.54, 0.54, 0.54, skinTone);
    headGroup.add(head);

    // Pixel eyes, eyelashes (female), cheeks & smile facing +Z in local avatar space
    const leftEye = makePixelPart(0.08, 0.1, 0.04, '#0f172a');
    leftEye.position.set(-0.12, 0.02, 0.27);
    const rightEye = makePixelPart(0.08, 0.1, 0.04, '#0f172a');
    rightEye.position.set(0.12, 0.02, 0.27);
    const mouth = makePixelPart(isFemale ? 0.12 : 0.14, 0.04, 0.03, isFemale ? '#e11d48' : '#7c2d12');
    mouth.position.set(0, -0.13, 0.27);
    const cheekColor = isFemale ? '#f43f5e' : '#fb7185';
    const cheekL = makePixelPart(0.07, 0.04, 0.025, cheekColor);
    cheekL.position.set(-0.17, -0.07, 0.268);
    const cheekR = makePixelPart(0.07, 0.04, 0.025, cheekColor);
    cheekR.position.set(0.17, -0.07, 0.268);
    headGroup.add(leftEye, rightEye, mouth, cheekL, cheekR);
    if (isFemale) {
      const lashL = makePixelPart(0.04, 0.03, 0.03, '#0f172a');
      lashL.position.set(-0.17, 0.06, 0.272);
      const lashR = makePixelPart(0.04, 0.03, 0.03, '#0f172a');
      lashR.position.set(0.17, 0.06, 0.272);
      headGroup.add(lashL, lashR);
    }
    this.leftEye = leftEye;
    this.rightEye = rightEye;
    this.blinkTimer = 0;
    this.celebrateTimer = 0;

    // 360-Degree Visible Hair Styles (Male, Female & Unisex)
    if (hairStyle === 'spiky') {
      const cap = makePixelPart(0.58, 0.18, 0.58, hairColor);
      cap.position.set(0, 0.26, -0.02);
      const back = makePixelPart(0.56, 0.36, 0.14, hairColor);
      back.position.set(0, 0.08, -0.24);
      const spike1 = makePixelPart(0.16, 0.14, 0.16, hairColor);
      spike1.position.set(-0.12, 0.38, 0.05);
      const spike2 = makePixelPart(0.18, 0.18, 0.16, hairColor);
      spike2.position.set(0.1, 0.4, -0.04);
      headGroup.add(cap, back, spike1, spike2);
    } else if (hairStyle === 'sidepart') {
      const top = makePixelPart(0.58, 0.16, 0.58, hairColor);
      top.position.set(0, 0.25, -0.01);
      const bang = makePixelPart(0.36, 0.1, 0.14, hairColor);
      bang.position.set(0.09, 0.2, 0.24);
      const back = makePixelPart(0.56, 0.34, 0.12, hairColor);
      back.position.set(0, 0.09, -0.25);
      headGroup.add(top, bang, back);
    } else if (hairStyle === 'bob') {
      const top = makePixelPart(0.6, 0.18, 0.6, hairColor);
      top.position.set(0, 0.25, 0);
      const sideL = makePixelPart(0.12, 0.44, 0.52, hairColor);
      sideL.position.set(-0.27, 0.02, -0.03);
      const sideR = makePixelPart(0.12, 0.44, 0.52, hairColor);
      sideR.position.set(0.27, 0.02, -0.03);
      const back = makePixelPart(0.58, 0.46, 0.14, hairColor);
      back.position.set(0, 0.02, -0.26);
      headGroup.add(top, sideL, sideR, back);
    } else if (hairStyle === 'long') {
      const crown = makePixelPart(0.6, 0.18, 0.58, hairColor);
      crown.position.set(0, 0.25, -0.02);
      const waveL = makePixelPart(0.13, 0.72, 0.36, hairColor);
      waveL.position.set(-0.28, -0.1, -0.08);
      const waveR = makePixelPart(0.13, 0.72, 0.36, hairColor);
      waveR.position.set(0.28, -0.1, -0.08);
      const flowBack = makePixelPart(0.58, 0.82, 0.16, hairColor);
      flowBack.position.set(0, -0.15, -0.26);
      headGroup.add(crown, waveL, waveR, flowBack);
    } else if (hairStyle === 'ponytail') {
      const crown = makePixelPart(0.58, 0.18, 0.58, hairColor);
      crown.position.set(0, 0.25, -0.01);
      const back = makePixelPart(0.56, 0.36, 0.14, hairColor);
      back.position.set(0, 0.08, -0.25);
      const tie = makePixelPart(0.16, 0.12, 0.12, '#f43f5e');
      tie.position.set(0, 0.18, -0.33);
      const tail = makePixelPart(0.18, 0.54, 0.16, hairColor);
      tail.position.set(0, -0.04, -0.4);
      headGroup.add(crown, back, tie, tail);
    } else if (hairStyle === 'pigtails') {
      const crown = makePixelPart(0.58, 0.18, 0.58, hairColor);
      crown.position.set(0, 0.25, -0.01);
      const back = makePixelPart(0.54, 0.32, 0.12, hairColor);
      back.position.set(0, 0.1, -0.25);
      const tieL = makePixelPart(0.1, 0.1, 0.1, '#facc15');
      tieL.position.set(-0.32, 0.14, -0.06);
      const tieR = makePixelPart(0.1, 0.1, 0.1, '#facc15');
      tieR.position.set(0.32, 0.14, -0.06);
      const tailL = makePixelPart(0.14, 0.48, 0.14, hairColor);
      tailL.position.set(-0.37, -0.06, -0.08);
      const tailR = makePixelPart(0.14, 0.48, 0.14, hairColor);
      tailR.position.set(0.37, -0.06, -0.08);
      headGroup.add(crown, back, tieL, tieR, tailL, tailR);
    } else if (hairStyle === 'cap') {
      const dome = makePixelPart(0.58, 0.22, 0.58, '#ef4444');
      dome.position.set(0, 0.25, 0);
      const brim = makePixelPart(0.56, 0.07, 0.26, '#b91c1c');
      brim.position.set(0, 0.17, 0.34);
      headGroup.add(dome, brim);
    } else if (hairStyle === 'mohawk') {
      const strip = makePixelPart(0.18, 0.24, 0.6, hairColor);
      strip.position.set(0, 0.36, -0.02);
      headGroup.add(strip);
    }

    // Accessories
    if (accessory === 'visor') {
      const visor = makePixelPart(0.5, 0.14, 0.1, '#38bdf8');
      visor.material.emissive = new THREE.Color(0x0284c7);
      visor.material.emissiveIntensity = 0.5;
      visor.position.set(0, 0.03, 0.29);
      headGroup.add(visor);
    } else if (accessory === 'glasses') {
      const frameL = makePixelPart(0.16, 0.13, 0.05, '#0f172a');
      frameL.position.set(-0.12, 0.02, 0.29);
      const frameR = makePixelPart(0.16, 0.13, 0.05, '#0f172a');
      frameR.position.set(0.12, 0.02, 0.29);
      const bridge = makePixelPart(0.12, 0.03, 0.04, '#cbd5e1');
      bridge.position.set(0, 0.03, 0.29);
      headGroup.add(frameL, frameR, bridge);
    } else if (accessory === 'ribbon') {
      const wingL = makePixelPart(0.16, 0.11, 0.09, '#ec4899');
      wingL.position.set(-0.14, 0.34, 0.08);
      const wingR = makePixelPart(0.16, 0.11, 0.09, '#ec4899');
      wingR.position.set(0.14, 0.34, 0.08);
      const knot = makePixelPart(0.09, 0.09, 0.1, '#facc15');
      knot.position.set(0, 0.34, 0.09);
      headGroup.add(wingL, wingR, knot);
    } else if (accessory === 'headphones') {
      const band = makePixelPart(0.62, 0.08, 0.14, '#f43f5e');
      band.position.set(0, 0.34, 0);
      const cupL = makePixelPart(0.1, 0.24, 0.24, '#f43f5e');
      cupL.position.set(-0.31, 0.02, 0);
      const cupR = makePixelPart(0.1, 0.24, 0.24, '#f43f5e');
      cupR.position.set(0.31, 0.02, 0);
      headGroup.add(band, cupL, cupR);
    } else if (accessory === 'jetpack') {
      const pack = makePixelPart(0.44, 0.48, 0.22, '#64748b');
      pack.position.set(0, 0.02, -0.25);
      const thrL = makePixelPart(0.14, 0.12, 0.14, '#f97316');
      thrL.position.set(-0.13, -0.24, -0.25);
      const thrR = makePixelPart(0.14, 0.12, 0.14, '#f97316');
      thrR.position.set(0.13, -0.24, -0.25);
      torsoGroup.add(pack, thrL, thrR);
    }

    // Handheld 3D RC Drone Controller (shown when piloting the Lab UAV Drone)
    const rcGroup = new THREE.Group();
    const rcBody = makePixelPart(0.38, 0.09, 0.24, '#1e293b');
    const rcScreen = makePixelPart(0.18, 0.03, 0.12, '#38bdf8');
    rcScreen.material.emissive = new THREE.Color(0x0ea5e9);
    rcScreen.material.emissiveIntensity = 0.7;
    rcScreen.position.set(0, 0.055, 0);
    const stickL = makePixelPart(0.04, 0.07, 0.04, '#facc15');
    stickL.position.set(-0.12, 0.06, 0.02);
    const stickR = makePixelPart(0.04, 0.07, 0.04, '#facc15');
    stickR.position.set(0.12, 0.06, 0.02);
    const antenna = makePixelPart(0.03, 0.28, 0.03, '#94a3b8');
    antenna.position.set(0, 0.16, -0.1);
    const antTip = makePixelPart(0.05, 0.05, 0.05, '#ef4444');
    antTip.material.emissive = new THREE.Color(0xef4444);
    antTip.material.emissiveIntensity = 0.9;
    antTip.position.set(0, 0.31, -0.1);
    rcGroup.add(rcBody, rcScreen, stickL, stickR, antenna, antTip);
    rcGroup.position.set(0, 0.94, 0.42);
    rcGroup.rotation.x = 0.25;
    rcGroup.visible = false;
    this.rcControllerGroup = rcGroup;

    this.modelGroup.add(leftLegPivot, rightLegPivot, torsoGroup, leftArmPivot, rightArmPivot, headGroup, rcGroup);
    this.parts = { leftLegPivot, rightLegPivot, torsoGroup, leftArmPivot, rightArmPivot, headGroup };
  }

  setVisibleForCameraMode(mode) {
    this.hiddenByCamera = mode === 'firstPerson';
    const visible = !this.hiddenByCamera && !this.hiddenByTaxi;
    this.modelGroup.visible = visible;
    this.contactShadow.visible = visible;
  }

  triggerCelebration(duration = 1.0) {
    this.celebrateTimer = Math.max(this.celebrateTimer || 0, duration);
  }

  updateAnimation(
    dt,
    isMoving,
    targetAngle,
    physicsState = null,
    isPilotingDrone = false,
    ridingVehicle = null,
    headLookWorldAngle = null
  ) {
    this.isMoving = isMoving;
    this.hiddenByTaxi = ridingVehicle === 'taxi' || ridingVehicle === 'bus';
    const visible = !this.hiddenByCamera && !this.hiddenByTaxi;
    this.modelGroup.visible = visible;
    this.contactShadow.visible = visible && !ridingVehicle;

    // Subtle natural blinking expression every ~3.5s
    if (this.leftEye && this.rightEye) {
      this.blinkTimer = ((this.blinkTimer || 0) + dt) % 3.6;
      const isBlinking = this.blinkTimer > 3.46;
      const eyeScaleY = isBlinking ? 0.14 : 1.0;
      this.leftEye.scale.y = eyeScaleY;
      this.rightEye.scale.y = eyeScaleY;
    }
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    }

    if (this.rcControllerGroup) {
      this.rcControllerGroup.visible = Boolean(isPilotingDrone) && !ridingVehicle;
    }

    // Smooth yaw interpolation
    if (targetAngle !== null && targetAngle !== undefined) {
      let diff = targetAngle - this.facingAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingAngle += diff * Math.min(1, dt * 12);
    }
    this.modelGroup.rotation.y = this.facingAngle;

    if (ridingVehicle && this.parts.leftArmPivot) {
      if (ridingVehicle === 'taxi' || ridingVehicle === 'bus') return;
      const isCycle = ridingVehicle === 'cycle';
      this.modelGroup.position.y = isCycle ? 0.34 : 0.24;
      this.modelGroup.scale.set(1, 1, 1);
      this.parts.torsoGroup.rotation.x = isCycle ? 0.24 : 0.32;
      this.parts.torsoGroup.rotation.y = 0;
      this.parts.headGroup.rotation.y = 0;
      this.parts.leftArmPivot.rotation.x = -0.88;
      this.parts.leftArmPivot.rotation.z = 0.14;
      this.parts.rightArmPivot.rotation.x = -0.88;
      this.parts.rightArmPivot.rotation.z = -0.14;
      if (isCycle && isMoving) {
        this.walkTime += dt * 12;
        this.parts.leftLegPivot.rotation.x = -0.58 + Math.sin(this.walkTime) * 0.36;
        this.parts.rightLegPivot.rotation.x = -0.58 - Math.sin(this.walkTime) * 0.36;
      } else {
        this.parts.leftLegPivot.rotation.x = isCycle ? -0.55 : -0.68;
        this.parts.rightLegPivot.rotation.x = isCycle ? -0.55 : -0.68;
      }
      return;
    }

    if (isPilotingDrone && this.parts.leftArmPivot) {
      this.parts.leftArmPivot.rotation.x = -0.85;
      this.parts.leftArmPivot.rotation.z = 0.25;
      this.parts.rightArmPivot.rotation.x = -0.85;
      this.parts.rightArmPivot.rotation.z = -0.25;
      this.parts.leftLegPivot.rotation.x *= 0.85;
      this.parts.rightLegPivot.rotation.x *= 0.85;
      this.parts.torsoGroup.rotation.x = 0.05;
      return;
    }

    if (this.parts.leftArmPivot) {
      this.parts.leftArmPivot.rotation.z = 0;
      this.parts.rightArmPivot.rotation.z = 0;
    }

    const grounded = physicsState ? physicsState.grounded : true;
    const heightY = physicsState ? physicsState.y : 0;
    const squash = physicsState ? physicsState.landingSquash : 0;
    const speedRatio = physicsState ? Math.min(1, physicsState.speed / 6.0) : isMoving ? 1 : 0;

    // Ground contact shadow shrinks & fades cleanly as avatar jumps higher
    this.contactShadow.position.y = 0.09 - heightY;
    const shadowScale = Math.max(0.45, 1 - heightY * 0.22);
    this.contactShadow.scale.setScalar(shadowScale);
    this.contactShadow.material.opacity = Math.max(0.08, 0.34 - heightY * 0.1);

    // Subtle squash-and-stretch on landing
    const scaleY = 1 - squash * 0.18;
    const scaleXZ = 1 + squash * 0.12;
    this.modelGroup.scale.set(scaleXZ, scaleY, scaleXZ);

    if (!this.parts.leftLegPivot) return;

    if (!grounded) {
      this.parts.leftLegPivot.rotation.x = 0.45;
      this.parts.rightLegPivot.rotation.x = -0.35;
      this.parts.leftArmPivot.rotation.x = -0.85;
      this.parts.rightArmPivot.rotation.x = -0.85;
      this.parts.torsoGroup.rotation.x = 0.1;
      this.modelGroup.position.y = 0;
      return;
    }

    if (isMoving || speedRatio > 0.08) {
      this.walkTime += dt * (6 + speedRatio * 7.5);
      const amp = 0.25 + speedRatio * 0.5;
      const swing = Math.sin(this.walkTime) * amp;
      this.parts.leftLegPivot.rotation.x = swing;
      this.parts.rightLegPivot.rotation.x = -swing;
      this.parts.leftArmPivot.rotation.x = -swing * 0.85;
      this.parts.rightArmPivot.rotation.x = swing * 0.85;
      this.parts.torsoGroup.rotation.x = speedRatio * 0.12;
      this.parts.torsoGroup.rotation.y = Math.cos(this.walkTime) * 0.06 * speedRatio;
      this.parts.headGroup.rotation.y = -Math.cos(this.walkTime) * 0.04 * speedRatio;
      this.modelGroup.position.y = Math.abs(Math.sin(this.walkTime)) * (0.04 + speedRatio * 0.06);
    } else {
      this.walkTime += dt * 2.2;
      const damp = Math.min(1, dt * 10);
      this.parts.leftLegPivot.rotation.x *= 1 - damp;
      this.parts.rightLegPivot.rotation.x *= 1 - damp;
      this.parts.leftArmPivot.rotation.x *= 1 - damp;
      if (this.celebrateTimer > 0) {
        // Joyful wave expression when discovering a station or boarding!
        this.parts.rightArmPivot.rotation.x = -2.45;
        this.parts.rightArmPivot.rotation.z = Math.sin(this.walkTime * 8) * 0.35 - 0.25;
        this.parts.headGroup.rotation.z = Math.sin(this.walkTime * 4) * 0.08;
        this.modelGroup.position.y = Math.abs(Math.sin(this.walkTime * 6)) * 0.14;
      } else {
        this.parts.rightArmPivot.rotation.x *= 1 - damp;
        this.parts.rightArmPivot.rotation.z *= 1 - damp;
        this.parts.torsoGroup.rotation.x *= 1 - damp;
        this.parts.headGroup.rotation.z *= 1 - damp;
        // Subtle head look-at interest toward nearby landmark + calm breathing motion
        let desiredHeadYaw = Math.sin(this.walkTime * 0.65) * 0.07;
        if (headLookWorldAngle !== null && headLookWorldAngle !== undefined) {
          let rel = headLookWorldAngle - this.facingAngle;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          desiredHeadYaw = Math.max(-0.65, Math.min(0.65, rel));
        }
        this.parts.headGroup.rotation.y += (desiredHeadYaw - this.parts.headGroup.rotation.y) * Math.min(1, dt * 6);
        this.parts.torsoGroup.scale.y = 1 + Math.sin(this.walkTime) * 0.02;
        this.modelGroup.position.y = Math.sin(this.walkTime) * 0.015;
      }
      this.parts.torsoGroup.rotation.x *= 1 - damp;
      this.parts.torsoGroup.rotation.y *= 1 - damp;
    }
  }
}
