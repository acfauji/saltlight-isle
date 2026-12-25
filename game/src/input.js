// Keyboard and pointer input: held keys for movement, and edge-triggered presses consumed once
// per frame so an interaction never fires twice for one tap.
export const KEY = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  interact: ['KeyE', 'Enter', 'Space'],
  map: ['KeyM', 'Tab'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pause: ['Escape', 'KeyP'],
};

export function createInput(target) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, down: false };
  let wheel = 0;

  const onDown = (event) => {
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
    if (['Space', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  };
  const onUp = (event) => held.delete(event.code);
  const onBlur = () => held.clear();
  const onWheel = (event) => {
    wheel += event.deltaY;
    event.preventDefault();
  };
  const onPointer = (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.down = event.type === 'pointerdown';
  };

  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  target.addEventListener('blur', onBlur);
  target.addEventListener('pointermove', onPointer);
  target.addEventListener('pointerdown', onPointer);
  target.addEventListener('pointerup', onPointer);
  target.addEventListener('wheel', onWheel, { passive: false });

  const anyHeld = (codes) => codes.some((c) => held.has(c));

  return {
    /** -1, 0 or 1 on each axis, from the held movement keys. */
    axisX: () => (anyHeld(KEY.left) ? -1 : 0) + (anyHeld(KEY.right) ? 1 : 0),
    axisY: () => (anyHeld(KEY.up) ? -1 : 0) + (anyHeld(KEY.down) ? 1 : 0),
    sprinting: () => anyHeld(KEY.sprint),
    /** True once per press, then forgotten until the key is released and pressed again. */
    consume(action) {
      const hit = KEY[action].find((c) => pressed.has(c));
      if (hit === undefined) return false;
      for (const c of KEY[action]) pressed.delete(c);
      return true;
    },
    pointer: () => pointer,
    /** Wheel movement since the last call, in pixels; positive is a zoom out. */
    takeWheel() {
      const taken = wheel;
      wheel = 0;
      return taken;
    },
    /** Forget presses at the end of a frame so stale taps never leak into the next one. */
    endFrame: () => pressed.clear(),
  };
}
