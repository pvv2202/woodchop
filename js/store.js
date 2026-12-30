// Data layer. Two interchangeable stores with the same methods:
//   - Supabase (real accounts, synced across devices)
//   - Local (demo mode, saved in this browser only)
import { dayStartISO, addDays, today, toStr } from './dates.js';

const normTask = (t) => ({
  ...t,
  due_time: t.due_time ? t.due_time.slice(0, 5) : null,
  repeat_days: t.repeat_days || [],
  repeat_until: t.repeat_until || null,
  done: !!t.done,
});

// ─────────────────────────── Supabase ───────────────────────────
export async function createSupabaseStore(url, key) {
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  // persistSession keeps you signed in across visits (stored in this browser),
  // autoRefreshToken quietly renews the session so it doesn't expire on you.
  const sb = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  let user = null;

  const check = ({ data, error }) => { if (error) throw error; return data; };
  // Supabase returns at most 1000 rows per request, so page through.
  async function all(build) {
    let out = [];
    for (let i = 0; ; i += 1000) {
      const data = check(await build().range(i, i + 999));
      out = out.concat(data);
      if (data.length < 1000) return out;
    }
  }

  return {
    mode: 'supabase',
    async getUser() { const { data } = await sb.auth.getSession(); user = data.session?.user || null; return user; },
    onAuthChange(cb) {
      sb.auth.onAuthStateChange((_event, session) => {
        const next = session?.user || null;
        if ((next && next.id) === (user && user.id)) { user = next; return; }
        user = next;
        setTimeout(() => cb(user), 0); // never await Supabase calls inside this callback
      });
    },
    async signIn(email, password) { return check(await sb.auth.signInWithPassword({ email, password })).user; },
    async signUp(email, password) {
      return check(await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } }));
    },
    async resetPassword(email) {
      check(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }));
    },
    async signOut() { await sb.auth.signOut(); user = null; },

    async listTasks() { return (await all(() => sb.from('tasks').select('*').order('created_at'))).map(normTask); },
    async addTask(t) { return normTask(check(await sb.from('tasks').insert({ ...t, user_id: user.id }).select().single())); },
    async updateTask(id, patch) { return normTask(check(await sb.from('tasks').update(patch).eq('id', id).select().single())); },
    // A one-off task takes its completion with it; a series keeps its history in the Chronicle.
    async deleteTask(id, { keepHistory = false } = {}) {
      if (!keepHistory) check(await sb.from('completions').delete().eq('task_id', id));
      check(await sb.from('tasks').delete().eq('id', id));
    },

    async completionsByOccurrence(from, to) {
      return all(() => sb.from('completions').select('*').gte('occurrence_date', from).lte('occurrence_date', to).order('completed_at'));
    },
    async completionsByCompletedAt(from, to) {
      return all(() => sb.from('completions').select('*')
        .gte('completed_at', dayStartISO(from)).lt('completed_at', dayStartISO(addDays(to, 1))).order('completed_at'));
    },
    async complete(task, date) {
      const row = check(await sb.from('completions')
        .upsert({ user_id: user.id, task_id: task.id, title: task.title, occurrence_date: date }, { onConflict: 'task_id,occurrence_date' })
        .select().single());
      if (task.recurrence === 'none') check(await sb.from('tasks').update({ done: true }).eq('id', task.id));
      return row;
    },
    async uncomplete(task, date) {
      check(await sb.from('completions').delete().eq('task_id', task.id).eq('occurrence_date', date));
      if (task.recurrence === 'none') check(await sb.from('tasks').update({ done: false }).eq('id', task.id));
    },

    async getFlag(day) {
      const data = check(await sb.from('day_flags').select('no_tasks').eq('day', day).maybeSingle());
      return !!data?.no_tasks;
    },
    async setFlag(day, value) {
      check(await sb.from('day_flags').upsert({ user_id: user.id, day, no_tasks: value }, { onConflict: 'user_id,day' }));
    },
  };
}

// ──────────────────────────── Local ────────────────────────────
export function createLocalStore() {
  const KEY = 'hearthlog-demo-v1';
  let db = JSON.parse(localStorage.getItem(KEY) || 'null');
  const save = () => localStorage.setItem(KEY, JSON.stringify(db));
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

  if (!db) {
    // First visit: seed a few tasks so the viking has something to chop.
    const t = today();
    const mk = (title, extra = {}) => ({ id: id(), title, due_date: t, due_time: null, recurrence: 'none', repeat_days: [], repeat_until: null, done: false, created_at: new Date().toISOString(), ...extra });
    db = {
      tasks: [
        mk('Sharpen the axe', { due_time: '09:00' }),
        mk('Feed the goats', { recurrence: 'daily', due_time: '08:00' }),
        mk('Write the weekly saga', { recurrence: 'weekly', repeat_days: [new Date().getDay()] }),
        mk('Mend the longship sail', { due_date: addDays(t, 2) }),
        mk('Carve a new drinking horn', { due_date: null }),
      ],
      completions: [],
      flags: {},
    };
    // A bit of history so the Chronicle isn't empty.
    for (let i = 1; i <= 20; i++) {
      const day = addDays(t, -i * 2);
      const n = 1 + (i % 4);
      for (let k = 0; k < n; k++) {
        const when = new Date(day + 'T12:00'); when.setHours(8 + k * 3);
        db.completions.push({ id: id(), task_id: null, title: ['Chop firewood', 'Feed the goats', 'Trade at the market', 'Patch the roof', 'Train with the shield wall'][(i + k) % 5], occurrence_date: day, completed_at: when.toISOString() });
      }
    }
    save();
  }

  const user = { id: 'local', email: 'Demo viking' };
  const copy = (x) => JSON.parse(JSON.stringify(x));
  return {
    mode: 'local',
    async getUser() { return user; },
    onAuthChange() {},
    async signOut() {},
    async listTasks() { return copy(db.tasks).map(normTask); },
    async addTask(t) { const row = normTask({ id: id(), done: false, created_at: new Date().toISOString(), repeat_days: [], ...t }); db.tasks.push(row); save(); return copy(row); },
    async updateTask(tid, patch) { const t = db.tasks.find((x) => x.id === tid); Object.assign(t, patch); save(); return copy(normTask(t)); },
    async deleteTask(tid, { keepHistory = false } = {}) {
      db.tasks = db.tasks.filter((x) => x.id !== tid);
      if (keepHistory) db.completions.forEach((c) => { if (c.task_id === tid) c.task_id = null; });
      else db.completions = db.completions.filter((c) => c.task_id !== tid);
      save();
    },
    async completionsByOccurrence(from, to) { return copy(db.completions.filter((c) => c.occurrence_date >= from && c.occurrence_date <= to)); },
    async completionsByCompletedAt(from, to) {
      return copy(db.completions.filter((c) => { const d = toStr(new Date(c.completed_at)); return d >= from && d <= to; })
        .sort((a, b) => a.completed_at.localeCompare(b.completed_at)));
    },
    async complete(task, date) {
      let row = db.completions.find((c) => c.task_id === task.id && c.occurrence_date === date);
      if (!row) { row = { id: id(), task_id: task.id, title: task.title, occurrence_date: date, completed_at: new Date().toISOString() }; db.completions.push(row); }
      if (task.recurrence === 'none') { const t = db.tasks.find((x) => x.id === task.id); if (t) t.done = true; }
      save(); return copy(row);
    },
    async uncomplete(task, date) {
      db.completions = db.completions.filter((c) => !(c.task_id === task.id && c.occurrence_date === date));
      if (task.recurrence === 'none') { const t = db.tasks.find((x) => x.id === task.id); if (t) t.done = false; }
      save();
    },
    async getFlag(day) { return !!db.flags[day]; },
    async setFlag(day, value) { db.flags[day] = value; save(); },
  };
}
