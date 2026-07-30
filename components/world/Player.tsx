'use client';

/**
 * First-person player: Cannon-ES physics, pointer-lock look, WASD + sprint.
 *
 * The body is a sphere with a locked rotation — the standard character shape,
 * because a capsule's corners catch on box edges and a box refuses to slide
 * along walls. Horizontal velocity is written directly each frame (the player
 * is not a ragdoll) while gravity keeps ownership of Y, so slopes, the plinths
 * around buildings and the dock edges all behave.
 *
 * Collision bodies are generated from the same `footprint` values the mini-map
 * and proximity system read, so there is exactly one description of where a
 * building is.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as CANNON from 'cannon-es';
import * as THREE from 'three';

import {
  BUILDINGS,
  SPAWN,
  WATER_EDGE_Z,
  type BuildingConfig,
} from '@/lib/worldConfig';
import { playerTracker, useWorldStore } from '@/store/worldStore';
import { movementInput } from '@/hooks/usePlayerMovement';
import { getAudioEngine } from '@/lib/audio';

const WALK_SPEED = 5; // units/second
const SPRINT_SPEED = 10;
const PLAYER_RADIUS = 0.75;
const EYE_HEIGHT = 1.7;
/** Docks the player can stand on over the water, keyed to the water buildings. */
const DOCK_HALF_WIDTH = 3;

function buildPhysicsWorld() {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) });
  world.defaultContactMaterial.friction = 0.02;
  world.defaultContactMaterial.restitution = 0;

  // Ground.
  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);

  const addBox = (
    halfExtents: [number, number, number],
    position: [number, number, number],
    rotationY = 0,
  ) => {
    const body = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(new CANNON.Vec3(...halfExtents)),
    });
    body.position.set(...position);
    if (rotationY) body.quaternion.setFromEuler(0, rotationY, 0);
    world.addBody(body);
    return body;
  };

  // Buildings. Land structures get their real footprint; water structures are
  // unreachable anyway, so they only need a blocker at the dock head.
  for (const building of BUILDINGS as BuildingConfig[]) {
    const [w, h, d] = building.footprint;
    if (building.onWater) continue;
    addBox(
      [w / 2, Math.max(h, 6) / 2, d / 2],
      [building.position[0], Math.max(h, 6) / 2, building.position[2]],
      building.rotation,
    );
  }

  // The water's edge — a wall the player cannot cross, with a gap left open in
  // front of each water building so the docks remain walkable.
  const waterBuildings = BUILDINGS.filter((b) => b.onWater);
  const gaps = waterBuildings
    .map((b) => b.entrance[0])
    .sort((a, b) => a - b);

  let cursor = -160;
  for (const gap of gaps) {
    const left = gap - DOCK_HALF_WIDTH;
    if (left > cursor) {
      const width = left - cursor;
      addBox([width / 2, 4, 0.6], [cursor + width / 2, 4, WATER_EDGE_Z]);
    }
    cursor = gap + DOCK_HALF_WIDTH;
  }
  if (cursor < 160) {
    const width = 160 - cursor;
    addBox([width / 2, 4, 0.6], [cursor + width / 2, 4, WATER_EDGE_Z]);
  }

  // Dock stubs poke a few units into the water at each gap, and are capped so
  // the player cannot walk off the end.
  for (const building of waterBuildings) {
    addBox([DOCK_HALF_WIDTH + 0.6, 4, 0.6], [building.entrance[0], 4, WATER_EDGE_Z - 7]);
  }

  // Outer bounds of the walkable world.
  addBox([160, 8, 1], [0, 8, 92]);
  addBox([1, 8, 120], [-110, 8, 20]);
  addBox([1, 8, 120], [110, 8, 20]);

  return world;
}

export function Player() {
  const camera = useThree((state) => state.camera);
  const phase = useWorldStore((s) => s.phase);
  const isMobile = useWorldStore((s) => s.isMobile);

  const world = useMemo(buildPhysicsWorld, []);

  const body = useMemo(() => {
    const b = new CANNON.Body({
      mass: 70,
      shape: new CANNON.Sphere(PLAYER_RADIUS),
      position: new CANNON.Vec3(SPAWN.x, EYE_HEIGHT, SPAWN.z),
      linearDamping: 0.92,
    });
    // A rolling player would spin the camera; lock rotation entirely.
    b.fixedRotation = true;
    b.updateMassProperties();
    return b;
  }, []);

  useEffect(() => {
    world.addBody(body);
    return () => {
      world.removeBody(body);
    };
  }, [world, body]);

  const forwardVector = useRef(new THREE.Vector3());
  const rightVector = useRef(new THREE.Vector3());
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  // Set the initial heading: spawned at the south end of the road, looking
  // north at the tower.
  useEffect(() => {
    camera.position.set(SPAWN.x, SPAWN.y, SPAWN.z);
    camera.rotation.set(0, 0, 0);
  }, [camera]);

  useFrame((_, rawDelta) => {
    // Tab-outs produce enormous deltas that would tunnel the player through a
    // wall on return.
    const delta = Math.min(rawDelta, 1 / 20);

    const canMove = phase === 'exploring' || phase === 'ready';

    if (canMove) {
      euler.current.setFromQuaternion(camera.quaternion);
      const yaw = euler.current.y;

      forwardVector.current.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      rightVector.current.set(Math.cos(yaw), 0, -Math.sin(yaw));

      const speed = movementInput.sprint ? SPRINT_SPEED : WALK_SPEED;
      let vx = forwardVector.current.x * movementInput.forward + rightVector.current.x * movementInput.right;
      let vz = forwardVector.current.z * movementInput.forward + rightVector.current.z * movementInput.right;

      // Normalise diagonals for keyboard, preserve magnitude for the joystick.
      const magnitude = Math.hypot(vx, vz);
      if (magnitude > 0) {
        const scale = movementInput.analog
          ? Math.min(1, magnitude) / magnitude
          : 1 / magnitude;
        vx *= scale * speed;
        vz *= scale * speed;
      }

      body.velocity.x = vx;
      body.velocity.z = vz;

      const moving = magnitude > 0.05;
      playerTracker.moving = moving;
      playerTracker.sprinting = movementInput.sprint && moving;
      if (moving) {
        getAudioEngine().footstep(playerTracker.surface, movementInput.sprint);
      }
    } else {
      body.velocity.x = 0;
      body.velocity.z = 0;
      playerTracker.moving = false;
    }

    world.step(1 / 60, delta, 3);

    // Falling out of the world (shouldn't happen, but a stuck visitor is a dead
    // site) returns the player to spawn.
    if (body.position.y < -8) {
      body.position.set(SPAWN.x, EYE_HEIGHT, SPAWN.z);
      body.velocity.setZero();
    }

    camera.position.set(
      body.position.x,
      body.position.y + (EYE_HEIGHT - PLAYER_RADIUS),
      body.position.z,
    );

    playerTracker.x = body.position.x;
    playerTracker.z = body.position.z;
    playerTracker.heading = euler.current.y;

    // Surface type drives footstep timbre.
    const onDock = body.position.z < WATER_EDGE_Z + 1.5;
    const onPlaza = Math.hypot(body.position.x, body.position.z) < 16;
    playerTracker.surface = onDock ? 'wood' : onPlaza ? 'plaza' : 'asphalt';

    // A gentle head bob while walking sells the first person.
    if (!isMobile && playerTracker.moving) {
      const bob = Math.sin(performance.now() * (playerTracker.sprinting ? 0.014 : 0.009)) * 0.035;
      camera.position.y += bob;
    }
  });

  return null;
}
