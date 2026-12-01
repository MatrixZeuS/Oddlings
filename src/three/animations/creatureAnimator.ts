import { BODY_TYPE_MAP } from '../../data/bodyTypes';
import { Creature, CreatureRuntimeAI } from '../../types/creature';
import { CreatureRig } from '../creatures/creatureBuilder';

/**
 * Delta-time procedural animation updater with zero per-frame object allocations.
 * Differentiates movement gait, breathing, blinking, sleeping, eating, and joyful reactions.
 */
export function animateCreatureRig(
  rig: CreatureRig,
  creature: Creature,
  ai: CreatureRuntimeAI,
  groundY: number,
  elapsedTime: number,
  dt: number,
): void {
  rig.root.position.set(ai.x, groundY, ai.z);
  rig.root.rotation.y = ai.rotationY;

  const speed = Math.hypot(ai.vx, ai.vz);
  const locomotion = BODY_TYPE_MAP[creature.traits.bodyType].locomotion;
  const phase = ai.animPhase;
  const gait = ai.walkDistance * 7.2;

  // Base neutral pose targets
  let bobY = Math.sin(phase * 2.2) * 0.018;
  let tiltX = 0;
  let tiltZ = 0;
  let squashY = 1 + Math.sin(phase * 2.2) * 0.025;
  let squashXZ = 1 / Math.sqrt(squashY);
  let headPitch = 0;
  let headYaw = Math.sin(phase * 0.8) * 0.08;
  let wingFlap = Math.sin(phase * 3.0) * 0.14;
  let tailWag = Math.sin(phase * 3.5) * 0.22;

  if (rig.isFloatie) {
    bobY += 0.09 + Math.sin(phase * 1.8) * 0.06;
  }

  // Locomotion overlay synced to actual traveled distance so creatures never skate
  if (speed > 0.08) {
    if (locomotion === 'hop') {
      const hopArc = Math.abs(Math.sin(gait));
      bobY += hopArc * 0.14;
      squashY = 0.92 + hopArc * 0.16;
      squashXZ = 1 / Math.sqrt(squashY);
      tiltX = Math.cos(gait) * 0.12;
    } else if (locomotion === 'waddle') {
      bobY += Math.abs(Math.sin(gait)) * 0.05;
      tiltZ = Math.sin(gait) * 0.11;
      tiltX = 0.06;
    } else if (locomotion === 'glide') {
      bobY += Math.sin(gait * 0.7) * 0.04;
      tiltX = 0.12;
      wingFlap = Math.sin(phase * 5.2) * 0.35;
    } else {
      // slither / noodle sway
      tiltZ = Math.sin(gait) * 0.08;
      headYaw = Math.sin(gait) * 0.18;
    }
    tailWag = Math.sin(gait * 1.4) * 0.38;
  }

  // Behavior-state specific animations
  switch (ai.state) {
    case 'eating': {
      const nibble = Math.sin(elapsedTime * 11) * 0.5 + 0.5;
      headPitch = 0.35 + nibble * 0.22;
      tiltX = 0.16;
      squashY = 0.94 + nibble * 0.06;
      squashXZ = 1 / Math.sqrt(squashY);
      tailWag = Math.sin(elapsedTime * 7) * 0.35;
      break;
    }
    case 'sleeping': {
      const breath = Math.sin(elapsedTime * 1.4);
      bobY = -0.05 + breath * 0.012;
      squashY = 0.86 + breath * 0.03;
      squashXZ = 1.08;
      headPitch = 0.22;
      headYaw = 0.12;
      wingFlap = 0.04;
      tailWag = Math.sin(elapsedTime * 0.8) * 0.05;
      break;
    }
    case 'resting': {
      bobY = -0.02 + Math.sin(elapsedTime * 1.8) * 0.014;
      squashY = 0.93;
      squashXZ = 1.04;
      break;
    }
    case 'playing': {
      const bounce = Math.abs(Math.sin(elapsedTime * 6.5));
      bobY += bounce * 0.18;
      squashY = 0.9 + bounce * 0.18;
      squashXZ = 1 / Math.sqrt(squashY);
      wingFlap = Math.sin(elapsedTime * 9) * 0.48;
      tailWag = Math.sin(elapsedTime * 10) * 0.5;
      break;
    }
    case 'curious': {
      headYaw = Math.sin(elapsedTime * 2.4) * 0.28;
      headPitch = -0.08;
      break;
    }
    case 'socializing': {
      headYaw = Math.sin(elapsedTime * 4) * 0.16;
      tailWag = Math.sin(elapsedTime * 7.5) * 0.45;
      break;
    }
    default:
      break;
  }

  // Interaction reaction burst (pet / play / feed / grow)
  if (ai.reactionTimer > 0) {
    const rPulse = Math.sin(ai.reactionTimer * 14);
    bobY += Math.abs(rPulse) * 0.14;
    squashY += rPulse * 0.08;
    tailWag = rPulse * 0.65;
  }

  // Exponential damping onto rig transforms
  const damp = 1 - Math.exp(-12 * Math.min(dt, 0.05));
  rig.bodyPivot.position.y += (rig.baseBodyY + bobY - rig.bodyPivot.position.y) * damp;
  rig.bodyPivot.rotation.x += (tiltX - rig.bodyPivot.rotation.x) * damp;
  rig.bodyPivot.rotation.z += (tiltZ - rig.bodyPivot.rotation.z) * damp;

  const baseScale = rig.bodyPivot.scale.y > 0 ? rig.baseBodyY / (rig.isFloatie ? 0.52 : 0.34) : 1;
  // Preserve base scale while applying gentle squash-and-stretch factor around 1
  const sxz = baseScale * squashXZ;
  const sy = baseScale * squashY;
  rig.bodyPivot.scale.set(
    rig.bodyPivot.scale.x + (sxz - rig.bodyPivot.scale.x) * damp,
    rig.bodyPivot.scale.y + (sy - rig.bodyPivot.scale.y) * damp,
    rig.bodyPivot.scale.z + (sxz - rig.bodyPivot.scale.z) * damp,
  );

  rig.headGroup.rotation.x += (headPitch - rig.headGroup.rotation.x) * damp;
  rig.headGroup.rotation.y += (headYaw - rig.headGroup.rotation.y) * damp;
  rig.tailGroup.rotation.y += (tailWag - rig.tailGroup.rotation.y) * damp;

  if (rig.leftWing) rig.leftWing.rotation.z = wingFlap;
  if (rig.rightWing) rig.rightWing.rotation.z = -wingFlap;

  if (rig.floatingOrbs) {
    rig.floatingOrbs.rotation.y = elapsedTime * 1.4;
    rig.floatingOrbs.position.y = Math.sin(elapsedTime * 2.5) * 0.05;
  }

  if (rig.leftLeg && rig.rightLeg) {
    const legSwing = speed > 0.08 ? Math.sin(gait) * 0.42 : 0;
    rig.leftLeg.rotation.x = legSwing;
    rig.rightLeg.rotation.x = -legSwing;
  }

  // Natural blinking & sleeping eyes
  const blinkWave = Math.sin(elapsedTime * 0.9 + ai.animPhase * 3);
  const isBlinking = ai.state === 'sleeping' || blinkWave > 0.965;
  for (const lid of rig.eyelids) {
    const baseRot = (lid.userData.baseLidRotX as number) ?? -1.25;
    const targetRot = isBlinking ? 0.15 : baseRot;
    lid.rotation.x += (targetRot - lid.rotation.x) * Math.min(1, dt * 16);
  }

  // Contact shadow shrinks softly as creature hops higher
  const shadowScale = Math.max(0.65, 1 - bobY * 1.1);
  rig.groundShadow.scale.setScalar(shadowScale);
}
