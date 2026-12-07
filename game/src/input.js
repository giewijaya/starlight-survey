// Starlight Survey — input: the keyboard state, the mouse, and the clicks the game
// consumes once. Flight keys are WASD and the arrows; Scan is E or Space; the mouse
// picks nav targets and presses the on-screen buttons.

export function createInput(canvas) {
  const keys = new Set();
  const clicks = [];
  const mouse = { x: 0, y: 0, inside: false };
  let wheel = 0;

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('click', (event) => {
    clicks.push(toGame(event));
  });
  canvas.addEventListener('wheel', (event) => {
    wheel += Math.sign(event.deltaY);
  }, { passive: true });

  return {
    mouse,
    /** The flight vector the held keys ask for, each axis -1, 0 or 1. */
    drive() {
      const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      return { x, y, boost: keys.has('ShiftLeft') || keys.has('ShiftRight') };
    },
    down: (code) => keys.has(code),
    /** Take (and clear) the clicks since the last call. */
    takeClicks() {
      const taken = clicks.slice();
      clicks.length = 0;
      return taken;
    },
    takeWheel() {
      const w = wheel;
      wheel = 0;
      return w;
    },
  };
}
