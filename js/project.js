/* Project pages: only the dots need JavaScript. */
import { createCrowd } from './crowd.js?v=60';

const start = async () => {
  try { await document.fonts.load('700 100px Display'); } catch { /* fallback face is fine */ }
  const stages = [...document.querySelectorAll('[data-shape]')];
  if (!stages.length) return;
  const crowd = createCrowd(document.getElementById('crowd'));
  const css = getComputedStyle(document.documentElement);
  crowd.setColors(css.getPropertyValue('--dot').trim(), css.getPropertyValue('--spark').trim());
  crowd.setStages(stages);
};
requestAnimationFrame(() => setTimeout(start));
