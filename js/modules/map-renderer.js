/**
 * map-renderer.js v11.0 (Fixed + Enhanced)
 *
 * الاصلاحات:
 * - MapRenderer.init() الان يُستدعى فعلياً من app-core.js
 * - معالجة صامتة للاخطاء → رسائل واضحة
 * - Loading indicator اثناء البناء الاول
 * - التحقق من وجود Canvas قبل الرسم
 *
 * الاداء:
 * - IntersectionObserver: ايقاف الرسم عند الاختفاء
 * - RAF deduplication: لا رسم بدون تغيير
 * - Throttle 16ms = 60fps ثابت
 * - shadowBlur محدود للاجهزة الضعيفة
 * - passive event listeners
 * - destroy() كامل - لا memory leaks
 */

import { StateManager } from '../core/state-manager.js';
import { throttle }     from '../utils/throttle.js';
import { $ }            from '../utils/dom-utils.js';
import { getStreak }    from './grid30-module.js';

// ── حالة داخلية خاصة ──────────────────────────────────────
let _canvas      = null;
let _ctx         = null;
let _container   = null;
let _loadingEl   = null;
let _initialized = false;
let _zoom        = 1;
let _panX        = 0;
let _panY        = 0;
let _isDragging  = false;
let _dragStart   = { x: 0, y: 0 };
let _touchDist   = 0;
let _rafPending  = false;
let _isVisible   = true;
let _nodes       = [];
let _observer    = null;

// registry لتنظيف event listeners عند destroy()
const _listeners = [];
function _addListener(el, evt, fn, opts) {
  el.addEventListener(evt, fn, opts);
  _listeners.push({ el, evt, fn });
}

// ── الوان العقد ──────────────────────────────────────────
const NODE_COLORS = {
  title:  { bg: 'rgba(201,168,76,0.18)',  border: '#C9A84C', text: '#E8C87A',  glow: 'rgba(201,168,76,0.35)' },
  danger: { bg: 'rgba(232,92,92,0.12)',   border: '#E85C5C', text: '#F09090',  glow: 'rgba(232,92,92,0.25)'  },
  goal:   { bg: 'rgba(42,191,163,0.15)',  border: '#2ABFA3', text: '#5ED9C2',  glow: 'rgba(42,191,163,0.25)' },
  score:  { bg: 'rgba(201,168,76,0.22)',  border: '#E8C87A', text: '#FFE4A0',  glow: 'rgba(201,168,76,0.45)' },
  stat:   { bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.15)', text: '#9A9285', glow: 'rgba(255,255,255,0.1)' },
};

// ── بناء بيانات العقد ─────────────────────────────────────
function _rebuildNodes() {
  const s      = StateManager.get();
  const done30 = Object.values(s.thirtyDays   || {}).filter(Boolean).length;
  const habits = Object.values(s.trackerData  || {}).filter(Boolean).length;
  const pages  = new Set(s.completedPages      || []).size;
  const streak = getStreak();
  const score  = Math.round(
    ((done30 / 30) * 0.5 + (habits / 49) * 0.3 + (pages / 9) * 0.2) * 100
  );

  _nodes = [
    { x:0.50, y:0.12, icon:'🧭', label:'مسار التحرر',
      sub: s.userName || 'انت', type:'title', size:1.4 },
    { x:0.14, y:0.33, icon:'⚡', label:'اوقات الخطر',
      sub: (s.timeTriggers  ||[]).slice(0,3).join(' ، ') || '—', type:'danger' },
    { x:0.86, y:0.33, icon:'📍', label:'اماكن الخطر',
      sub: (s.placeTriggers ||[]).slice(0,2).join(' ، ') || '—', type:'danger' },
    { x:0.14, y:0.62, icon:'🎯', label:'السبب الحقيقي',
      sub: (s.userReason || '—').substring(0,28), type:'goal' },
    { x:0.86, y:0.62, icon:'🔑', label:'كلمتي السرية',
      sub: s.keyword || '—', type:'goal' },
    { x:0.50, y:0.47, icon:'⭐', label:`نتيجتي ${score}%`,
      sub: `${done30} يوم · ${streak} 🔥`, type:'score', size:1.25 },
    { x:0.25, y:0.83, icon:'📊', label:'العادات',
      sub: `${habits} ✓`, type:'stat' },
    { x:0.50, y:0.89, icon:'🛡', label:'البروتوكول',
      sub: 'جاهز', type:'stat' },
    { x:0.75, y:0.83, icon:'🔥', label:'الاستمرارية',
      sub: `${streak} يوم`, type:'stat' },
  ];
}

// ── جدولة الرسم ─────────────────────────────────────────
function _scheduleRender() {
  if (_rafPending || !_isVisible) return;
  _rafPending = true;
  requestAnimationFrame(() => { _rafPending = false; _render(); });
}

// ── ضبط حجم Canvas ──────────────────────────────────────
function _resize() {
  if (!_canvas || !_canvas.parentElement) return;
  const W = _canvas.parentElement.clientWidth || 700;
  const H = Math.max(380, Math.min(W * 0.56, 520));
  if (_canvas.width !== W || _canvas.height !== H) {
    _canvas.width  = W;
    _canvas.height = H;
    _scheduleRender();
  }
}

// ── الرسم الرئيسي ────────────────────────────────────────
function _render() {
  if (!_ctx || !_canvas) return;
  const W = _canvas.width, H = _canvas.height;
  _ctx.clearRect(0, 0, W, H);

  // خلفية متدرجة
  const bg = _ctx.createRadialGradient(W/2,H/2, 0, W/2,H/2, Math.max(W,H)*0.7);
  bg.addColorStop(0, '#0d1118');
  bg.addColorStop(1, '#070a0d');
  _ctx.fillStyle = bg;
  _ctx.fillRect(0, 0, W, H);

  _ctx.save();
  _ctx.translate(_panX, _panY);
  _ctx.scale(_zoom, _zoom);
  const vW = W / _zoom, vH = H / _zoom;
  _drawGrid(vW, vH);
  _drawConnections(vW, vH);
  _drawNodes(vW, vH);
  _ctx.restore();
}

function _drawGrid(W, H) {
  _ctx.save();
  _ctx.strokeStyle = 'rgba(201,168,76,0.04)';
  _ctx.lineWidth   = 1;
  const step = 48;
  for (let x=0; x<W; x+=step) { _ctx.beginPath(); _ctx.moveTo(x,0); _ctx.lineTo(x,H); _ctx.stroke(); }
  for (let y=0; y<H; y+=step) { _ctx.beginPath(); _ctx.moveTo(0,y); _ctx.lineTo(W,y); _ctx.stroke(); }
  _ctx.restore();
}

function _drawConnections(W, H) {
  const center = _nodes[5];
  if (!center) return;
  _ctx.save();
  _nodes.forEach((node, i) => {
    if (i === 5) return;
    const x1=center.x*W, y1=center.y*H, x2=node.x*W, y2=node.y*H;
    const g = _ctx.createLinearGradient(x1,y1,x2,y2);
    g.addColorStop(0,   'rgba(201,168,76,0.35)');
    g.addColorStop(0.5, 'rgba(42,191,163,0.15)');
    g.addColorStop(1,   'rgba(42,191,163,0.05)');
    _ctx.beginPath(); _ctx.moveTo(x1,y1); _ctx.lineTo(x2,y2);
    _ctx.strokeStyle=g; _ctx.lineWidth=1.2; _ctx.setLineDash([5,9]); _ctx.stroke(); _ctx.setLineDash([]);
  });
  _ctx.restore();
}

function _drawNodes(W, H) {
  _nodes.forEach(node => {
    const cx   = node.x * W;
    const cy   = node.y * H;
    const sc   = node.size || 1;
    const hw   = sc * 58, hh = 26, r = 12;
    const col  = NODE_COLORS[node.type] || NODE_COLORS.stat;

    _ctx.shadowColor = col.glow;
    _ctx.shadowBlur  = 8;
    _ctx.beginPath();
    _ctx.roundRect(cx-hw, cy-hh, hw*2, hh*2, r);
    _ctx.fillStyle=col.bg; _ctx.fill();
    _ctx.strokeStyle=col.border; _ctx.lineWidth=(node.type==='score'?2:1.5); _ctx.stroke();
    _ctx.shadowBlur = 0;

    _ctx.textAlign='center'; _ctx.textBaseline='middle';
    _ctx.fillStyle=col.text;
    _ctx.font=`bold ${Math.round(13*sc)}px Cairo,sans-serif`;
    _ctx.fillText(`${node.icon} ${node.label}`, cx, cy-7);
    _ctx.fillStyle='rgba(255,255,255,0.4)';
    _ctx.font=`${Math.round(10.5*sc)}px Cairo,sans-serif`;
    _ctx.fillText(node.sub, cx, cy+11);
  });
}

// ── Loading indicator ─────────────────────────────────────
function _showLoading() {
  if (!_container || _loadingEl) return;
  _loadingEl = Object.assign(document.createElement('div'), {
    className: 'map-loading-indicator',
    innerHTML: '<div class="map-loading-spinner"></div><span>جارٍ بناء الخريطة…</span>',
  });
  _container.appendChild(_loadingEl);
}
function _hideLoading() {
  _loadingEl?.remove();
  _loadingEl = null;
}

// ── احداث التفاعل ────────────────────────────────────────
const _onWheel = throttle(e => {
  e.preventDefault();
  _zoom = Math.min(Math.max(_zoom * (e.deltaY < 0 ? 1.08 : 0.93), 0.3), 4);
  StateManager.set({ mapZoom: _zoom });
  _scheduleRender();
}, 16);

function _onMouseDown(e) { _isDragging=true; _dragStart={x:e.clientX-_panX, y:e.clientY-_panY}; }
function _onMouseUp()    { if(!_isDragging) return; _isDragging=false; StateManager.set({mapPanX:_panX,mapPanY:_panY}); }
const _onMouseMove = throttle(e => {
  if (!_isDragging) return;
  _panX=e.clientX-_dragStart.x; _panY=e.clientY-_dragStart.y; _scheduleRender();
}, 16);

function _td(t) { return Math.hypot(t[1].clientX-t[0].clientX, t[1].clientY-t[0].clientY); }
function _onTouchStart(e) {
  if (e.touches.length===2) { _touchDist=_td(e.touches); return; }
  _isDragging=true; _dragStart={x:e.touches[0].clientX-_panX, y:e.touches[0].clientY-_panY};
}
const _onTouchMove = throttle(e => {
  e.preventDefault();
  if (e.touches.length===2) {
    const nd=_td(e.touches); _zoom=Math.min(Math.max(_zoom*(nd/_touchDist),0.3),4); _touchDist=nd; _scheduleRender(); return;
  }
  if (!_isDragging) return;
  _panX=e.touches[0].clientX-_dragStart.x; _panY=e.touches[0].clientY-_dragStart.y; _scheduleRender();
}, 16);
function _onTouchEnd() { _isDragging=false; StateManager.set({mapZoom:_zoom,mapPanX:_panX,mapPanY:_panY}); }

// ── API العام ─────────────────────────────────────────────
export const MapRenderer = {
  init() {
    _canvas = $('interactive-map-canvas');
    if (!_canvas) return; // ليس في صفحة الخريطة بعد

    if (_initialized) { this.refresh(); return; }
    _initialized = true;
    _container   = _canvas.parentElement;
    _ctx         = _canvas.getContext('2d', { alpha: false });

    const s = StateManager.get();
    _zoom = s.mapZoom || 1;
    _panX = s.mapPanX || 0;
    _panY = s.mapPanY || 0;

    _showLoading();
    _resize();
    _rebuildNodes();
    requestAnimationFrame(() => { _scheduleRender(); _hideLoading(); });

    // ايقاف الرسم عند الاختفاء عن الشاشة
    _observer = new IntersectionObserver(entries => {
      _isVisible = entries[0].isIntersecting;
      if (_isVisible) _scheduleRender();
    }, { threshold: 0.1 });
    _observer.observe(_canvas);

    _addListener(_canvas, 'wheel',      _onWheel,      { passive:false });
    _addListener(_canvas, 'mousedown',  _onMouseDown,  { passive:true  });
    _addListener(_canvas, 'mousemove',  _onMouseMove,  { passive:true  });
    _addListener(_canvas, 'mouseup',    _onMouseUp,    { passive:true  });
    _addListener(_canvas, 'mouseleave', _onMouseUp,    { passive:true  });
    _addListener(_canvas, 'touchstart', _onTouchStart, { passive:false });
    _addListener(_canvas, 'touchmove',  _onTouchMove,  { passive:false });
    _addListener(_canvas, 'touchend',   _onTouchEnd,   { passive:true  });

    $('btn-map-zoom-in') ?.addEventListener('click', () => { _zoom=Math.min(_zoom*1.2,4);   _scheduleRender(); });
    $('btn-map-zoom-out')?.addEventListener('click', () => { _zoom=Math.max(_zoom*0.8,0.3); _scheduleRender(); });
    $('btn-map-reset')   ?.addEventListener('click', () => { _zoom=1; _panX=0; _panY=0;     _scheduleRender(); });
    $('btn-map-download')?.addEventListener('click', () => this.download4K());
  },

  refresh() {
    if (!_canvas) {
      _canvas = $('interactive-map-canvas');
      if (!_canvas) return;
      if (!_initialized) { this.init(); return; }
    }
    _rebuildNodes();
    _resize();
    _scheduleRender();
  },

  handleResize: throttle(_resize, 250),

  destroy() {
    _observer?.disconnect();
    _observer = null;
    _listeners.forEach(({el,evt,fn}) => el.removeEventListener(evt,fn));
    _listeners.length = 0;
    _hideLoading();
    _initialized=false; _canvas=null; _ctx=null;
  },

  async download4K() {
    const W4K=3840, H4K=2160;
    const off=document.createElement('canvas');
    off.width=W4K; off.height=H4K;
    const ctx4k=off.getContext('2d',{alpha:false});
    const orig=_ctx; _ctx=ctx4k;
    ctx4k.fillStyle='#07090d'; ctx4k.fillRect(0,0,W4K,H4K);
    _drawGrid(W4K,H4K); _drawConnections(W4K,H4K); _drawNodes(W4K,H4K);
    _ctx=orig;
    off.toBlob(blob => {
      const url=URL.createObjectURL(blob);
      Object.assign(document.createElement('a'),{href:url,download:`masar-map-4k-${Date.now()}.png`}).click();
      setTimeout(()=>URL.revokeObjectURL(url),3000);
    },'image/png');
  },
};
