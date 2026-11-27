// Keyboard + mouse input for Turkey Run. Tracks held keys, edge-triggered
// presses (dash, pause, restart, mute), and the mouse position / clicks used
// to peck at corn. Nothing here knows about the game rules.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    anyKey: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'dash',
    ShiftLeft: 'sneak', ShiftRight: 'sneak',
    KeyP: 'pause',
    KeyR: 'restart',
    KeyM: 'mute',
    Enter: 'confirm',
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right', 'dash'].includes(action)) event.preventDefault();
    if (!event.repeat) input.pressed.add(action);
    input.keys.add(action);
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input.keys.delete(action);
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPos(event);
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
    input.anyKey = true;
  });

  input.moveVector = function moveVector() {
    let x = 0, y = 0;
    if (input.keys.has('left')) x -= 1;
    if (input.keys.has('right')) x += 1;
    if (input.keys.has('up')) y -= 1;
    if (input.keys.has('down')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  };

  input.consume = function consume(action) {
    if (input.pressed.has(action)) { input.pressed.delete(action); return true; }
    return false;
  };
  input.consumeClick = function consumeClick() {
    if (input.mouse.clicked) { input.mouse.clicked = false; return true; }
    return false;
  };
  input.endFrame = function endFrame() {
    input.pressed.clear();
    input.mouse.clicked = false;
  };
  return input;
}
