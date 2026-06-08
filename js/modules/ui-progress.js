/**
 * ui-progress.js — شريط التقدم في الـ sidebar
 */
import { StateManager } from '../core/state-manager.js';
import { CONFIG }       from '../core/config.js';
import { $, setText }   from '../utils/dom-utils.js';
import { i18n }         from './i18n.js';

export function updateProgress() {
  const s       = StateManager.get();
  const visited = new Set(s.completedPages).size;
  const pct     = Math.round((visited / CONFIG.MAX_PAGES) * 100);

  const fill  = $('progress-fill');
  const pctEl = $('progress-pct');
  if (fill)  fill.style.width  = pct + '%';
  if (pctEl) pctEl.textContent = pct + '٪';
}
