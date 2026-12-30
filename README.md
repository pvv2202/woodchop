# Chopping Wood 🪓🔥

A to-do list where a viking chops each finished task into firewood. When the day's
work is done he relaxes by the fire, and you can click the fire to see everything you did.

- **Today**: the viking scene and a scroll of today's tasks. Check one off and he chops it.
  Tasks with no due date wait below under **Eventually**: chopping one counts toward today, but they never keep the day from being finished.
- **Calendar**: month view of every task, including repeating ones. Tap a day to see, add or check off tasks.
- **Chronicle**: what you finished by day, week, month or year, with charts. Tap a bar to drill in.

It's a static site (HTML/CSS/JS, no build step) that uses Supabase for accounts and data.

## Scene states

| Situation | Scene |
|---|---|
| Tasks left today | Outside, standing with his axe |
| Start of day, nothing planned | Outside, sitting on the chopping block |
| Everything done | Inside by a lit fire (click it for the day's saga) |
| You tapped "Nothing today" | Inside, cold hearth, snoozing |

One-off tasks you didn't finish carry over to today and are marked *overdue*. Missed
repeats of a repeating task don't pile up.

## Try it locally

ES modules need a web server (opening the file directly won't work):

```bash
python3 tools/serve.py
```

Then open http://localhost:5179. With no Supabase keys it runs in **demo mode**, which
saves data in your browser only and adds some sample tasks.

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste in everything from `supabase/schema.sql` and click **Run**.
   This creates the tables and the row-level security rules that keep each person's data private.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon / publishable key** into `js/config.js`.
   The anon key is meant to be public, so it's safe in a public repo. **Never** put the `service_role` key there.
4. Open **Authentication → URL Configuration**:
   - **Site URL**: your GitHub Pages address, e.g. `https://YOUR-NAME.github.io/chopping-wood/`
   - **Redirect URLs**: add the same URL, plus `http://localhost:5179/` for local testing.
5. Optional: Supabase requires email confirmation by default. To skip it, turn off
   **Authentication → Providers → Email → Confirm email**.

## 2. Deploy to GitHub Pages

1. Create a GitHub repo (e.g. `chopping-wood`) and push these files to the `main` branch.
2. In the repo, open **Settings → Pages → Build and deployment**, then choose **Deploy from a branch**, `main`, `/ (root)`.
3. After a minute the site is live at `https://YOUR-NAME.github.io/chopping-wood/`.

## How sign-in persists

Supabase's client stores the session in the browser (localStorage) and refreshes it
automatically, so you stay signed in between visits on each device until you sign out.
For a static site this works the same as a cookie. Each person who signs up gets their
own tasks.

## Drawing your own art

**Your art lives in `art/figma/`.** The app loads `outside-work.svg`, `outside-idle.svg`, `inside-fire.svg` and `inside-rest.svg` from there (exported from Figma with "Include id attribute"). Any file that's missing falls back to the built-in drawing. To update a scene, re-export it from Figma, overwrite the file (drop the " 1" Figma adds to the name), and reload.

What the app looks for, by layer name:

- `axeArm`: swings around the shoulder (the first point of the thickest stroke in the group, or a layer named `shoulder` if you add one). Draw it in its resting pose.
- `chopping-block`: the log lands on its top.
- `pile`: put a few log instances in a row; the app reads their size and spacing and builds the pile from the first one.
- `fire` (clickable in inside-fire), `flames` (each child flickers), `glow`, `embers`, and optionally `zzz`, `smoke`, `steam`, plus a `tap the fire` hint.

**The dog** is `art/figma/dog.svg`, drawn on its own and placed by the app: lying behind the viking outside, in front of the chair inside. He's drawn at 0.68 scale (`DOG_SCALE` in js/scene.js), sized for a 6'0" viking, anchored at the bottom middle of the file, 4 units up. Keep the layer names `dog-head` (tilts), `dog-body` (breathes), `dog-tail` (wiggles) and `dog-eye` (blinks). To place him by hand in a scene instead, add a layer named `dog` there and the app leaves that scene alone.

`art/current/` has the four built-in scenes as SVG files (400 × 260), with named layers:

| File | Scene |
|---|---|
| `outside-work.svg` | Standing with the axe (tasks to do) |
| `outside-idle.svg` | Sitting on the chopping block |
| `inside-fire.svg` | Relaxing by the fire |
| `inside-rest.svg` | Dozing by a cold hearth |

Drag them into Figma to use as a starting point or a size and position guide.

Layers the animation relies on (keep these names and keep each one its own group):

- `viking`: the character. Inside it, `head` and `axeArm`.
- `axeArm`: sleeve, hand and axe. Draw it **hanging straight down**, with the shoulder at the top. The chop rotates this layer around the shoulder.
- `chopping-block`: where each log lands and gets split.
- `pile`: the woodpile. The app draws one log end per finished task, so a single log-end drawing is enough.
- `flames`, `embers`, `glow`: these flicker and drift in the fire scene.
- Background layers (`sky`, `mountains`, `trees`, `ground`, `cabin`, `wall`, `window`, `chair`) don't move and can be anything.

If you change the built-in art in `js/scene.js`, re-export it with:

```bash
node tools/export-art.mjs
```

## Files

```
index.html          page structure
styles.css          all styling (mobile layout under 820px wide)
js/config.js        your Supabase URL + anon key
js/app.js           views, task sheet, auth
js/scene.js         the viking SVG art + chop animation
js/store.js         data layer (Supabase, or localStorage demo)
js/dates.js         date + recurrence helpers
supabase/schema.sql database tables + security rules
```
