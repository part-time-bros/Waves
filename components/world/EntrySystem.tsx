'use client';

/**
 * Walking into a building.
 *
 * Three ways in, because the brief calls for all three: walk close enough and
 * the door takes you (desktop), press E or Space, or tap the prompt (mobile).
 * All three land in the same place — a GSAP camera fly-in that carries the
 * visitor through the doorway before the interior overlay resolves, so the
 * transition is continuous rather than a cut to a page.
 *
 * The camera's original transform is stashed on the way in and restored on the
 * way out, so leaving a building puts you back on its doorstep facing the world
 * rather than teleporting you to spawn.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';

import { BUILDINGS_BY_SLUG, type BuildingSlug } from '@/lib/worldConfig';
import { playerTracker, useWorldStore } from '@/store/worldStore';
import { consumeInteract } from '@/hooks/usePlayerMovement';
import { getAudioEngine } from '@/lib/audio';

/** Fraction of the trigger radius at which desktop auto-entry fires. */
const AUTO_ENTER_FRACTION = 0.42;

export function EntrySystem() {
  const camera = useThree((state) => state.camera);
  const phase = useWorldStore((s) => s.phase);
  const isMobile = useWorldStore((s) => s.isMobile);
  const enterBuilding = useWorldStore((s) => s.enterBuilding);

  const restore = useRef<{ position: THREE.Vector3; quaternion: THREE.Quaternion } | null>(null);
  const flying = useRef(false);

  /** Runs the cinematic push through the doorway. */
  const flyInto = (slug: BuildingSlug) => {
    if (flying.current) return;
    const config = BUILDINGS_BY_SLUG[slug];
    flying.current = true;

    restore.current = {
      position: camera.position.clone(),
      quaternion: camera.quaternion.clone(),
    };

    enterBuilding(slug);
    getAudioEngine().transition();

    // Aim at the structure's centre, then dolly toward it.
    const target = new THREE.Vector3(config.position[0], 3.4, config.position[2]);
    const lookAt = new THREE.Quaternion();
    const matrix = new THREE.Matrix4().lookAt(camera.position, target, camera.up);
    lookAt.setFromRotationMatrix(matrix);

    const direction = target.clone().sub(camera.position).normalize();
    const destination = camera.position
      .clone()
      .add(direction.multiplyScalar(Math.max(2, camera.position.distanceTo(target) * 0.62)));

    const proxy = { t: 0 };
    const startQuat = camera.quaternion.clone();
    const startPos = camera.position.clone();

    gsap.to(proxy, {
      t: 1,
      duration: 1.45,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.lerpVectors(startPos, destination, proxy.t);
        camera.quaternion.slerpQuaternions(startQuat, lookAt, Math.min(1, proxy.t * 1.5));
        // Push in on the lens as we cross the threshold.
        const perspective = camera as THREE.PerspectiveCamera;
        perspective.fov = 70 - proxy.t * 16;
        perspective.updateProjectionMatrix();
      },
      onComplete: () => {
        flying.current = false;
        useWorldStore.getState().setPhase('inside');
      },
    });
  };

  // Leaving: reverse the lens push and put the camera back where it was.
  useEffect(() => {
    if (phase !== 'exploring' || !restore.current) return;
    const saved = restore.current;
    restore.current = null;

    const perspective = camera as THREE.PerspectiveCamera;
    const startPos = camera.position.clone();
    const startQuat = camera.quaternion.clone();
    const proxy = { t: 0 };

    gsap.to(proxy, {
      t: 1,
      duration: 0.85,
      ease: 'power2.out',
      onUpdate: () => {
        camera.position.lerpVectors(startPos, saved.position, proxy.t);
        camera.quaternion.slerpQuaternions(startQuat, saved.quaternion, proxy.t);
        perspective.fov = 54 + proxy.t * 16;
        perspective.updateProjectionMatrix();
      },
    });
  }, [phase, camera]);

  useFrame(() => {
    if (phase !== 'exploring' && phase !== 'ready') return;

    const nearby = useWorldStore.getState().nearby;
    if (!nearby) {
      // Drain any keypress made away from a door so it does not fire later.
      consumeInteract();
      return;
    }

    const config = BUILDINGS_BY_SLUG[nearby];
    const distance = Math.hypot(
      playerTracker.x - config.entrance[0],
      playerTracker.z - config.entrance[2],
    );

    if (consumeInteract()) {
      flyInto(nearby);
      return;
    }

    // Desktop: crossing the threshold is enough. Mobile taps the prompt
    // instead, because a joystick makes precise approach fiddly.
    if (!isMobile && distance < config.triggerRadius * AUTO_ENTER_FRACTION) {
      flyInto(nearby);
    }
  });

  // The HUD's "enter" button and the mobile prompt both route through here.
  useEffect(() => {
    const onRequest = (event: Event) => {
      const slug = (event as CustomEvent<BuildingSlug>).detail;
      const current = useWorldStore.getState().phase;
      if (current !== 'exploring' && current !== 'ready') return;
      if (slug) flyInto(slug);
    };
    window.addEventListener('twinwaves:enter', onRequest);
    return () => window.removeEventListener('twinwaves:enter', onRequest);
    // flyInto closes over stable refs and store actions only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

/** Fired by the HUD to request entry into a building. */
export function requestEnter(slug: BuildingSlug) {
  window.dispatchEvent(new CustomEvent<BuildingSlug>('twinwaves:enter', { detail: slug }));
}
