"""Scripted demo recording of the real DraftForge production build (dist/) with Playwright.
Captions + a visible pointer are injected as page overlays by this script only (not part of the app).
Writes raw.webm and caption timing to timeline.json."""
import json, os, shutil, sys, time
import serve, ddproxy
from playwright.sync_api import sync_playwright

OUT = '/workspace/work/df-rec/video'
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT, exist_ok=True)
FAST = float(os.environ.get('PACE', '1.0'))  # >1 = slower

OVERLAY_JS = r"""
(() => {
  const add = () => {
    if (document.getElementById('__demo_cap')) return;
    const st = document.createElement('style');
    st.textContent = `
      #__demo_cap{position:fixed;left:50%;bottom:44px;transform:translateX(-50%) translateY(10px);z-index:99999;
        max-width:1000px;padding:12px 22px;border-radius:12px;background:rgba(4,8,16,.92);
        border:1px solid rgba(94,234,212,.55);box-shadow:0 12px 40px rgba(0,0,0,.6);
        color:#f1f5f9;font:600 20px/1.35 Inter,'Segoe UI',system-ui,sans-serif;text-align:center;
        opacity:0;transition:opacity .35s, transform .35s;pointer-events:none;letter-spacing:.1px}
      #__demo_cap.show{opacity:1;transform:translateX(-50%) translateY(0)}
      #__demo_cap small{display:block;font-weight:500;font-size:15px;color:#99f6e4;margin-top:2px}
      #__demo_ptr{position:fixed;z-index:100000;width:22px;height:22px;margin:-4px 0 0 -4px;pointer-events:none;
        left:-50px;top:-50px;transition:transform .1s}
      #__demo_ptr.down{transform:scale(.8)}`;
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = '__demo_cap'; document.body.appendChild(c);
    const p = document.createElement('div'); p.id = '__demo_ptr';
    p.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#fff" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(p);
    addEventListener('mousemove', e => { p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => p.classList.add('down'), true);
    addEventListener('mouseup', () => p.classList.remove('down'), true);
    window.__cap = (html) => { if (!html) { c.classList.remove('show'); return; }
      c.innerHTML = html; c.classList.add('show'); };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
"""

serve.start()
timeline = []
T0 = None


def now():
    return time.time() - T0


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1,
                              record_video_dir=OUT, record_video_size={'width': 1280, 'height': 720},
                              accept_downloads=True)
    ctx.add_init_script(OVERLAY_JS)
    page = ctx.new_page()
    T0 = time.time()
    ddproxy.install(page)
    page.goto('http://127.0.0.1:4173/#draft')
    page.wait_for_selector('[data-testid=champ-grid] .tile', timeout=30000)
    page.wait_for_timeout(1500)  # let icons load
    t_ready = now()
    timeline.append({'event': 'ready', 't': t_ready})

    def w(ms):
        page.wait_for_timeout(int(ms * FAST))

    def cap(text, sub=None):
        html = text + (f'<small>{sub}</small>' if sub else '')
        page.evaluate('h => window.__cap(h)', html)
        timeline.append({'event': 'cap', 't': now(), 'text': text, 'sub': sub})

    def uncap():
        page.evaluate('() => window.__cap("")')

    def move_click(loc, steps=10, pause=150):
        loc.scroll_into_view_if_needed()
        b = loc.bounding_box()
        x, y = b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
        page.mouse.move(x, y, steps=steps)
        page.wait_for_timeout(pause)
        page.mouse.click(x, y)

    def hover(loc, steps=10):
        b = loc.bounding_box()
        page.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2, steps=steps)

    def act(cid, pace=1500, prefer_sugg=True):
        """Do the current draft step with champion cid: via its suggestion if listed, else via search."""
        sugg = page.locator(f'.sugg[data-sugg="{cid}"]')
        if prefer_sugg and sugg.count():
            move_click(sugg, steps=8)
        else:
            search = page.locator('[data-testid=search]')
            move_click(search, steps=6, pause=60)
            name = page.evaluate('id => id', cid)
            page.keyboard.type({'KSante': "K'S", 'MonkeyKing': 'Wuk', 'XinZhao': 'Xin', 'LeeSin': 'Lee'}.get(cid, cid[:4]), delay=45)
            page.wait_for_timeout(200)
            move_click(page.locator(f'.tile[data-champ="{cid}"]'), steps=6)
            if page.locator('[data-testid=search]').count():
                page.fill('[data-testid=search]', '')
        w(pace)
        print(f'{now():6.1f}s step {cid}', flush=True)

    # ---------------- 1. Intro ----------------
    cap('DraftForge: Fearless draft board &amp; scouting for coaches',
        'Static web app · no backend · champion data live from Riot Data Dragon')
    w(4200)
    # ---------------- 2. Teams ----------------
    cap('Step 1: set up both teams', 'Champion pools by role, comfort picks ★, opponent scouting notes')
    move_click(page.locator('[data-testid=tab-teams]'), steps=14)
    w(1000)
    move_click(page.locator('[data-testid=load-sample]'), steps=12)
    w(2400)
    cap('Scouting: add an opponent priority pick', 'Priority + first-pick tendencies feed the ban suggestions')
    pr = page.locator('[data-testid=prio-B]')
    move_click(pr, steps=14)
    page.keyboard.type('Ryz', delay=110)
    w(900)
    page.keyboard.press('Enter')
    w(1200)
    notes = page.locator('[data-testid=notes-B]')
    move_click(notes, steps=12)
    page.keyboard.press('End')
    page.keyboard.type(' Ryze comfort in scrims.', delay=30)
    w(600)
    # toggle a comfort star (Taliyah in SKY mid)
    star = page.locator('[data-testid=team-A] .chip', has_text='Taliyah').locator('.star')
    move_click(star, steps=12)
    w(900)
    cap('Saved in localStorage automatically', 'Import / export the whole setup as JSON to share with staff')
    hover(page.get_by_role('button', name='Export JSON'), steps=12)
    w(2200)
    # ---------------- 3. Series setup ----------------
    move_click(page.locator('[data-testid=tab-draft]'), steps=14)
    cap('Best of 3 with Fearless Draft on', 'Champions picked in a game are locked for BOTH teams for the rest of the series')
    hover(page.locator('[data-testid=fearless]').locator('xpath=..'), steps=14)
    w(3000)
    # ---------------- 4. Game 1 ----------------
    cap('Game 1: tournament pick/ban order', 'Each suggested ban shows its reasons and points: scouting priority, comfort, first-pick')
    w(2200)
    g1 = ['Sylas', 'Azir', 'Corki', 'Kalista', 'LeeSin', 'Vi',
          'KSante', 'Zeri', 'Thresh', 'Orianna', 'Sejuani', 'Aatrox',
          'Varus', 'Ryze', 'Rell', 'Nidalee',
          'Yone', 'Xayah', 'Rakan', 'MonkeyKing']
    for i, c in enumerate(g1):
        if i == 6:
            cap('Pick phase: suggestions switch to picks', 'Role need + pool comfort + denying opponent priority')
        if i == 9:
            # misclick + undo demo
            cap('Misclick? One click (or Ctrl+Z) undoes the last action')
            act('Ahri', pace=900, prefer_sugg=False)
            move_click(page.locator('[data-testid=undo]'), steps=10)
            w(1200)
            uncap()
        if i == 12:
            cap('Ban phase 2: bans target the roles the opponent still needs')
        if i == 16:
            uncap()
        act(c, pace=750 if i not in (0, 6, 12) else 1900)
        if i in (0, 6, 12): page.screenshot(path=f'/workspace/work/df-rec/frames/g1_{i}.png')
    cap('Draft complete: record the result')
    w(1200)
    move_click(page.locator('[data-testid=win-A]'), steps=12)
    w(1800)
    cap('Losing team chooses side for the next game')
    w(1200)
    move_click(page.locator('[data-testid=next-loser-blue]'), steps=12)
    w(800)
    # ---------------- 5. Game 2: locks ----------------
    cap('Game 2: all 10 Game 1 picks are now Fearless-locked', 'Shown in the lock strip and greyed out in the grid, with the game they were used in')
    hover(page.locator('[data-testid=fearless-locks]'), steps=16)
    w(3600)
    search = page.locator('[data-testid=search]')
    move_click(search, steps=12)
    page.keyboard.type('Or', delay=120)
    w(1300)
    hover(page.locator('.tile[data-champ="Orianna"]'), steps=10)
    cap("Orianna can't be picked again by either team this series")
    w(2400)
    page.fill('[data-testid=search]', '')
    g2 = ['Azir', 'Sylas', 'Kalista', 'Corki', 'Vi', 'LeeSin',
          'Gwen', 'Varus', 'Taliyah', 'Jinx', 'Leona', 'Renekton',
          'Akali', 'Maokai', 'Nidalee', 'Nautilus',
          'Viego', 'Ryze', 'XinZhao', 'Braum']
    for i, c in enumerate(g2):
        if i == 0:
            uncap()
        if i == 12:
            cap('Ban phase 2: +12 for squeezing a thin opponent pool', 'After Game 1, some roles are down to their last couple of options')
            page.screenshot(path='/workspace/work/df-rec/frames/g2_12.png')
            w(2600)
        if i == 15:
            uncap()
        if i == 16:
            cap('Picks carry a Fearless cost too', "Viego is SKY's last jungle option: −10, save it? The coach decides.")
            w(2800)
            page.screenshot(path='/workspace/work/df-rec/frames/g2_16.png')
        if i == 18:
            uncap()
        act(c, pace=500 if i not in (0, 16) else 1200)
    move_click(page.locator('[data-testid=win-B]'), steps=10)
    w(1000)
    cap('1–1. Game 3 is the decider')
    move_click(page.locator('[data-testid=next-loser-blue]'), steps=10)
    w(900)
    # ---------------- 6. Game 3 ----------------
    cap('Game 3: 20 champions locked', 'In the decider there is nothing left to save, and suggestions say so')
    hover(page.locator('[data-testid=fearless-locks]'), steps=14)
    w(3000)
    g3 = ['Sylas', 'Azir', 'Corki', 'Kalista', 'LeeSin', 'Vi',
          'Maokai', 'Nidalee', 'Kaisa', 'Syndra', 'Jhin', 'Karma',
          'Rell', 'Akali', 'Nautilus', 'Lucian',
          'Jayce', 'Alistar', 'Gnar', 'Hwei']
    for i, c in enumerate(g3):
        if i == 6:
            uncap()
        act(c, pace=380 if i != 6 else 1200)
    move_click(page.locator('[data-testid=win-A]'), steps=10)
    w(1200)
    cap('SKY win the series 2–1')
    w(1500)
    # ---------------- 7. Summary ----------------
    move_click(page.locator('[data-testid=go-summary]'), steps=12)
    cap('Series summary: every draft, side, ban and pick with roles')
    w(3000)
    cap('Fearless pool usage per role and opponent priorities denied', 'Thin pools are flagged for the next series')
    page.mouse.move(640, 420, steps=10)
    page.mouse.wheel(0, 400)
    w(3200)
    page.mouse.wheel(0, -400)
    cap('Export as Markdown, JSON, or print to PDF for the staff room')
    move_click(page.locator('[data-testid=export-md]'), steps=14)
    w(2400)
    cap('DraftForge', 'Vite + React + TypeScript · Champion data &amp; images: Riot Games Data Dragon · MIT licensed')
    w(3500)
    uncap()
    w(600)
    timeline.append({'event': 'end', 't': now()})
    video_path = page.video.path()
    ctx.close()
    browser.close()

json.dump({'video': str(video_path), 'timeline': timeline}, open('/workspace/work/df-rec/timeline.json', 'w'), indent=1)
print('VIDEO', video_path, 'ready', t_ready, 'end', timeline[-1]['t'])
