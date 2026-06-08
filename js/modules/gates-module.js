/**
 * gates-module.js — أبواب التطوير الشخصي v9.0
 * ⚠️ مُعاد كتابته بالكامل بدون innerHTML لمنع XSS
 * ✅ أسماء الأبواب مُحدَّثة حسب الطلب
 */
import { StateManager } from '../core/state-manager.js';
import { EventBus }     from '../core/event-bus.js';
import { EVENTS }       from '../core/config.js';
import { i18n }         from './i18n.js';
import { el, $, empty } from '../utils/dom-utils.js';

const MAIN_GATES = [
  {
    id: 'body',
    icon: '🏃',
    color: 'green',
    title: 'باب رياضة',
    desc: 'التمارين والنشاط البدني',
    ph: 'ماذا ستتمرن اليوم؟'
  },
  {
    id: 'mind',
    icon: '🧠',
    color: 'blue',
    title: 'باب عقل',
    desc: 'القراءة، التعلم، التأمل',
    ph: 'ماذا ستقرأ أو تتعلم اليوم؟'
  },
  {
    id: 'soul',
    icon: '🤝',
    color: 'teal',
    title: 'باب الصداقة',
    desc: 'التواصل الاجتماعي والعلاقات',
    ph: 'مع من ستتواصل اليوم؟'
  },
  {
    id: 'spirit',
    icon: '🌟',
    color: 'gold',
    title: 'باب الأعظم',
    desc: 'العبادات والروحانيات',
    ph: 'كيف ستتقرب إلى الله اليوم؟'
  },
];

/** بناء سجل النشاط — DOM فقط */
function _buildLogDOM(log) {
  if (!log?.length) {
    const p = el('p', { className: 'gate-log-empty' });
    p.textContent = i18n.t('gate_log_empty');
    return p;
  }
  const list = el('div', { className: 'gate-log-list' });
  [...log].reverse().slice(0, 10).forEach(entry => {
    const item = el('div', { className: 'gate-log-item' });
    const date = el('span', { className: 'gate-log-date' });
    date.textContent = entry.date;
    const p = el('p', { className: 'gate-log-text' });
    p.textContent = entry.text;
    item.append(date, p);
    list.appendChild(item);
  });
  return list;
}

/** بناء بطاقة باب — DOM فقط، بدون innerHTML */
function _buildGateCard(gate, isCustom = false) {
  const s    = StateManager.get();
  const data = isCustom
    ? (s.gates.custom.find(g => g.id === gate.id) || { note: '', log: [] })
    : (s.gates[gate.id] || { note: '', log: [] });

  const title = isCustom ? gate.title : gate.title;
  const desc  = isCustom ? gate.desc  : gate.desc;
  const ph    = isCustom ? i18n.t('gate_body_placeholder') : gate.ph;

  // Header
  const iconWrap = el('div', { className: `gate-icon-wrap gate-icon-${gate.color}` });
  const iconSpan = el('span', { className: 'gate-icon' });
  iconSpan.textContent = gate.icon;
  iconWrap.appendChild(iconSpan);

  const gateInfo  = el('div', { className: 'gate-info' });
  const titleEl   = el('h3', { className: 'gate-title' });
  titleEl.textContent = title;
  const descEl    = el('p', { className: 'gate-desc' });
  descEl.textContent = desc;
  gateInfo.append(titleEl, descEl);

  const header = el('div', { className: 'gate-header' });
  header.append(iconWrap, gateInfo);

  // Textarea
  const textarea = el('textarea', {
    className:  'gate-textarea form-textarea',
    rows:       '3',
    dataset:    { gateNote: gate.id },
  });
  textarea.setAttribute('placeholder', ph);
  textarea.textContent = data.note || '';

  // Buttons
  const saveBtn = el('button', { className: 'btn btn-gate-save', dataset: { gateSave: gate.id } });
  const savIcon = el('span'); savIcon.textContent = '💾';
  const savTxt  = el('span'); savTxt.textContent  = 'حفظ';                   // ✅ تغيير إلى العربية
  saveBtn.append(savIcon, savTxt);

  const logToggle = el('button', { className: 'gate-log-toggle', dataset: { gateLogToggle: gate.id } });
  const logIcon   = el('span'); logIcon.textContent = '📋';
  const logTxt    = el('span'); logTxt.textContent  = `سجل (${data.log?.length || 0})`; // ✅ تغيير إلى العربية
  logToggle.append(logIcon, logTxt);

  const actions = el('div', { className: 'gate-actions' });
  actions.append(saveBtn, logToggle);

  // Log container
  const logContainer = el('div', { className: 'gate-log', id: `gate-log-${gate.id}` });
  logContainer.style.display = 'none';
  logContainer.appendChild(_buildLogDOM(data.log || []));

  const body = el('div', { className: 'gate-body' });
  body.append(textarea, actions, logContainer);

  // Card
  const card = el('div', { className: `gate-card gate-${gate.color}`, dataset: { gateId: gate.id } });
  card.append(header, body);

  // زر الحذف للأبواب المخصصة
  if (isCustom) {
    const removeBtn = el('button', {
      className: 'gate-remove',
      dataset: { gateRemove: gate.id },
      title: 'حذف الباب',
    });
    removeBtn.textContent = '✕';
    card.appendChild(removeBtn);
  }

  return card;
}

/** حفظ ملاحظة باب */
function _saveGateNote(gateId, text) {
  const s   = StateManager.get();
  const today = new Date().toLocaleDateString('ar-EG', {
    year: 'numeric', month: 'short', day: 'numeric',
  });

  if (!s.gates) s.gates = {};
  const customIdx = s.gates.custom?.findIndex(g => g.id === gateId);
  const isCustom  = customIdx !== undefined && customIdx >= 0;

  if (isCustom) {
    const entry = s.gates.custom[customIdx];
    entry.note = text;
    if (!entry.log) entry.log = [];
    if (text.trim()) entry.log.push({ date: today, text: text.trim() });
  } else {
    if (!s.gates[gateId]) s.gates[gateId] = { note: '', log: [] };
    s.gates[gateId].note = text;
    if (!s.gates[gateId].log) s.gates[gateId].log = [];
    if (text.trim()) s.gates[gateId].log.push({ date: today, text: text.trim() });
  }

  StateManager.touch();
  StateManager.flush();
  EventBus.emit(EVENTS.TOAST, i18n.t('gate_note_saved'));
  EventBus.emit(EVENTS.XP_ADDED, 5);

  // تحديث عداد السجلات (DOM آمن)
  const toggleBtn = document.querySelector(`[data-gate-log-toggle="${gateId}"]`);
  if (toggleBtn) {
    const logData = isCustom ? s.gates.custom[customIdx].log : s.gates[gateId].log;
    empty(toggleBtn);
    const ic = el('span'); ic.textContent = '📋';
    const tx = el('span'); tx.textContent = `سجل (${logData.length})`;     // ✅ تغيير إلى العربية
    toggleBtn.append(ic, tx);
  }

  // تحديث محتوى السجل (DOM آمن)
  const logEl = $(`gate-log-${gateId}`);
  if (logEl) {
    const logData = isCustom ? s.gates.custom[customIdx].log : s.gates[gateId].log;
    empty(logEl);
    logEl.appendChild(_buildLogDOM(logData));
  }
}

/** إضافة باب مخصص */
function _addCustomGate() {
  const titleInput = document.getElementById('custom-gate-title');
  const descInput  = document.getElementById('custom-gate-desc');
  if (!titleInput || !descInput) return;
  const title = titleInput.value.trim();
  const desc  = descInput.value.trim();
  if (!title) return;

  const s = StateManager.get();
  if (!s.gates) s.gates = {};
  if (!s.gates.custom) s.gates.custom = [];

  const icons = ['⭐', '💡', '🎯', '🌿', '🔥', '💪', '🎨', '📝'];
  s.gates.custom.push({
    id:    'custom_' + Date.now(),
    title, desc,
    icon:  icons[s.gates.custom.length % icons.length],
    note:  '',
    log:   [],
  });
  StateManager.touch();
  StateManager.flush();
  buildGates();
  const addForm = document.getElementById('custom-gate-form');
  if (addForm) addForm.style.display = 'none';
  titleInput.value = '';
  descInput.value  = '';
}

/** بناء قسم الأبواب */
export function buildGates() {
  const container = document.getElementById('gates-container');
  if (!container) return;
  const s    = StateManager.get();
  const frag = document.createDocumentFragment();
  MAIN_GATES.forEach(gate => frag.appendChild(_buildGateCard(gate, false)));
  (s.gates?.custom || []).forEach(cg =>
    frag.appendChild(_buildGateCard({ id: cg.id, icon: cg.icon, color: 'purple', title: cg.title, desc: cg.desc }, true))
  );
  empty(container);
  container.appendChild(frag);
  container.addEventListener('click', _handleGateClick);
}

function _handleGateClick(e) {
  const saveBtn   = e.target.closest('[data-gate-save]');
  const logToggle = e.target.closest('[data-gate-log-toggle]');
  const removeBtn = e.target.closest('[data-gate-remove]');

  if (saveBtn) {
    const id       = saveBtn.dataset.gateSave;
    const textarea = document.querySelector(`[data-gate-note="${id}"]`);
    if (textarea) _saveGateNote(id, textarea.value);
    return;
  }
  if (logToggle) {
    const id  = logToggle.dataset.gateLogToggle;
    const log = $(`gate-log-${id}`);
    if (log) log.style.display = log.style.display === 'none' ? 'block' : 'none';
    return;
  }
  if (removeBtn) {
    const id = removeBtn.dataset.gateRemove;
    const s  = StateManager.get();
    s.gates.custom = (s.gates.custom || []).filter(g => g.id !== id);
    StateManager.touch();
    StateManager.flush();
    buildGates();
  }
}

export function initCustomGateForm() {
  document.getElementById('btn-add-gate')?.addEventListener('click', () => {
    const form = document.getElementById('custom-gate-form');
    if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('btn-save-custom-gate')?.addEventListener('click', _addCustomGate);
  document.getElementById('btn-cancel-gate')?.addEventListener('click', () => {
    const form = document.getElementById('custom-gate-form');
    if (form) form.style.display = 'none';
  });
}
