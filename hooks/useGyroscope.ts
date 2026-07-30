'use client';

/**
 * Gyroscope look for mobile.
 *
 * There is no mouse to lock on a phone, so the device itself becomes the head:
 * tilt to look around. Readings are taken relative to a baseline captured on
 * the first event, so whatever way the visitor happens to be holding the phone
 * when the world loads becomes "forward" — an absolute compass heading would
 * spawn half of them facing away from the tower.
 *
 * iOS 13+ requires an explicit permission request from a user gesture, which is
 * why `requestPermission` is exposed rather than called on mount.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface GyroState {
  yaw: number;
  pitch: number;
  active: boolean;
}

export const gyroState: GyroState = { yaw: 0, pitch: 0, active: false };

const MAX_PITCH = THREE.MathUtils.degToRad(65);

type PermissionCapableDeviceOrientation = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

export function useGyroscope(enabled: boolean) {
  const [permission, setPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const baseline = useRef<number | null>(null);
  const listening = useRef(false);

  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    const { alpha, beta, gamma } = event;
    if (alpha == null || beta == null || gamma == null) return;

    if (baseline.current === null) baseline.current = alpha;

    // Alpha runs anticlockwise; negate so tilting right looks right. Wrap into
    // ±180 so crossing 0/360 does not spin the camera.
    let relative = alpha - baseline.current;
    if (relative > 180) relative -= 360;
    if (relative < -180) relative += 360;

    gyroState.yaw = THREE.MathUtils.degToRad(relative);
    // A phone held upright reads beta ≈ 90; treat that as the horizon.
    gyroState.pitch = THREE.MathUtils.clamp(
      THREE.MathUtils.degToRad(beta - 90),
      -MAX_PITCH,
      MAX_PITCH,
    );
    gyroState.active = true;
  }, []);

  const requestPermission = useCallback(async () => {
    const Ctor = window.DeviceOrientationEvent as PermissionCapableDeviceOrientation | undefined;
    if (!Ctor) {
      setPermission('denied');
      return false;
    }

    if (typeof Ctor.requestPermission === 'function') {
      try {
        const result = await Ctor.requestPermission();
        setPermission(result === 'granted' ? 'granted' : 'denied');
        return result === 'granted';
      } catch {
        setPermission('denied');
        return false;
      }
    }

    // Android and desktop expose the event without a permission gate.
    setPermission('granted');
    return true;
  }, []);

  useEffect(() => {
    if (!enabled || permission !== 'granted' || listening.current) return;
    listening.current = true;
    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      listening.current = false;
      gyroState.active = false;
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [enabled, permission, handleOrientation]);

  /** Re-centres "forward" on the visitor's current orientation. */
  const recentre = useCallback(() => {
    baseline.current = null;
  }, []);

  return { permission, requestPermission, recentre };
}
