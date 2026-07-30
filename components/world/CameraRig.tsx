'use client';

/**
 * Looking around.
 *
 * Desktop uses pointer lock. Mobile blends two sources: the gyroscope (tilt the
 * phone to look) plus touch-drag, added together — gyro alone cannot turn you a
 * full 360° without spinning on the spot, and drag alone loses the feeling of
 * standing inside the world. Either one works if the other is unavailable, so a
 * denied motion permission degrades to a perfectly usable drag-look.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { useWorldStore } from '@/store/worldStore';
import { gyroState } from '@/hooks/useGyroscope';

const MOUSE_SENSITIVITY = 0.0022;
const TOUCH_SENSITIVITY = 0.0042;
const MAX_PITCH = Math.PI / 2 - 0.08;

export function CameraRig() {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);

  const phase = useWorldStore((s) => s.phase);
  const isMobile = useWorldStore((s) => s.isMobile);
  const setPointerLocked = useWorldStore((s) => s.setPointerLocked);

  // Look angles owned here rather than read back off the camera, so the head
  // bob in Player.tsx cannot feed back into the aim.
  const yaw = useRef(0);
  const pitch = useRef(0);
  const targetYaw = useRef(0);
  const targetPitch = useRef(0);

  const canvas = gl.domElement;

  /* ── Desktop: pointer lock ─────────────────────────────────────────────── */
  useEffect(() => {
    if (isMobile) return;

    const onMouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return;
      targetYaw.current -= event.movementX * MOUSE_SENSITIVITY;
      targetPitch.current = THREE.MathUtils.clamp(
        targetPitch.current - event.movementY * MOUSE_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH,
      );
    };

    const onLockChange = () => {
      setPointerLocked(document.pointerLockElement === canvas);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onLockChange);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onLockChange);
    };
  }, [canvas, isMobile, setPointerLocked]);

  /* ── Mobile: touch drag ────────────────────────────────────────────────── */
  useEffect(() => {
    if (!isMobile) return;

    let lastX = 0;
    let lastY = 0;
    let dragging = false;

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      // The joystick lives in the lower-left; ignore touches that start there
      // so steering and walking do not fight each other.
      if (touch.clientX < window.innerWidth * 0.4 && touch.clientY > window.innerHeight * 0.6) {
        return;
      }
      dragging = true;
      lastX = touch.clientX;
      lastY = touch.clientY;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!dragging) return;
      const touch = event.touches[0];
      targetYaw.current -= (touch.clientX - lastX) * TOUCH_SENSITIVITY;
      targetPitch.current = THREE.MathUtils.clamp(
        targetPitch.current - (touch.clientY - lastY) * TOUCH_SENSITIVITY,
        -MAX_PITCH,
        MAX_PITCH,
      );
      lastX = touch.clientX;
      lastY = touch.clientY;
    };

    const onTouchEnd = () => {
      dragging = false;
    };

    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [canvas, isMobile]);

  /* ── Requesting the lock ───────────────────────────────────────────────── */
  useEffect(() => {
    if (isMobile) return;

    const onClick = () => {
      const currentPhase = useWorldStore.getState().phase;
      if (currentPhase !== 'exploring' && currentPhase !== 'ready') return;
      if (document.pointerLockElement === canvas) return;
      // Chrome rejects a lock request made too soon after an unlock; ignore the
      // resulting rejection rather than surfacing it.
      void canvas.requestPointerLock?.();
    };

    canvas.addEventListener('click', onClick);
    return () => canvas.removeEventListener('click', onClick);
  }, [canvas, isMobile]);

  // Release the mouse whenever an interior opens.
  useEffect(() => {
    if (phase === 'entering' || phase === 'inside') {
      if (document.pointerLockElement) document.exitPointerLock();
    }
  }, [phase]);

  useFrame((_, delta) => {
    // Smooth toward the target so a high-DPI mouse or a noisy gyro does not
    // produce jitter.
    const smoothing = 1 - Math.pow(0.0006, delta);

    let desiredYaw = targetYaw.current;
    let desiredPitch = targetPitch.current;

    if (isMobile && gyroState.active) {
      desiredYaw += gyroState.yaw;
      desiredPitch = THREE.MathUtils.clamp(
        desiredPitch + gyroState.pitch,
        -MAX_PITCH,
        MAX_PITCH,
      );
    }

    yaw.current += (desiredYaw - yaw.current) * smoothing;
    pitch.current += (desiredPitch - pitch.current) * smoothing;

    // Interiors take over the camera; do not fight them.
    if (phase === 'entering' || phase === 'inside') return;

    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ');
  });

  return null;
}
