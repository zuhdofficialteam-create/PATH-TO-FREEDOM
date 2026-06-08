/**
 * blog-module.js — المدونة الشخصية + المتابعة اليومية v9.0
 * ⚠️ لا innerHTML مع بيانات المستخدم — نستخدم createElement فقط
 */
import { StateManager } from '../core/state-manager.js';
import { EventBus }     from '../core/event-bus.js';
import { EVENTS }       from '../core/config.js';
import { i18n }         from './i18n.js';
import { $, el, empty } from '../utils/dom-utils.js';

function _todayStr() {
  return new Date().toLocaleDateString('ar-EG', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}
function _todayKey() { return new Date().toISOString().split('T')[0]; }

export function saveBlogEntry(text) {
  if (!text?.trim()) return;
  const s = StateManager.get();
  if (!s.blogEntries) s.blogEntries = [];
  s.blogEntries.unshift({ id: Date.now(), date: _todayStr(), key: _todayKey(), text: text.trim() });
  if (s.blogEntries.length > 50) s.blogEntries.splice(50);
  StateManager.touch(); StateManager.flush();
  EventBus.emit(EVENTS.TOAST, i18n.t('blog_saved'));
  EventBus.emit(EVENTS.XP_ADDED, 10);
}

export function saveDailyFollowUp(text) {
  if (!text?.trim()) return;
  const s = StateManager.get();
  if (!s.dailyFollowUp) s.dailyFollowUp = {};
  s.dailyFollowUp[_todayKey()] = { date: _todayStr(), text: text.trim() };
  StateManager.touch(); StateManager.flush();
  EventBus.emit(EVENTS.TOAST, i18n.t('daily_saved'));
  EventBus.emit(EVENTS.XP_ADDED, 5);
}

/** بناء بطاقة تدوينة — DOM آمن بدون innerHTML */
function _buildBlogCard(entry) {
  const div  = el('div', { className: 'blog-entry' });
  const date = el('div', { className: 'blog-entry-date' });
  date.textContent = entry.date;
  const p = el('p', { className: 'blog-entry-text' });
  String(entry.text).split('\n').forEach((line, idx, arr) => {
    p.appendChild(document.createTextNode(line));
    if (idx < arr.length - 1) p.appendChild(document.createElement('br'));
  });
  div.append(date, p);
  return div;
}

function _buildDailyCard(entry) {
  const div  = el('div', { className: 'daily-entry' });
  const date = el('div', { className: 'daily-entry-date' });
  date.textContent = entry.date;
  const p = el('p', { className: 'daily-entry-text' });
  p.textContent = entry.text;
  div.append(date, p);
  return div;
}

export function renderBlog(containerId) {
  const container = $(containerId);
  if (!container) return;
  const entries = StateManager.get().blogEntries || [];
  empty(container);
  if (entries.length === 0) {
    const p = el('p', { className: 'blog-empty' });
    p.textContent = i18n.t('profile_blog_empty');
    container.appendChild(p);
    return;
  }
  const frag = document.createDocumentFragment();
  entries.slice(0, 20).forEach(e => frag.appendChild(_buildBlogCard(e)));
  container.appendChild(frag);
}

export function renderDailyFollowUp(containerId) {
  const container = $(containerId);
  if (!container) return;
  const entries = Object.entries(StateManager.get().dailyFollowUp || {})
    .sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7);
  empty(container);
  if (entries.length === 0) {
    const p = el('p', { className: 'blog-empty' });
    p.textContent = i18n.t('gate_log_empty');
    container.appendChild(p);
    return;
  }
  const frag = document.createDocumentFragment();
  entries.forEach(([, e]) => frag.appendChild(_buildDailyCard(e)));
  container.appendChild(frag);
}

export function initBlog() {
  const blogSaveBtn  = document.getElementById('btn-save-blog');
  const blogTextarea = document.getElementById('blog-textarea');
  blogSaveBtn?.addEventListener('click', () => {
    if (!blogTextarea) return;
    saveBlogEntry(blogTextarea.value);
    renderBlog('profile-blog-entries');
    blogTextarea.value = '';
  });
  const dailySaveBtn  = document.getElementById('btn-save-daily');
  const dailyTextarea = document.getElementById('daily-textarea');
  dailySaveBtn?.addEventListener('click', () => {
    if (!dailyTextarea) return;
    saveDailyFollowUp(dailyTextarea.value);
    renderDailyFollowUp('profile-daily-entries');
    dailyTextarea.value = '';
  });
}
