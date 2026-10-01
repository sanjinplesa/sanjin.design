const wordmark = document.querySelector('.wordmark');
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
let frame = 0;
let pointerX = 0;
let pointerY = 0;

// Move only the faint surface reflection. The lettering itself stays still.
function updateReflection() {
  frame = 0;
  if (!motion.matches) return;
  const bounds = wordmark.getBoundingClientRect();
  const x = Math.max(0, Math.min(100, (pointerX - bounds.left) / bounds.width * 100));
  const y = Math.max(0, Math.min(100, (pointerY - bounds.top) / bounds.height * 100));
  wordmark.style.setProperty('--light-x', `${x}%`);
  wordmark.style.setProperty('--light-y', `${y}%`);
}

function resetReflection() {
  cancelAnimationFrame(frame);
  frame = 0;
  wordmark.style.removeProperty('--light-x');
  wordmark.style.removeProperty('--light-y');
}

wordmark.addEventListener('pointermove', (event) => {
  if (!motion.matches) return;
  pointerX = event.clientX;
  pointerY = event.clientY;
  if (!frame) frame = requestAnimationFrame(updateReflection);
});
wordmark.addEventListener('pointerleave', resetReflection);
motion.addEventListener('change', resetReflection);
