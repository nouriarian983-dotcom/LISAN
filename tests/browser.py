"""Drives the built file in Chrome: every lesson to its end, every page, reload, backup merge and v1 import.
Usage: python tests/browser.py URL [CDP endpoint]"""
import json, sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp(sys.argv[2] if len(sys.argv) > 2 else "http://localhost:29229")
    c = b.new_context(viewport={"width": 390, "height": 800}); g = c.new_page(); errs = []
    g.on("pageerror", lambda e: errs.append(str(e))); g.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    g.goto(url); g.wait_for_selector("#nav button", timeout=60000)
    g.evaluate("localStorage.clear()"); g.reload(); g.wait_for_selector(".hero")
    print("first screen:", g.inner_text(".hero h2")); g.evaluate("document.documentElement.style.scrollBehavior='auto'")
    # Real clicks: dispatch passes the button after the JSON args, which direct calls would not exercise.
    g.click(".hero .primary"); g.wait_for_selector(".step"); g.click(".foot .primary"); g.wait_for_timeout(100); g.click(".runbar button")
    for i in range(g.locator("#nav button").count()):
        g.locator("#nav button").nth(i).click(); g.wait_for_timeout(120); assert g.locator("#app h1").count(), i
    g.locator("#nav button").nth(1).click(); g.click(".tile >> nth=0"); g.click("button:has-text('سایه‌خوانی') >> nth=0"); g.click(".say >> nth=1"); g.wait_for_function("!!player && !player.error && player.currentTime > 0", timeout=15000)
    g.evaluate("state = fresh(); save(); go('home')")
    # Solve every step of every unit through the page's own controls.
    r = g.evaluate("""async () => {
      const wide = [], bad = [], count = {}, texts = []
      Object.keys(state.done).length; ['read:13','read:6','gram:9','gram:11','gram:13'].forEach(k => state.done[k] = [1])
      const kinds = {speak: C.dlg.map(d=>d.id), listen: C.listen.map(d=>d.id), read: C.read.map(d=>d.id), sura: C.suras.map(d=>d.id), gram: C.gram.map(d=>d.id), root: C.lex.map(d=>d.root), text: C.texts.map(d=>d.id), verb: UNIT.verb.ids()}
      for (const [k, ids] of Object.entries(kinds)) for (const id of ids) {
        openRun(k, id, 0)
        for (let guard = 0; run && guard < 60; guard++) {
          if (document.documentElement.scrollWidth > innerWidth + 1) wide.push(k + ':' + id + ':' + run.i)
          const q = run.steps[run.i].q
          if (/undefined|NaN|null|\\[object/.test($('#app').innerText)) bad.push('text ' + k + ':' + id + ':' + run.i)
          if (q) {
            if (q.opts && (q.opts.length < 1 || new Set([q.a, ...q.opts]).size !== q.opts.length + 1)) bad.push('options ' + k + ':' + id + ':' + run.i)
            if (q.audio) { run.heard = true; if (!AUDIO_OK(q.audio)) bad.push('audio ' + q.audio) }
            actions.answer(q.a); if (run.state !== 'closed') { bad.push('unanswerable ' + k + ':' + id + ':' + run.i); break }
          }
          actions.step(1)
        }
        count[k] = (count[k] || 0) + (state.done[k + ':' + id] ? 1 : 0)
      }
      return {count, bad, wide}
    }""".replace("AUDIO_OK(q.audio)", "(window.AUDIO_INLINE ? AUDIO_INLINE[q.audio] : true)"))
    print("units finished:", r["count"]); print("problems:", r["bad"][:20], "overflow:", r["wide"][:10])
    pages = ["home", "path", "practice", "me", "gram", "heard", "errors", "journal", "lab/bridge", "lab/sand", "baghdad", "role/2.1", "shadow/2.1", "quran/1", "quran/2:255", "lab/root", "lab/root/علم", "lab/ety", "lab/ety/صرط", "lab/verb/كتب", "lab/verb/قول", "lab/sound", "lab/traps", "library", "library/text/hikma1", "library/sahifa/19", "tutor", "progress", "settings"]
    for x in pages:
        v, _, a = x.partition("/"); n = len(errs)
        w = g.evaluate("([v,a]) => { go(v, a || null); return [document.documentElement.scrollWidth - innerWidth, $('#app').innerText.length, /undefined|NaN|\\[object/.test($('#app').innerText)] }", [v, a]); g.wait_for_timeout(150)
        if w[0] > 1 or w[1] < 60 or w[2] or len(errs) > n: print("PAGE", x, w, errs[n:])
    print("exam flows:", g.evaluate("""() => ['place', 'exam', 'repair', 'transfer'].map(k => { openRun(k, k === 'repair' ? 'all' : 'now', 0); let n = 0; while (run && n++ < 60) { const q = run.steps[run.i].q; if (q) { run.heard = true; const s = run, i = run.i; actions.answer(q.a); if (run === s && run.i !== i) continue } if (run.i === run.steps.length - 1 && k === 'exam' && !state.exams.length) return 'no exam saved'; actions.step(1) } return k + ':' + n })"""))
    cards = g.evaluate("Object.keys(state.cards).length"); g.reload(); g.wait_for_selector("#nav button")
    print("cards kept after reload:", cards == g.evaluate("Object.keys(state.cards).length"), cards)
    print("review cards that cannot be rebuilt:", g.evaluate("Object.keys(state.cards).filter(k => { try { return !askCard(k) } catch { return true } })"))
    print("merge idempotent:", g.evaluate("(() => { const b = JSON.parse(JSON.stringify(state)), m = merge(state, b); return m.log.length === state.log.length && Object.keys(m.cards).length === Object.keys(state.cards).length })()"))
    g.evaluate("""() => { localStorage.clear(); localStorage.setItem('lisan.v1', JSON.stringify({started: 5, done: [0,1], events: [{id:'a', time: 9, concept:'سلام', skill:'تولید', status:'مستقل', answer:'سَلام', given:'سلام'}], items: [{id:'n', kind:'card', title:'بيت', text:'خانه'}]})) }""")
    g.reload(); g.wait_for_selector("#nav button"); print("v1 import:", g.evaluate("[state.log.length, state.items.length, state.v1.done.length]"))
    g.evaluate("localStorage.clear()"); print("errors:", errs[:10]); c.close()
    sys.exit(bool(r["bad"] or r["wide"] or errs))
