'use client';

/**
 * Movement input.
 *
 * A single mutable input object rather than React state: the render loop reads
 * it 60 times a second and nothing in the tree needs to re-render when a key
 * goes down. Both input sources write here — the keyboard listener installed by
 * `useKeyboardControls`, and the mobile joystick in `MobileControls`.
 */

import { useEffect } from 'react';

export interface MovementInput {
  forward: number;
  right: number;
  sprint: boolean;
  /** Set by the joystick; keyboard input is normalised to 1. */
  analog: boolean;
  /** Rising-edge flag consumed by the entry system. */
  interact: boolean;
}

export const movementInput: MovementInput = {
  forward: 0,
  right: 0,
  sprint: false,
  analog: false,
  interact: false,
};

const FORWARD_KEYS = new Set(['KeyW', 'ArrowUp']);
const BACKWARD_KEYS = new Set(['KeyS', 'ArrowDown']);
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);

export function useKeyboardControls(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const pressed = new Set<string>();

    const recompute = () => {
      let forward = 0;
      let right = 0;
      pressed.forEach((code) => {
        if (FORWARD_KEYS.has(code)) forward += 1;
        if (BACKWARD_KEYS.has(code)) forward -= 1;
        if (RIGHT_KEYS.has(code)) right += 1;
        if (LEFT_KEYS.has(code)) right -= 1;
      });
      movementInput.forward = Math.max(-1, Math.min(1, forward));
      movementInput.right = Math.max(-1, Math.min(1, right));
      movementInput.analog = false;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      // Never hijack typing in the contact form.
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
        movementInput.sprint = true;
      }
      if (event.code === 'KeyE' || event.code === 'Space') {
        movementInput.interact = true;
      }
      if (
        FORWARD_KEYS.has(event.code) ||
        BACKWARD_KEYS.has(event.code) ||
        LEFT_KEYS.has(event.code) ||
        RIGHT_KEYS.has(event.code)
      ) {
        event.preventDefault();
        pressed.add(event.code);
        recompute();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
        movementInput.sprint = false;
      }
      if (pressed.delete(event.code)) recompute();
    };

    // Losing focus mid-stride would otherwise leave the player walking forever.
    const onBlur = () => {
      pressed.clear();
      movementInput.forward = 0;
      movementInput.right = 0;
      movementInput.sprint = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      onBlur();
    };
  }, [enabled]);
}

/** Consumes the interact edge, returning true at most once per press. */
export function consumeInteract(): boolean {
  if (!movementInput.interact) return false;
  movementInput.interact = false;
  return true;
}
