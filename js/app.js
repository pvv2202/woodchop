import { CONFIG } from './config.js?v=2';
import { createLocalStore, createSupabaseStore } from './store.js';
import * as D from './dates.js';
import { createScene } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const S = {
  store: null,
  user: null,
  tasks: [],
  view: 'today',
  busy: false,
  today: null, // last loaded today data
  cal: { month: D.startOfMonth(D.today()), selected: D.today() },
  chron: { period: 'week', anchor: D.today() },
};

let scene;

// ─────────────────────────── Helpers ───────────────────────────
function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}
function fail(e) {
  console.error(e);
  // The database was set up before tasks could go undated: supabase/schema.sql has the one-line fix.
  if (e?.code === '23502' && /due_date/.test(e.message)) { toast('Your database needs a small update before it can save tasks with no date. See supabase/schema.sql.', 7000); return; }
  toast(e?.message || 'Something went wrong');
}

const byTime = (a, b) => (a.task.due_time || '99:99').localeCompare(b.task.due_time || '99:99') || a.task.title.localeCompare(b.task.title);

function deedMeta(item) {
  const bits = [];
  if (item.task.due_time) bits.push('by ' + D.fmtTime(item.task.due_time));
  const rep = D.describeRepeat(item.task);
  if (rep) bits.push('↻ ' + rep);
  if (item.overdue) bits.push('overdue · ' + D.fmt(item.date, { month: 'short', day: 'numeric' }));
  if (!item.task.due_date && item.done) bits.push('eventually');
  if (item.late) bits.push('from ' + D.fmt(item.date, { month: 'short', day: 'numeric' }));
  return bits.join(' · ');
}

function deedHTML(item, i) {
  const meta = deedMeta(item);
  return `<li class="deed ${item.done ? 'done' : ''} ${item.overdue ? 'overdue' : ''}" data-i="${i}">
    <button class="check" data-act="toggle" aria-label="${item.done ? 'Mark not done' : 'Mark done'}: ${esc(item.task.title)}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>
    </button>
    <button class="deed-text" data-act="edit" ${item.task.missing ? 'disabled' : ''}>
      <span class="deed-title">${esc(item.task.title)}</span>
      ${meta ? `<span class="deed-meta">${esc(meta)}</span>` : ''}
    </button>
  </li>`;
}

// ─────────────────────────── Today ───────────────────────────
async function loadToday() {
  const t = D.today();
  const [occ, doneRaw, flag] = await Promise.all([
    S.store.completionsByOccurrence(t, t),
    S.store.completionsByCompletedAt(t, t),
    S.store.getFlag(t),
  ]);
  // Only count work on tasks that still exist: a deleted task's leftover record shouldn't add a log.
  const doneToday = doneRaw.filter((c) => c.task_id && S.tasks.some((x) => x.id === c.task_id));
  const items = [];
  for (const task of S.tasks) {
    if (D.occursOn(task, t)) {
      items.push({ task, date: t, done: occ.some((c) => c.task_id === task.id) });
    } else if (task.due_date && task.recurrence === 'none' && task.due_date < t && !task.done) {
      items.push({ task, date: task.due_date, done: false, overdue: true });
    }
  }
  // Things finished today that weren't due today: overdue ones, and undated ones.
  for (const c of doneToday) {
    if (items.some((i) => i.task.id === c.task_id && i.date === c.occurrence_date)) continue;
    const task = S.tasks.find((x) => x.id === c.task_id);
    items.push({ task, date: c.occurrence_date, done: true, late: c.occurrence_date !== t });
  }
  items.sort((a, b) => (a.done - b.done) || byTime(a, b));
  // Undated tasks wait in their own list. They never keep the day from being finished.
  const eventual = S.tasks.filter((x) => !x.due_date && !x.done).map((task) => ({ task, date: t, done: false }));
  return { date: t, items, eventual, doneToday, flag };
}

function todayState(d) {
  const pending = d.items.filter((i) => !i.done).length;
  if (pending > 0) return 'work';
  if (d.doneToday.length > 0 || d.items.length > 0) return 'fire';
  if (d.flag) return 'rest';
  return 'idle';
}

const CAPTIONS = {
  work: (n) => `${n} ${n === 1 ? 'task' : 'tasks'}. Start chopping!`,
  idle: () => 'A new day. What needs doing?',
  fire: () => 'Tap the fire to see today\'s tasks.',
  rest: () => 'A day of rest',
};

async function renderToday() {
  const d = await loadToday();
  S.today = d;
  const state = todayState(d);
  const pending = d.items.filter((i) => !i.done).length;
  await scene.setState(state, d.doneToday.length);

  $('#sceneCaption').textContent = CAPTIONS[state](pending);
  $('#scrollDate').textContent = D.fmt(d.date, { weekday: 'long', month: 'long', day: 'numeric' });
  $('#scrollTitle').textContent = state === 'fire' ? 'Tasks Done' : state === 'rest' ? 'A Day of Rest' : "Today's Tasks";
  $('#todayList').innerHTML = d.items.map(deedHTML).join('');
  $('#eventualList').innerHTML = d.eventual.map(deedHTML).join('');

  const empty = $('#todayEmpty');
  if (state === 'idle') {
    empty.innerHTML = `<p>No tasks yet today. Is there work to be done?</p>
      <div class="row"><button class="btn primary" data-act="add">+ Add a task</button>
      <button class="btn ghost" data-act="rest">Nothing today</button></div>`;
  } else if (state === 'rest') {
    empty.innerHTML = `<p>You've declared a day of rest. Something come up? Add it below.</p>
      <div class="row"><button class="btn ghost small" data-act="unrest">Undo rest day</button></div>`;
  } else if (state === 'fire') {
    empty.innerHTML = `<p class="all-done">ᛟ Done for the day ᛟ</p>`;
  } else {
    empty.innerHTML = '';
  }
}

async function toggleTodayItem(item, li) {
  if (S.busy) return;
  S.busy = true;
  try {
    if (item.done) {
      const ok = await ask({
        icon: '🪵', title: 'Un-chop this task?',
        message: `<strong>${esc(item.task.title)}</strong> goes back on ${item.task.due_date ? "today's" : 'the Eventually'} list and its log comes off the pile.`,
        yes: 'Yes, un-chop', no: 'No, keep it done',
      });
      if (!ok) return;
      await S.store.uncomplete(item.task, item.date);
      if (item.task.recurrence === 'none') item.task.done = false;
      await renderToday();
    } else {
      li.classList.add('chopping');
      const save = S.store.complete(item.task, item.date);
      if (window.matchMedia('(max-width: 820px)').matches) $('#scene').scrollIntoView({ behavior: 'smooth', block: 'center' });
      // An undated task can be chopped after the day is done, so call him back outside first.
      const swing = async () => {
        if (scene.state !== 'work') await scene.setState('work', S.today.doneToday.length);
        await scene.chop(item.task.title);
      };
      await Promise.all([save, swing()]);
      if (item.task.recurrence === 'none') item.task.done = true;
      li.classList.remove('chopping');
      await renderToday();
    }
  } catch (e) { fail(e); await renderToday().catch(() => {}); }
  finally { S.busy = false; }
}

// In-app yes/no dialog. Resolves true for yes; Escape, the backdrop or "No" resolve false.
function ask({ icon = '🪓', title, message = '', yes = 'Yes', no = 'No', danger = false }) {
  const dlg = $('#confirmSheet');
  $('#confirmIcon').textContent = icon;
  $('#confirmTitle').textContent = title;
  $('#confirmMsg').innerHTML = message;
  const yesBtn = $('#confirmYes'), noBtn = $('#confirmNo');
  yesBtn.textContent = yes; noBtn.textContent = no;
  yesBtn.classList.toggle('warn', danger);
  return new Promise((resolve) => {
    const done = (v) => {
      yesBtn.onclick = noBtn.onclick = dlg.onclick = dlg.onclose = null;
      if (dlg.open) dlg.close();
      resolve(v);
    };
    yesBtn.onclick = () => done(true);
    noBtn.onclick = () => done(false);
    dlg.onclick = (e) => { if (e.target === dlg) done(false); };
    dlg.onclose = () => done(false);
    dlg.showModal();
    (danger ? noBtn : yesBtn).focus();
  });
}

function showSaga() {
  const list = S.today?.doneToday || [];
  $('#sagaSub').textContent = `${list.length} ${list.length === 1 ? 'log' : 'logs'} chopped today.`;
  $('#sagaList').innerHTML = list.map((c) => `<li><span class="saga-rune" aria-hidden="true">ᛉ</span>
      <span class="saga-title">${esc(c.title)}</span><span class="saga-time">${D.fmtClock(c.completed_at)}</span></li>`).join('')
    || '<li class="muted">Nothing yet.</li>';
  $('#sagaSheet').showModal();
}

// ─────────────────────────── Calendar ───────────────────────────
// A day's tasks. Undated ones appear only on the day they were chopped.
function calItems(day, done) {
  return S.tasks.map((task) => ({ task, date: day, done: done.has(task.id + '|' + day) }))
    .filter((i) => (i.task.due_date ? D.occursOn(i.task, day) : i.done));
}

async function renderCalendar() {
  const m = S.cal.month;
  const start = D.startOfWeek(m);
  const end = D.addDays(D.startOfWeek(D.endOfMonth(m)), 6);
  const comps = await S.store.completionsByOccurrence(start, end);
  const done = new Set(comps.map((c) => c.task_id + '|' + c.occurrence_date));
  const t = D.today();

  $('#calLabel').textContent = D.fmt(m, { month: 'long', year: 'numeric' });
  let html = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w) => `<div class="cal-wd">${w}</div>`).join('');
  for (const day of D.range(start, end)) {
    const items = calItems(day, done);
    items.sort(byTime);
    const cls = ['cal-day', day.slice(0, 7) !== m.slice(0, 7) && 'other', day === t && 'today', day === S.cal.selected && 'selected', day < t && 'past'].filter(Boolean).join(' ');
    const pills = items.slice(0, 3).map((i) => `<span class="pill ${i.done ? 'done' : ''}">${esc(i.task.title)}</span>`).join('');
    const more = items.length > 3 ? `<span class="more">+${items.length - 3}</span>` : '';
    const dots = items.slice(0, 5).map((i) => `<i class="${i.done ? 'done' : ''}"></i>`).join('');
    html += `<button class="${cls}" data-day="${day}" aria-label="${D.fmt(day, { weekday: 'long', month: 'long', day: 'numeric' })}, ${items.length} tasks">
      <span class="num">${Number(day.slice(8))}</span><span class="pills">${pills}${more}</span><span class="dots">${dots}</span></button>`;
  }
  $('#calGrid').innerHTML = html;
  renderCalDay(done);
}

function renderCalDay(doneSet) {
  const day = S.cal.selected;
  const items = calItems(day, doneSet)
    .sort((a, b) => (a.done - b.done) || byTime(a, b));
  S.calItems = items;
  $('#calDay').innerHTML = `
    <div class="cal-day-head">
      <h3>${D.fmt(day, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
      <button class="btn primary small" data-act="add-on">+ Add task</button>
    </div>
    <ul class="deeds">${items.map(deedHTML).join('') || '<li class="muted empty-line">Nothing planned.</li>'}</ul>`;
}

// ─────────────────────────── Chronicle ───────────────────────────
function chronRange() {
  const { period, anchor } = S.chron;
  if (period === 'day') return [anchor, anchor];
  if (period === 'week') { const s = D.startOfWeek(anchor); return [s, D.addDays(s, 6)]; }
  if (period === 'month') return [D.startOfMonth(anchor), D.endOfMonth(anchor)];
  return [D.startOfYear(anchor), D.endOfYear(anchor)];
}
function chronLabel(from, to) {
  const { period, anchor } = S.chron;
  if (period === 'day') return D.fmt(anchor, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  if (period === 'week') {
    return `${D.fmt(from, { month: 'long', day: 'numeric' })} – ${D.fmt(to, { month: 'long', day: 'numeric' })}`;
  }
  if (period === 'month') return D.fmt(anchor, { month: 'long', year: 'numeric' });
  return anchor.slice(0, 4);
}

async function renderChronicle() {
  const [from, to] = chronRange();
  const { period } = S.chron;
  $('#chronLabel').textContent = chronLabel(from, to);
  $$('#chronSeg button').forEach((b) => b.classList.toggle('active', b.dataset.period === period));

  const comps = await S.store.completionsByCompletedAt(from, to);
  const byDay = new Map();
  for (const c of comps) {
    const d = D.localDayOf(c.completed_at);
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(c);
  }

  // Bars
  let bars = [];
  if (period === 'week') bars = D.range(from, to).map((d) => ({ label: D.fmt(d, { weekday: 'narrow' }), title: D.fmt(d, { weekday: 'long', month: 'short', day: 'numeric' }), n: byDay.get(d)?.length || 0, key: d }));
  if (period === 'month') bars = D.range(from, to).map((d) => ({ label: Number(d.slice(8)) % 5 === 1 ? String(Number(d.slice(8))) : '', title: D.fmt(d, { month: 'short', day: 'numeric' }), n: byDay.get(d)?.length || 0, key: d }));
  if (period === 'year') bars = Array.from({ length: 12 }, (_, i) => {
    const key = `${from.slice(0, 4)}-${D.pad(i + 1)}`;
    const n = comps.filter((c) => D.localDayOf(c.completed_at).startsWith(key)).length;
    return { label: D.fmt(key + '-01', { month: 'narrow' }), title: D.fmt(key + '-01', { month: 'long' }), n, key: key + '-01' };
  });
  if (period === 'day') bars = Array.from({ length: 24 }, (_, h) => ({
    label: h % 6 === 0 ? D.fmtTime(`${D.pad(h)}:00`).replace(':00', '') : '',
    title: D.fmtTime(`${D.pad(h)}:00`), n: comps.filter((c) => new Date(c.completed_at).getHours() === h).length, key: null,
  }));
  const max = Math.max(1, ...bars.map((b) => b.n));
  // One log per task, stacked in rows that fill left to right from the bottom.
  // Every log on the graph is the same size so stacks compare fairly.
  // Phones are too narrow for wide rows, so they get slimmer stacks with bigger logs.
  const narrow = window.matchMedia('(max-width: 820px)').matches;
  const perRow = (narrow ? { week: 3, month: 1, year: 2 } : { week: 3, month: 3, year: 5 })[period] || 1;
  const barW = Math.max(6, (($('#chronBody').clientWidth || 600) - 3 * (bars.length - 1)) / bars.length);
  const rows = Math.max(1, Math.ceil(max / perRow));
  const logSize = Math.max(2, Math.floor(Math.min(30, (barW - 2) / perRow, 160 / rows) * 10) / 10);

  // Stats
  const days = [...byDay.entries()];
  const best = days.reduce((a, b) => (b[1].length > (a?.[1].length || 0) ? b : a), null);
  const stats = [
    { big: comps.length, small: comps.length === 1 ? 'log chopped' : 'logs chopped' },
  ];
  if (period === 'day') {
    if (comps.length) stats.push({ big: D.fmtClock(comps[0].completed_at), small: 'first chop' }, { big: D.fmtClock(comps[comps.length - 1].completed_at), small: 'last chop' });
  } else {
    if (best) stats.push({ big: best[1].length, small: `best day · ${D.fmt(best[0], { month: 'short', day: 'numeric' })}` });
  }

  // List
  let list = '';
  const sortedDays = days.sort((a, b) => b[0].localeCompare(a[0]));
  if (period === 'year') {
    const byMonth = new Map();
    for (const [d, cs] of sortedDays) { const k = d.slice(0, 7); if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push([d, cs]); }
    for (const [k, ds] of byMonth) {
      const n = ds.reduce((s, [, cs]) => s + cs.length, 0);
      list += `<details><summary>${D.fmt(k + '-01', { month: 'long' })} <span class="count">${n}</span></summary>
        ${ds.map(([d, cs]) => dayBlock(d, cs)).join('')}</details>`;
    }
  } else {
    list = sortedDays.map(([d, cs]) => dayBlock(d, cs, period !== 'day')).join('');
  }

  $('#chronBody').innerHTML = `
    <div class="stats">${stats.map((s) => `<div class="stat"><b>${esc(s.big)}</b><span>${esc(s.small)}</span></div>`).join('')}</div>
    <div class="bars ${period}" style="--log:${logSize}px; --per-row:${perRow}" role="img" aria-label="Tasks completed over this ${period}">
      ${bars.map((b) => `<div class="bar ${b.key ? 'nav' : ''}" ${b.key ? `data-jump="${b.key}"` : ''} title="${esc(b.title)}: ${b.n}">
        <div class="log-stack">${'<i class="log-end"></i>'.repeat(b.n)}</div>
        <span class="bar-n ${b.n ? '' : 'zero'}">${b.n}</span>
        <span class="bar-label">${esc(b.label)}</span></div>`).join('')}
    </div>
    <div class="chron-list">${list}</div>`;
}

function dayBlock(d, cs, showHead = true) {
  return `<div class="day-block">
    ${showHead ? `<h4>${D.fmt(d, { weekday: 'long', month: 'short', day: 'numeric' })} <span class="count">${cs.length}</span></h4>` : ''}
    <ul class="saga-list">${cs.map((c) => `<li><span class="saga-rune" aria-hidden="true">ᛉ</span><span class="saga-title">${esc(c.title)}</span>
      <span class="saga-time">${D.fmtClock(c.completed_at)}</span></li>`).join('')}</ul></div>`;
}

// ─────────────────────────── Task sheet ───────────────────────────
const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WD_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let editing = null;

function openTaskSheet({ task = null, date = D.today(), title = '' } = {}) {
  editing = task;
  const f = $('#taskForm');
  f.reset();
  $('#taskSheetTitle').textContent = task ? 'Edit task' : 'New task';
  f.title.value = task ? task.title : title;
  f.due_date.value = (task ? task.due_date : date) || '';
  f.due_time.value = task?.due_time || '';
  f.repeat_until.value = task?.repeat_until || '';
  const rec = task?.recurrence || 'none';
  f.querySelector(`input[name=recurrence][value=${rec}]`).checked = true;
  const days = task?.repeat_days?.length ? task.repeat_days : [D.dow(f.due_date.value || D.today())];
  $('#weekdayChips').innerHTML = WD.map((w, i) => `<label><input type="checkbox" name="wd" value="${i}" ${days.includes(i) ? 'checked' : ''}><span aria-label="${WD_LONG[i]}">${w}</span></label>`).join('');
  $('#taskDelete').hidden = !task;
  syncSheet();
  $('#taskSheet').showModal();
  if (!task) setTimeout(() => f.title.focus(), 50);
}

// The day a quick-pick button stands for; "No date" is blank.
const chipDate = (b, from) => (b.dataset.when === '' ? '' : D.addDays(from, Number(b.dataset.when)));

function syncSheet() {
  const f = $('#taskForm');
  const rec = f.querySelector('input[name=recurrence]:checked').value;
  const dated = !!f.due_date.value;
  // A time or a repeat only makes sense once there's a date.
  $('#timeField').hidden = $('#repeatField').hidden = !dated;
  $('#noDateHint').hidden = dated;
  $('#weekdayField').hidden = !dated || rec !== 'weekly';
  $('#untilField').hidden = !dated || rec === 'none';
  const t = D.today();
  $$('#dateChips button').forEach((b) => b.classList.toggle('active', f.due_date.value === chipDate(b, t)));
}

async function saveTask(e) {
  e.preventDefault();
  const f = $('#taskForm');
  const due = f.due_date.value || null; // no date: an "Eventually" task
  const recurrence = due ? f.querySelector('input[name=recurrence]:checked').value : 'none';
  const data = {
    title: f.title.value.trim(),
    due_date: due,
    due_time: (due && f.due_time.value) || null,
    recurrence,
    repeat_days: recurrence === 'weekly' ? $$('input[name=wd]:checked', f).map((x) => Number(x.value)) : [],
    repeat_until: recurrence !== 'none' && f.repeat_until.value ? f.repeat_until.value : null,
  };
  if (!data.title) return;
  try {
    if (editing) await S.store.updateTask(editing.id, data);
    else await S.store.addTask(data);
    $('#taskSheet').close();
    await refreshTasks();
    toast(editing ? 'Task updated' : 'Task added to the scroll');
  } catch (err) { fail(err); }
}

async function deleteTask() {
  if (!editing) return;
  const series = editing.recurrence !== 'none';
  const ok = await ask({
    icon: '🗑️', title: series ? 'Delete this series?' : 'Delete this task?',
    message: series
      ? `Every future <strong>${esc(editing.title)}</strong> will be removed. Past completions stay in your Chronicle.`
      : `<strong>${esc(editing.title)}</strong> will be removed for good.`,
    yes: 'Yes, delete', no: 'No, keep it', danger: true,
  });
  if (!ok) return;
  try {
    await S.store.deleteTask(editing.id, { keepHistory: series });
    $('#taskSheet').close();
    await refreshTasks();
  } catch (err) { fail(err); }
}

// ─────────────────────────── Views & boot ───────────────────────────
async function refreshTasks() {
  S.tasks = await S.store.listTasks();
  await renderView();
}

async function renderView() {
  try {
    if (S.view === 'today') await renderToday();
    if (S.view === 'calendar') await renderCalendar();
    if (S.view === 'chronicle') await renderChronicle();
  } catch (e) { fail(e); }
}

function setView(v) {
  S.view = v;
  $$('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
  $$('.view').forEach((s) => { s.hidden = s.id !== 'view-' + v; });
  renderView().then(() => window.scrollTo({ top: 0 }));
}

function bindUI() {
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

  // Today
  const quickAdd = (due) => async (e) => {
    e.preventDefault();
    const input = e.target.title;
    const title = input.value.trim();
    // Nothing typed: today's box opens the full form, Eventually has no options to offer.
    if (!title) { if (due()) openTaskSheet(); else input.focus(); return; }
    input.value = '';
    try { await S.store.addTask({ title, due_date: due(), due_time: null, recurrence: 'none', repeat_days: [], repeat_until: null }); await refreshTasks(); }
    catch (err) { fail(err); input.value = title; }
  };
  $('#quickAdd').addEventListener('submit', quickAdd(() => D.today()));
  $('#eventualAdd').addEventListener('submit', quickAdd(() => null));
  $('#moreAdd').addEventListener('click', () => { const i = $('#quickAdd').title; openTaskSheet({ title: i.value.trim() }); i.value = ''; });
  const onList = (key) => (e) => {
    const btn = e.target.closest('button[data-act]'); if (!btn) return;
    const li = btn.closest('li'); const item = S.today[key][Number(li.dataset.i)];
    if (btn.dataset.act === 'toggle') toggleTodayItem(item, li);
    if (btn.dataset.act === 'edit' && !item.task.missing) openTaskSheet({ task: item.task });
  };
  $('#todayList').addEventListener('click', onList('items'));
  $('#eventualList').addEventListener('click', onList('eventual'));
  $('#todayEmpty').addEventListener('click', async (e) => {
    const act = e.target.closest('button')?.dataset.act;
    try {
      if (act === 'add') openTaskSheet();
      if (act === 'rest') { await S.store.setFlag(D.today(), true); await renderToday(); }
      if (act === 'unrest') { await S.store.setFlag(D.today(), false); await renderToday(); }
    } catch (err) { fail(err); }
  });

  // Calendar
  $('#calPrev').addEventListener('click', () => { S.cal.month = D.addMonths(S.cal.month, -1); renderCalendar().catch(fail); });
  $('#calNext').addEventListener('click', () => { S.cal.month = D.addMonths(S.cal.month, 1); renderCalendar().catch(fail); });
  $('#calToday').addEventListener('click', () => { S.cal.month = D.startOfMonth(D.today()); S.cal.selected = D.today(); renderCalendar().catch(fail); });
  $('#calGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.cal-day'); if (!b) return;
    S.cal.selected = b.dataset.day;
    if (b.dataset.day.slice(0, 7) !== S.cal.month.slice(0, 7)) S.cal.month = D.startOfMonth(b.dataset.day);
    renderCalendar().then(() => { if (window.matchMedia('(max-width: 820px)').matches) $('#calDay').scrollIntoView({ behavior: 'smooth', block: 'start' }); }).catch(fail);
  });
  $('#calDay').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]'); if (!btn) return;
    if (btn.dataset.act === 'add-on') { openTaskSheet({ date: S.cal.selected }); return; }
    const item = S.calItems[Number(btn.closest('li').dataset.i)];
    if (btn.dataset.act === 'edit') { openTaskSheet({ task: item.task }); return; }
    try {
      if (item.done) await S.store.uncomplete(item.task, item.date);
      else await S.store.complete(item.task, item.date);
      await refreshTasks();
    } catch (err) { fail(err); }
  });

  // Chronicle
  $('#chronSeg').addEventListener('click', (e) => { const p = e.target.closest('button')?.dataset.period; if (p) { S.chron.period = p; renderChronicle().catch(fail); } });
  const step = (dir) => {
    const { period, anchor } = S.chron;
    S.chron.anchor = period === 'day' ? D.addDays(anchor, dir) : period === 'week' ? D.addDays(anchor, 7 * dir)
      : period === 'month' ? D.addMonths(anchor, dir) : D.addMonths(anchor, 12 * dir);
    renderChronicle().catch(fail);
  };
  $('#chronPrev').addEventListener('click', () => step(-1));
  $('#chronNext').addEventListener('click', () => step(1));
  $('#chronToday').addEventListener('click', () => { S.chron.anchor = D.today(); renderChronicle().catch(fail); });
  $('#chronBody').addEventListener('click', (e) => {
    const bar = e.target.closest('[data-jump]'); if (!bar) return;
    // Drill down: year → month, month/week → day.
    S.chron.period = S.chron.period === 'year' ? 'month' : 'day';
    S.chron.anchor = bar.dataset.jump;
    renderChronicle().catch(fail);
  });

  // Sheets
  $('#taskForm').addEventListener('submit', saveTask);
  $('#taskForm').addEventListener('change', syncSheet);
  $('#dateChips').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('#taskForm').due_date.value = chipDate(b, D.today()); syncSheet();
  });
  $('#taskCancel').addEventListener('click', () => $('#taskSheet').close());
  $('#taskDelete').addEventListener('click', deleteTask);
  $('#sagaClose').addEventListener('click', () => $('#sagaSheet').close());
  // Click on the backdrop closes a sheet.
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  // Sign out
  $('#signOut').addEventListener('click', async () => {
    await S.store.signOut();
    S.user = null; S.tasks = []; S.today = null;
    showAuth();
  });

  // A new day may have started while the tab sat open.
  let lastDay = D.today();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && S.user && D.today() !== lastDay) { lastDay = D.today(); refreshTasks(); }
  });
}

// ─────────────────────────── Auth ───────────────────────────
let authMode = 'signin';
function showAuth(msg = '') {
  $('#app').hidden = true; $('#auth').hidden = false;
  $('#authMsg').textContent = msg;
}
function setAuthMode(mode) {
  authMode = mode;
  $('#authSubmit').textContent = mode === 'signin' ? 'Sign in' : 'Create account';
  $('#authToggle').textContent = mode === 'signin' ? 'New here? Create an account' : 'Have an account? Sign in';
  $('#authForm').password.autocomplete = mode === 'signin' ? 'current-password' : 'new-password';
  $('#authMsg').textContent = '';
}
function bindAuth() {
  $('#authToggle').addEventListener('click', () => setAuthMode(authMode === 'signin' ? 'signup' : 'signin'));
  $('#authForgot').addEventListener('click', async () => {
    const email = $('#authForm').email.value.trim();
    if (!email) { $('#authMsg').textContent = 'Enter your email first, then tap "Forgot password?".'; return; }
    try { await S.store.resetPassword(email); $('#authMsg').textContent = 'Check your email for a reset link.'; }
    catch (e) { $('#authMsg').textContent = e.message; }
  });
  $('#authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target; const btn = $('#authSubmit');
    btn.disabled = true; $('#authMsg').textContent = '';
    try {
      if (authMode === 'signin') {
        const user = await S.store.signIn(f.email.value.trim(), f.password.value);
        await enterApp(user);
      } else {
        const res = await S.store.signUp(f.email.value.trim(), f.password.value);
        if (res.session) await enterApp(res.user);
        else { $('#authMsg').textContent = 'Account created! Check your email to confirm it, then sign in.'; setAuthMode('signin'); }
      }
      f.password.value = '';
    } catch (err) { $('#authMsg').textContent = err.message; }
    finally { btn.disabled = false; }
  });
}

async function enterApp(user) {
  S.user = user;
  $('#auth').hidden = true; $('#app').hidden = false;
  $('#userEmail').textContent = user.email || '';
  $('#signOut').hidden = S.store.mode === 'local';
  $('#demoBanner').hidden = S.store.mode !== 'local';
  await refreshTasks();
}

// Redraw the Chronicle graph when the screen switches between phone and computer widths.
window.matchMedia('(max-width: 820px)').addEventListener('change', () => {
  if (S.view === 'chronicle' && S.user) renderChronicle().catch(() => {});
});

async function boot() {
  scene = createScene($('#scene'), { onFireClick: showSaga });
  bindUI(); bindAuth();
  try {
    // Add ?demo to the address to try the app on sample data without touching Supabase.
    const forceDemo = new URLSearchParams(location.search).has('demo');
    S.store = !forceDemo && CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY
      ? await createSupabaseStore(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY)
      : createLocalStore();
  } catch (e) { fail(e); return; }

  S.store.onAuthChange((user) => {
    if (user && !S.user) enterApp(user).catch(fail);
    if (!user && S.user) { S.user = null; showAuth(); }
  });
  const user = await S.store.getUser();
  if (user) await enterApp(user); else showAuth();
}

boot();
