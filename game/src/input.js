// NOVA SALVAGE — keyboard + mouse input. One object owns every device:
// the simulation reads a plain snapshot each tick, so keyboard and mouse
// steer the same ship in the same frame.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    mousePressed: false,
    usingMouse: false,
  };

  const GAME_KEYS = new Set([
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'KeyA', 'KeyD', 'KeyW', 'KeyS',
    'Space', 'KeyP', 'Enter',
  ]);

  function onKeyDown(e) {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(e.code);
      input.pressed.add(e.code);
    }
  }

  function onKeyUp(e) {
    input.keys.delete(e.code);
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.usingMouse = true;
  }

  function onMouseDown(e) {
    if (e.button === 0) {
      input.mouseDown = true;
      input.mousePressed = true;
      onMouseMove(e);
    }
  }

  function onMouseUp(e) {
    if (e.button === 0) input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}

/** Plain per-tick snapshot the simulation consumes. */
export function readInput(input) {
  const left = input.keys.has('ArrowLeft') || input.keys.has('KeyA');
  const right = input.keys.has('ArrowRight') || input.keys.has('KeyD');
  const fire = input.keys.has('Space') || input.mouseDown;
  const snapshot = {
    left,
    right,
    fire,
    mouseX: input.usingMouse ? input.mouseX : null,
    pausePressed: input.pressed.has('KeyP'),
    restartPressed:
      input.pressed.has('Space') ||
      input.pressed.has('Enter') ||
      input.mousePressed,
    anyPressed: input.pressed.size > 0 || input.mousePressed,
  };
  input.pressed.clear();
  input.mousePressed = false;
  return snapshot;
}
