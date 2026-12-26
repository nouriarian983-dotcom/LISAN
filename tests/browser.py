"""Drives the built file in Chrome: every lesson to its end, every page, reload, backup merge and v1 import.
Usage: python tests/browser.py URL [CDP endpoint]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else (Path(__file__).resolve().parents[1] / "Lisan.html").as_uri()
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
    g.locator('#nav button[data-a*=practice]').click(); g.click(".tile >> nth=0"); g.click("button:has-text('سایه‌خوانی') >> nth=0"); g.click(".say >> nth=1"); g.wait_for_function("!!player && !player.error && player.currentTime > 0", timeout=15000)
    # Prerequisites apply at the runner, including direct links. Check all test and review pools.
    assert g.evaluate("""() => {
      state = fresh()
      const check = (ok, message) => { if (!ok) throw Error(message) }
      const first = checkpoints[0]
      openRun('read', '6')
      check(view === 'locked', 'Unlocked early')
      openRun('checkpoint', checkpoints[1].id)
      check(view === 'locked', 'Skipped first exam')
      openRun('checkpoint', first.id)
      actions.step(1)
      const other = JSON.parse(localStorage.getItem(KEY))
      other.study[today() + '|other|practice'] = 15000
      localStorage.setItem(KEY, JSON.stringify(other))
      dispatchEvent(new StorageEvent('storage', {key: KEY, newValue: localStorage.getItem(KEY)}))
      check(run.draft === state.quizzes[run.key] && studyClock.owner === state, 'Detached after storage event')
      run.heard = true
      actions.answer(current().a)
      const second = current().c
      actions.leave()
      state = validateBackup(JSON.parse(localStorage.getItem(KEY)))
      openRun('checkpoint', first.id)
      check(run.i === 2 && current().c === second, 'Lost topic exam')
      while (current()) actions.skipQ('flawed')
      draw()
      check(state.scores.length === 1 && !passed(first.id), 'Skipped questions credited')
      openRun('read', '6')
      check(view === 'locked', 'Advanced after failure')
      openRun('recap', first.id)
      check(run.steps.filter(s=>s.q).length === 5, 'Missing topic practice')
      openRun('checkpoint', first.id)
      actions.step(1)
      while (current()) {
        run.heard = true
        if (run.i <= 8) actions.answer(current().a)
        else actions.skipQ('skipped')
      }
      check(passed(first.id), '80% should pass')
      openRun('read', '6')
      check(view === 'run', 'Did not unlock')
      state = validateBackup(JSON.parse(localStorage.getItem(KEY)))
      check(merge(state,state).scores.length === 2, 'Duplicate results')
      for (const [id, model] of Object.entries(C.verbContext)) {
        const [root, tense] = id.split('-')
        const forms = tense === 'imperative' ? COMMANDS : PERSONS
        const stems = forms.map(person => strip(inflect(root, 1, tense, person)))
        check(stems.some(stem => strip(model.target).startsWith(stem)), 'Wrong tense: ' + id)
        const question = askCard('m:' + root + ':1:' + tense + ':context#W')
        check(question.a === model.target && question.ask.includes('…'), 'Verb in context: ' + id)
      }
      for (const t of C.texts.filter(t => t.term)) {
        const steps = readingSteps(t, 0)
        const fill = steps.find(s => s.q?.c.endsWith(':fill')).q
        check(!fill.ask.includes(t.term), 'Fill prompt gives the answer: ' + t.id)
        const clip = listeningItem(t.clip)
        const listening = steps.find(s => s.q?.c === 'h:' + t.clip + ':q').q
        check(listening.k === 'L' && listening.audio && !listening.ask.includes(clip.ar) &&
          listening.a === clip.a, 'Transcript in listening: ' + t.id)
        check(steps.some(s => s.q?.k === 'G' && s.q.c.endsWith(':analysis')), 'Missing analysis')
        const question = steps.find(s => s.q?.c.endsWith(':register')).q
        check(strip(question.a) !== strip(question.opts[0]), 'Ambiguous register: ' + t.id)
      }
      const legacy = fresh()
      const reading = C.texts.find(t => t.term)
      const alias = 't:' + reading.id + ':context'
      legacy.log.push({c: alias, k: 'L'})
      legacy.cards[alias + '#L'] = {last: 1}
      const migrated = normalizeProgress(legacy)
      const shared = 'h:' + reading.clip + ':q'
      check(migrated.log[0].c === shared && migrated.cards[shared + '#L'], 'Reading history lost')
      const retake = checkQuestions(checkById.get('L0'), 1)
      const draft = { round: 1, questions: retake.map(s => s.q),
        responses: retake.slice(0, 12).map(({q}) => ({ v: q.a, status: 'solo' })) }
      draft.questions[7] = { c: alias, k: 'L', a: 'old question' }
      const rebuilt = checkpointSteps(checkById.get('L0'), 1, draft)
      check(draft.responses.length === 11 && draft.responses[7].v === retake[8].q.a &&
        rebuilt[7].q.c === retake[8].q.c && rebuilt[11].q.c === retake[7].q.c, 'Retake migration')
      const partial = fresh()
      partial.quizzes['checkpoint:L0'] = draft
      const saved = validateBackup(JSON.parse(JSON.stringify(partial))).quizzes['checkpoint:L0']
      const resumed = checkpointSteps(checkById.get('L0'), 1, saved)
      check(resumed.every(({q}, i) => q.c === rebuilt[i].q.c), 'Changed order on resume')
      saved.questions[3].a = 'old reading'
      saved.questions[16].a = 'old unanswered question'
      partial.quizzes['checkpoint:L0'] = saved
      const updated = validateBackup(JSON.parse(JSON.stringify(partial))).quizzes['checkpoint:L0']
      check(updated.responses.length === 10 && updated.responses[3].v === saved.responses[4].v &&
        updated.questions[16].a !== 'old unanswered question', 'Reading replacement lost later responses')
      check(restoreQuestion({ c: 'g:13:0', k: 'G', a: 'اِفْتَحْ' }).q.a === 'اِفْتَحْ', 'Old imperative question')
      const prompts = retake.map(({q}) => JSON.stringify([q.audio, q.ask, q.a]))
      check(new Set(prompts).size === 20, 'Repeated question in first retake')
      for (const t of checkpoints) {
        const pool = checkQuestions(t, 0)
        check(pool.length === (t.final ? 20 : 10), 'Pool size: ' + t.id)
        if (t.final) check(new Set(pool.map(s => s.q.k)).size === 4, 'Skill coverage: ' + t.id)
        check(pool.every(s => s.q.exam && s.q.a && !s.q.guided), 'Exam: ' + t.id)
        check(checkQuestions(t, 0, true).every(s=>!s.q.exam), 'Review: ' + t.id)
      }
      for (const t of C.route.filter(t=>t.level === 'L0')) {
        state.scores.push({id:uid(),topic:t.id,right:10,total:10,t:Date.now()})
      }
      openRun('gram','7')
      check(view === 'locked' && viewArg === 'L0', 'Skipped final')
      state.set.min.review = 0
      check(plan().some(x => x.kind === 'checkpoint' && x.id === 'L0'), 'Final hidden by zero review minutes')
      openRun('checkpoint','L0')
      actions.step(1)
      while (current()) { run.heard = true; actions.answer(current().a) }
      openRun('gram','7')
      check(view === 'run', 'Final did not unlock')
      state.set.gates = false
      openRun('text','pairpolicy')
      check(view === 'run', 'Optional access')
      state.set.gates = true
      openRun('text','pairpolicy')
      check(view === 'run', 'Lost partial work')
      state.done['text:n40'] = [1]
      openRun('text','n40')
      check(view === 'run', 'Lost previous work')
      state.sessions = { [localDay()]:1, [localDay(-1)]:1, [localDay(-3)]:1 }
      check(streak() === 2, 'Counted a gap')
      delete state.sessions[localDay()]
      check(streak() === 1, 'Yesterday was lost')
      const midnight = new Date()
      midnight.setHours(0,0,0,0)
      state.study = {}
      startStudy(+midnight - 20000)
      tickStudy(+midnight + 90000)
      const ms = Object.values(state.study)
      check(ms.length === 2 && ms[0] === 20000 && ms[1] === 70000, 'Idle or midnight')
      studyClock = null
      state = validateBackup(JSON.parse(JSON.stringify(state)))
      check(Object.values(merge(state,state).study).reduce((a,b)=>a+b,0) === 90000, 'Double-counted time')
      go('progress')
      check($('#app').innerText.includes(topicOf.get('text:n40').title), 'Missing topic')
      go('settings')
      $('#app [data-k="gates"]').click()
      check(!state.set.gates && !JSON.parse(localStorage.getItem(KEY)).set.gates, 'Switch not persisted')
      openRun('text', 'n40')
      const reset = fresh()
      reset.created = state.created + 1
      localStorage.setItem(KEY, JSON.stringify(reset))
      dispatchEvent(new StorageEvent('storage', {key: KEY, newValue: localStorage.getItem(KEY)}))
      check(!run && !studyClock && !Object.keys(state.study).length, 'Study time crossed histories')
      return true
    }""")
    g.evaluate("state = fresh(); state.set.gates = false; save(); go('home')")
    for width in (390, 1280):
        g.set_viewport_size({"width": width, "height": 800})
        assert g.evaluate("""() => {
          go('practice', 'search')
          if (document.activeElement.id !== 'findLesson') throw Error('Search focus')
          const units = STAGES().flatMap(stage => stage[2])
          const ids = new Set()
          for (const [kind, id] of units) {
            if (ids.has(kind)) continue
            searchLessons(short([kind, id]))
            const results = $$('#matches [data-do="open"]')
            if (!results.some(b => b.dataset.a === JSON.stringify([kind,id]))) throw Error('Missing ' + kind)
            ids.add(kind)
          }
          searchLessons('قال')
          if (!$('#matches [data-a*=قول]')) throw Error('Verb lookup')
          go('lab', 'root/كتب')
          actions.selectRef(0,0)
          actions.rootPage(40)
          actions.selectRef(40,40)
          if ($$('#compare mark').length !== 2 || document.documentElement.scrollWidth > innerWidth) throw Error('Root comparison')
          go('quran','1')
          actions.word(1,1,0)
          const modal = $('#sheet')
          if (!modal.open || !modal.contains(document.activeElement)) throw Error('Word sheet')
          actions.cardFrom('كتاب','کتاب')
          if (!modal.open || document.activeElement.name !== 'title') throw Error('Card sheet')
          actions.closeSheet()
          actions.noteOn('آزمون')
          if (!modal.open || document.activeElement.tagName !== 'TEXTAREA') throw Error('Note sheet')
          actions.closeSheet()
          actions.lookup('سلام')
          actions.askAbout('سلام')
          return ids.size === 13 && view === 'tutor' && !modal.open
        }""")
    g.set_viewport_size({"width": 390, "height": 800})
    g.evaluate("go('home')")
    for kind in ('place', 'exam'):
        snapshot = g.evaluate("""kind => {
          state = fresh(); state.set.gates = false
          state.done['speak:1.1'] = [1]
          state.done['speak:2.1'] = [1]
          for (const g of C.gram) state.done['gram:' + g.id] = [1]
          for (const kind of Object.keys(series)) state.done[kind + ":" + UNIT[kind].ids()[0]] = [1]
          openRun(kind,'now')
          if (kind === 'exam') {
            for (const group of Object.keys(series)) {
              if (!run.steps.some(s => s.q?.c.startsWith(group + ':'))) throw Error('Missing exam group ' + group)
            }
          }
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          actions.step(1)
          actions.skipQ('flawed')
          if (Object.keys(state.cards).length) throw Error('Exam generated review card')
          return JSON.parse(JSON.stringify([state.quizzes[kind], current(), $('#qbox').innerText]))
        }""", kind)
        g.reload()
        g.wait_for_selector("#nav button")
        resumed = g.evaluate("""kind => {
          openRun(kind, 'now')
          return JSON.parse(JSON.stringify([state.quizzes[kind], current(), $('#qbox').innerText]))
        }""", kind)
        assert snapshot == resumed, [(a, b) for a, b in zip(snapshot, resumed) if a != b]
    g.evaluate("state = fresh(); state.set.gates = false; save(); go('home')")
    # Resume the previous release's numeric positions and check review prompts in isolation.
    assert g.evaluate("""() => {
      const check = (ok, label) => { if (!ok) throw Error(label) }
      state = fresh(); state.set.gates = false
      check(plan().every(x => x.kind === 'read'), 'Skipped sound foundations')
      for (const [kind, id, index, concept] of [
        ['read', '1', 2, 'w0:0'], ['gram', '1', 1, 'g:1:0']
      ]) {
        const key = kind + ':' + id
        state.attempts[key] = {results: {[index]: 'solo'}, round: 0}
        state.pos[key] = index
        state = validateBackup(JSON.parse(JSON.stringify(state)))
        openRun(kind, id)
        check(current().c === concept && run.results[run.i] === 'solo', 'Changed legacy question')
        actions.leave()
        delete state.attempts[key]
        delete state.pos[key]
        openRun(kind, id)
        check(state.attempts[key].layout === 2 && run.i === 0, 'Missing new layout')
        actions.leave()
      }
      for (const [kind, id] of [['read', '6'], ['read', '14'], ['gram', '13']]) {
        const key = kind + ':' + id
        const steps = UNIT[kind].steps(id, 0)
        const changed = steps.findIndex(s => s.q?.revised)
        const same = steps.findIndex(s => s.q && !s.q.revised)
        state.attempts[key] = {layout: 2, results: {[changed]: 'solo', [same]: 'solo'}, hints: {[changed]: true}, round: 0}
        state.pos[key] = Math.max(changed, same)
        state = validateBackup(JSON.parse(JSON.stringify(state)))
        openRun(kind, id)
        check(run.i === changed && $('#qbox') && !run.helped && run.results[same] === 'solo', 'Stale slot in ' + key)
        actions.answer(current().a)
        actions.leave()
        openRun(kind, id)
        check(run.results[changed] === 'solo', 'Lost new answer in ' + key)
        actions.leave()
      }
      for (const g of C.gram) {
        const qs = grammarWorkshop(g, 0).filter(s => s.q)
        check(qs.length === g.q.length, 'Missing workshop question ' + g.id)
        const prompt = askCard(qs.at(-1).q.c + '#G').ask
        check(prompt.includes(esc(g.work.model)), 'Missing reference example ' + g.id)
      }
      const x = C.listen.find(x => x.level === 1 && x.id.startsWith('3'))
      const key = 'listen:' + x.id
      state.attempts[key] = {layout: 2, results: {6: 'solo'}, round: 0}
      state.pos[key] = 7
      state = validateBackup(JSON.parse(JSON.stringify(state)))
      openRun('listen', x.id)
      check(run.steps[run.i].title === 'نوبت تو' && run.results[6] === 'solo', 'Moved old listening attempt')
      openRun('listen', x.id, 0)
      check(!run.steps.some(s => s.q?.c.endsWith(':dict')), 'Dictation before transcript faded')
      check($('.transcript') && $('#app').innerText.includes(x.ar), 'Beginner transcript')
      actions.step(1)
      run.heard = true
      actions.answer(current().a)
      check(state.log.at(-1).s === 'helped', 'Credited guided response as solo')
      check(!askCard(current().c + '#L').ask.includes(x.ar), 'Review transcript leak')
      for (const round of [1, 2]) {
        state.done[key] = Array(round).fill(Date.now())
        openRun('listen', x.id, 0)
        check(run.steps.some(s => s.q?.c.endsWith(':dict')), 'Missing listening dictation')
        check(!$('.transcript') && !!$('.keywords') === (round === 1), 'Transcript did not fade')
      }
      return true
    }""")
    for width, theme in [(360, 'dark'), (1280, 'light')]:
        g.set_viewport_size({"width": width, "height": 800})
        assert g.evaluate("""theme => {
          state = fresh(); state.set.gates = false
          state.set.dark = theme === 'dark'
          for (const [kind, id] of [['read','1'], ['speak','1.1'], ['gram','10'], ['listen','3c055'], ['syntax','form8'], ['sense','hear'], ['exchange','tea'], ['duet','windows'], ['text','n175'], ['text','f213'], ['text','pairspace']]) {
            openRun(kind, id, 0)
            if (document.documentElement.dataset.theme !== theme || document.documentElement.scrollWidth > innerWidth + 1)
              throw Error('Theme or width: ' + kind)
          }
          return true
        }""", theme)
    g.set_viewport_size({"width": 390, "height": 800})
    # Observe the scheduled notes at the actual answer, skip and completion entry points.
    assert g.evaluate("""() => {
      state = fresh(); state.set.gates = false
      openRun('gram', '1')
      const expect = event => {
        const tones = Array.from(playingChimes, t => t.frequency.value)
        if (String(tones) !== String(chimes[event] || [])) throw Error('Sound ' + event)
      }
      while (!current()) actions.step(1)
      actions.answer(current().opts[0])
      expect('retry')
      actions.answer(current().a)
      expect('right')
      actions.step(1)
      while (!current()) actions.step(1)
      actions.skipQ('skipped')
      expect('skip')
      actions.toggleEffects($('.effect-switch'))
      feedbackSound('right')
      expect('muted')
      if (validateBackup(JSON.parse(localStorage.getItem(KEY))).set.effects) throw Error('Lost mute')
      actions.toggleEffects($('.effect-switch'))
      openRun('gram', '1', 0)
      while (run) {
        if (current()) actions.answer(current().a)
        actions.step(1)
      }
      expect('finish')
      return true
    }""")
    g.evaluate("state = fresh(); state.set.gates = false; save(); go('home')")
    # Independent attempts must survive reload without becoming review cards.
    assert g.evaluate("""async () => {
      const check = (value, message) => { if (!value) throw Error(message) }
      const phrases = UNIT.read.steps('2').filter(s => s.q?.audio?.startsWith('phrase_'))
      check(phrases.length === 2 && new Set(phrases.map(s => s.q.audio)).size === 2, 'Vowel contrast')
      for (const {q} of phrases) {
        check(!correct(q, q.opts[0]) && askCard(q.c + '#L').audio === q.audio, 'Phrase review')
      }
      check(['علم', 'كتب', 'خبز', 'مِنْ', 'مَنْ'].every(w => !HUMAN(w)), 'Ambiguous audio')
      const contrasts = ['6', '14'].flatMap(id => UNIT.read.steps(id).filter(s => s.practiceOnly && s.q.k === 'R'))
      check(contrasts.length === 3, 'Missing reading contrasts')
      for (const {q} of contrasts) {
        const repair = askCard(q.c + '#R')
        check(q.extra.noCard && !q.audio && repair.ask === q.ask && repair.a === q.a, 'Reading contrast repair')
        const base = askCard(q.c.replace(':contrast', '') + '#R')
        check(q.ask !== base.ask, 'Repeated reading prompt')
      }
      check(ana(37, 130, 2).lemma === ana(37, 130, 3).lemma && QURAN.suras[36][129][3].length === 9, 'Shared name')
      const form = step => $('form[data-step="' + step + '"]')
      const submit = async (step, text = '') => {
        form(step).elements.response.value = text
        form(step).requestSubmit()
        await Promise.resolve()
      }
      go('goals', 'check-2')
      form('listen').elements.familiar.checked = true
      $('[data-do="goalSkip"]').click()
      await Promise.resolve()
      await submit('speak', 'answer after familiar clip')
      const skippedEvents = goalEvents()
      check(goalEvent(skippedEvents, 'check-2', 'S', 'listen')?.s === 'skipped' &&
        goalEvent(skippedEvents, 'check-2', 'S', 'speak')?.familiar, 'Lost familiarity when skipping')
      state = fresh(); save()
      go('goals', 'check-1')
      await submit('listen', 'early')
      check(!goalEvents().size, 'Accepted unheard question')
      await actions.goalHear('check-1', 1)
      form('text').elements.response.value = 'draft'
      form('listen').elements.familiar.checked = true
      await submit('listen', '۲۵')
      check(form('text').elements.response.value === 'draft', 'Lost other answer')
      const item = C.goals['check-1']
      check(!$('#app').textContent.includes(item.S[1]), 'Change revealed before first reply')
      await submit('speak')
      check($('#app').textContent.includes(item.S[1]), 'Missing change')
      await submit('respond')
      await submit('read')
      await submit('meaning', 'answer')
      await submit('text', 'answer')
      check(!$('#app').textContent.includes(item.T[3]), 'Text key leaked into research')
      await submit('evidence', 'answer')
      for (let i = 0; i < 4; i++) {
        $('[data-do="goalRate"]').click()
        await Promise.resolve()
      }
      const events = goalEvents(), t = goalCompleted(events, 'check-1')
      check(t && goalEvent(events, 'check-1', 'S', 'respond').familiar, 'Lost prior help')
      check(!goalAllowed(events, 'recall-1'), 'Recall opened early')
      for (const e of state.log) e.t -= DAY
      check(goalAllowed(events, 'recall-1') && !goalAllowed(events, 'repeat-1'), 'Day one')
      for (const e of state.log) e.t -= 6 * DAY
      check(goalAllowed(events, 'repeat-1'), 'Day seven')
      for (const id of ['repeat-1', 'level-5', 'final']) {
        if (id === 'final') {
          $('#app button[data-a*=final]').click()
          await Promise.resolve()
        } else go('goals', id)
        check(viewArg === id && $$('.goal-task form').length === 4, 'Missing tasks ' + id)
        check(!$('.goal-task .note'), 'Early models ' + id)
        for (const [track, steps] of Object.entries(goalSteps)) {
          for (const step of steps) writeGoal(id, track, step, 'test')
        }
        for (const track in goalTracks) writeGoal(id, track, 'rating', goalRatings[0])
      }
      const backup = await decodeBackup(JSON.parse(JSON.stringify(state)))
      state = fresh()
      await commitBackup(backup)
      await commitBackup(backup)
      check(goalEvents().size === 44 && !Object.keys(state.cards).length, 'Goal merge')
      go('goals')
      const rows = $$('#app table tr').slice(1).map(r => [...r.cells].slice(1).map(c => c.textContent).join(''))
      check(rows.length === 7 && rows.every((r, i) => r === (i < 3 ? '۰۱۱' : '۱۱۱')), 'Assessment counts ' + rows)
      const outcomes = $$('.goal-outcomes li')
      check(outcomes.length === 4 && outcomes[0].textContent.includes('هفتگی ۰') &&
        outcomes[1].textContent.includes('هفتگی ۱'), 'Helped result counted as success')
      const partial = goalEvents()
      partial.set(goalKey('final', 'T', 'rating'), { ...goalEvent(partial, 'final', 'T', 'rating'), g: goalRatings[1] })
      const report = document.createElement('div')
      report.innerHTML = goalReport(partial)
      check(report.querySelectorAll('.goal-outcomes li')[2].textContent.includes('پایانی ۰'), 'Partial result counted as success')
      const original = state, firstDevice = fresh()
      state = firstDevice
      go('goals', 'check-2')
      writeGoal('check-2', 'S', 'listen', 'answer without help')
      state.log[0].t -= 60000
      state = fresh()
      go('goals', 'check-2')
      writeGoal('check-2', 'S', 'listen', 'answer with help', true)
      writeGoal('check-2', 'S', 'speak', 'reply')
      writeGoal('check-2', 'S', 'respond', 'follow-up')
      writeGoal('check-2', 'S', 'rating', goalRatings[0])
      const secondDevice = state
      for (const track of ['Q', 'T', 'E']) {
        for (const step of goalSteps[track]) writeGoal('check-2', track, step, 'answer')
        writeGoal('check-2', track, 'rating', goalRatings[0])
      }
      for (const event of secondDevice.log) event.t -= 8 * DAY
      firstDevice.log[0].t -= 8 * DAY
      const completedAt = goalCompleted(goalEvents(), 'check-2')
      for (const merged of [merge(firstDevice, secondDevice), merge(secondDevice, firstDevice)]) {
        state = validateBackup(merged)
        const events = goalEvents()
        check(goalEvent(events, 'check-2', 'S', 'listen')?.g === 'answer with help' &&
          goalEvent(events, 'check-2', 'S', 'rating')?.g === goalRatings[0], 'Mixed goal attempts')
      }
      for (const event of secondDevice.log) delete event.goalPrevious
      const ambiguous = { ...fresh(), log: [...firstDevice.log, ...secondDevice.log] }
      state = ambiguous
      check(!goalEvent(goalEvents(), 'check-2', 'S', 'rating'), 'Guessed a link in an already ambiguous log')
      for (const local of [firstDevice, ambiguous]) {
        for (const merged of [merge(local, secondDevice), merge(secondDevice, local)]) {
          state = validateBackup(JSON.parse(JSON.stringify(merged)))
          const events = goalEvents()
          check(goalEvent(events, 'check-2', 'S', 'listen')?.familiar &&
            goalCompleted(events, 'check-2') === completedAt &&
            goalAllowed(events, 'recall-2') && goalAllowed(events, 'repeat-2'), 'Relocked legacy assessment')
        }
      }
      state = original; save()
      return true
    }""")
    g.reload(); g.wait_for_selector("#nav button")
    assert g.evaluate("goalEvents().size === 44 && !!goalCompleted(goalEvents(), 'final')")
    g.evaluate("state = fresh(); state.set.gates = false; save(); go('home')")
    # Solve every step of every unit through the page's own controls.
    r = g.evaluate("""async () => {
      // Feedback playback is tested separately. Avoid queuing thousands of
      // oscillators while running the whole course faster than real time.
      state.set.effects = false
      const wide = [], bad = [], count = {}, texts = []
      Object.keys(state.done).length; ['read:13','read:6','gram:9','gram:11','gram:13','gram:18'].forEach(k => state.done[k] = [1])
      const kinds = {speak: C.dlg.map(d=>d.id), listen: C.listen.map(d=>d.id), read: C.read.map(d=>d.id), sura: C.suras.map(d=>d.id), gram: C.gram.map(d=>d.id), root: C.lex.map(d=>d.root), text: C.texts.map(d=>d.id), verb: UNIT.verb.ids(), research: UNIT.research.ids()}
      for (const kind of Object.keys(series)) kinds[kind] = UNIT[kind].ids()
      const path = STAGES().flatMap(stage => stage[2].map(pair => pair.join(':')))
      if (new Set(path).size !== path.length) throw Error('Duplicate path unit')
      for (const [kind, group] of Object.entries(series)) {
        for (const item of group.rows) {
          const key = kind + ':' + item.id
          if (!path.includes(key)) throw Error('Missing ' + key)
          for (const link of lessonLinks.get(key)) {
            if (!path.includes(link) || !lessonLinks.get(link)?.has(key)) throw Error('Broken link ' + key + ' ' + link)
          }
        }
      }
      for (const x of C.listen) {
        const key = 'syntax:' + x.analysis.focus
        const card = askCard('h:' + x.id + ':analysis#G')
        const dict = askCard('h:' + x.id + ':dict#L')
        if (!card.ask.includes(x.analysis.phrase) || !lessonLinks.get(key).has('listen:' + x.id) ||
            !norm(dict.a) || !x.ph.includes(dict.a)) throw Error('Listening link ' + x.id)
      }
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
        // Let the browser release detached steps and completed audio nodes between lessons.
        await new Promise(resolve => setTimeout(resolve, 0))
        count[k] = (count[k] || 0) + (state.done[k + ':' + id] ? 1 : 0)
      }
      const completed = state.done
      state.done = Object.fromEntries(Object.entries(completed).filter(([k]) => !k.startsWith('listen:')))
      const log = state.log
      state.log = []
      openRun('exam', 'now')
      if (run.draft.questions.length !== 24) throw Error('Expected full exam')
      validateBackup(JSON.parse(localStorage.getItem(KEY)))
      actions.leave()
      delete state.quizzes.exam
      state.done = completed
      state.log = log
      save()
      return {count, bad, wide}
    }""".replace("AUDIO_OK(q.audio)", "(window.AUDIO_INLINE ? AUDIO_INLINE[q.audio] : true)"))
    assert sum(r["count"].values()) == g.evaluate("C.dlg.length + C.listen.length + C.read.length + C.suras.length + C.gram.length + C.lex.length + C.texts.length + UNIT.verb.ids().length + C.research.length + C.syntax.length + C.senses.length + C.exchanges.length + C.duets.length")
    print("units finished:", r["count"]); print("problems:", r["bad"][:20], "overflow:", r["wide"][:10])
    assert not r["wide"] and not r["bad"], r
    # Release detached lesson views before opening the library in the bundle.
    g.reload(); g.wait_for_selector("#nav button")
    pages = ["home", "path", "practice", "me", "gram", "heard", "errors", "journal", "lab/context", "lab/context/justice", "lab/voices", "lab/voices/values", "lab/bridge", "lab/sand", "baghdad", "role/2.1", "shadow/2.1", "quran/1", "quran/2:255", "lab/root", "lab/root/علم", "lab/ety", "lab/ety/صرط", "lab/verb/كتب", "lab/verb/قول", "lab/sound", "lab/traps", "library", "library/text/hikma1", "library/text/n10", "library/text/pairpolicy", "library/text/f1230", "library/sahifa/19", "tutor", "progress", "settings"]
    page_failures = []
    for x in pages:
        v, _, a = x.partition("/"); n = len(errs)
        w = g.evaluate("([v,a]) => { go(v, a || null); return [document.documentElement.scrollWidth - innerWidth, $('#app').innerText.length, /undefined|NaN|\\[object/.test($('#app').innerText)] }", [v, a]); g.wait_for_timeout(150)
        if w[0] > 1 or w[1] < 60 or w[2] or len(errs) > n: page_failures.append((x, w, errs[n:]))
    assert not page_failures, page_failures
    print("exam flows:", g.evaluate("""() => ['place', 'exam', 'repair', 'transfer'].map(k => { openRun(k, k === 'repair' ? 'all' : 'now', 0); let n = 0; while (run && n++ < 60) { const q = run.steps[run.i].q; if (q) { run.heard = true; const s = run, i = run.i; actions.answer(q.a); if (run === s && run.i !== i) continue } if (run.i === run.steps.length - 1 && k === 'exam' && !state.exams.length) return 'no exam saved'; actions.step(1) } return k + ':' + n })"""))
    assert g.evaluate("""() => {
      const old = state
      state = fresh(); state.set.gates = false
      const check = (condition, msg) => { if (!condition) throw Error(msg) }
      openRun('gram','1')
      const firstQuestionIndex = run.steps.findIndex(step => step.q)
      while (run) current() ? actions.skipQ('skipped') : actions.step(1)
      openRun('gram','1')
      actions.skipQ('flawed')
      while (run) current() ? actions.skipQ('skipped') : actions.step(1)
      check(viewArg.flagged === 1 && !Object.keys(state.cards).length, 'Flagged question scored')
      check(!state.done['gram:1'] && state.pos['gram:1'] === firstQuestionIndex, 'Skipped unit credited')
      openRun('gram','1')
      actions.answer('غلط')
      actions.leave()
      state = validateBackup(JSON.parse(localStorage.getItem(KEY)))
      openRun('gram','1')
      actions.answer(current().a)
      check(state.log.at(-1).s === 'fixed', 'Forgot previous error')
      check(!mastery('G').p && weakSpots().length, 'Correction became mastery')
      actions.step(1)
      actions.leave()
      state = normalizeProgress(JSON.parse(localStorage.getItem(KEY)))
      openRun('gram','1')
      check(run.i === firstQuestionIndex + 1, 'Lost resume')
      while (run) {
        if (current()) actions.answer(current().a)
        actions.step(1)
      }
      check(state.done['gram:1'] && mastery('G').p > 0, 'Completed unit not credited')
      openRun('place','now')
      actions.step(1)
      actions.skipQ('flawed')
      actions.leave()
      openRun('place','now')
      check(run.i === 2 && run.exam.length === 1, 'Lost placement answer')
      actions.leave()
      state.done['speak:1.1'] = [1]
      state.done['speak:1.2'] = [1]
      openRun('exam','now')
      const questions = () => JSON.stringify(run.steps.map(({q}) => q && [q.c, q.ask, q.a, q.opts, q.audio]))
      const original = questions()
      actions.step(1)
      actions.skipQ('flawed')
      run.heard = true
      actions.answer(current().a)
      actions.leave()
      state = validateBackup(JSON.parse(localStorage.getItem(KEY)))
      openRun('exam','now')
      check(run.i === 3 && run.exam.length === 2 && questions() === original, 'Changed exam after reload')
      const corrupt = JSON.parse(localStorage.getItem(KEY))
      corrupt.quizzes.exam.responses[1].status = 'wrong'
      check(!attempt(() => validateBackup(corrupt)), 'Accepted contradictory exam score')
      while (current()) actions.skipQ('skipped')
      check(state.exams.length === 1 && Object.values(examResult()).reduce((sum,pair)=>sum+pair[1],0) === run.exam.length-1, 'Exam results')
      actions.leave()
      openRun('exam','now')
      check(state.exams.length === 1, 'Duplicate exam')
      actions.step(1)
      openRun('gram','2')
      while (!current()) actions.step(1)
      actions.hint()
      actions.leave()
      openRun('gram','2')
      actions.answer(current().a)
      check(state.log.at(-1).s === 'helped', 'Forgot hint on resume')
      actions.leave()
      state.set.busy = true
      check(plan().reduce((n,a)=>n+a.min,0) <= 15, 'Exceeded short plan')
      state.set.min = { speak:0, quran:0, review:0, form:0 }
      check(!plan().length, 'Ignored disabled tracks')
      check(!correct({a:'في البيت'},'فيالبيت'), 'Lost word boundaries')
      const grammar = C.gram.find(g => g.id === '17')
      const ending = askGram(grammar, grammar.q.findIndex(q => q.t === 'ending'))
      check(!correct(ending, ending.opts[0]) && correct(ending, ending.a), 'Ignored case ending')
      state = fresh(); state.set.gates = false
      state.done['speak:1.1'] = [Date.now()]
      check(!recallTurns().length, 'Same-day recall')
      state.done['speak:1.1'] = [Date.now() - 2 * DAY]
      go('reply')
      const [first, second] = recallTurns()
      check(first && second && $('#app .say') && document.documentElement.scrollWidth <= innerWidth, 'Recall prompts')
      actions.rateReply(first.id, 'گیر')
      actions.rateReply(second.id, 'روان')
      check(state.log.every(e => e.k === 'S' && e.s === 'self') && !Object.keys(state.cards).length, 'Speech scoring')
      check(!recallTurns().some(t => t.id === first.id || t.id === second.id), 'Repeating recall')
      const tomorrow = recallTurns(Date.now() + DAY + 1)
      check(tomorrow[0].id === first.id && !tomorrow.some(t => t.id === second.id), 'Delayed recall intervals')
      const typed = askVocab(allVocab()[0], 'W')
      check(typed.k === 'W', 'Typed response counted as speech')
      record(typed.c, 'S', 'solo', typed.a, typed.a)
      state = validateBackup(JSON.parse(localStorage.getItem(KEY)))
      check(state.log.at(-1).k === 'W' && state.cards[typed.c + '#W'] && !state.cards[typed.c + '#S'], 'Typed response migration')
      state.set.min = {speak: 0, quran: 8, form: 7, review: 2}
      state.cards[typed.c + '#W'].due = 0
      check(plan()[0].kind === 'review', 'Review lost priority')
      state.done['speak:1.1'].push(Date.now())
      check(plan().reduce((n,a)=>n+a.min,0) <= 7, 'Extra lesson bypassed daily limit')
      state = old
      save()
      return true
    }""")
    assert g.evaluate("""async () => {
      const s = JSON.parse(JSON.stringify(state))
      s.items.push({id:'from-backup',kind:'note',title:'یادداشت',text:'آزمون'})
      const clip = await (await fetch(src('o_1n003'))).blob()
      const data = await new Promise(ok => {
        const r = new FileReader()
        r.onload = () => ok(r.result)
        r.readAsDataURL(clip)
      })
      const book = {id:'book1',kind:'book',t:1,title:'کتاب',text:'الف'}
      const recording = {id:'rec1',kind:'rec',t:1,label:'آزمون',data}
      const incoming = await decodeBackup({state:s,blobs:[book,recording]})
      const raw = localStorage.getItem(KEY)
      for (const bad of ['https://invalid.test','data:audio/mpeg;base64,%%%','data:audio/mpeg;base64,YQ==']) {
        let failed = false
        try { await decodeBackup({state:s,blobs:[book,{...recording,data:bad}]}) } catch { failed = true }
        if (!failed) throw Error('Accepted invalid recording')
      }
      for (const bad of [
        {state:s, blobs:[book,book]},
        {state:{...s,items:[{}]}},
        {state:{...s,items:[{kind:'clip',id:'v1',title:'legacy',text:'data:audio/mpeg;base64,YQ=='}]}},
        {state:{...s,set:{min:{quran:-1}}}},
        {state:{...s,quizzes:{place:{questions:[],responses:[]}}}},
        {state:{...s,attempts:{'gram:1':{results:{100:'solo'}}}}},
        {version:1,events:[],done:[-1]}
      ]) {
        let rejected = false
        try { await decodeBackup(bad) } catch { rejected = true }
        if (!rejected) throw Error('Accepted invalid state')
      }
      const getKey = IDBObjectStore.prototype.getKey
      IDBObjectStore.prototype.getKey = function (key) {
        if (key === recording.id) throw Error('lookup failed')
        return getKey.call(this, key)
      }
      let failedLookup = false
      try { await commitBackup(incoming) } catch { failedLookup = true }
      finally { IDBObjectStore.prototype.getKey = getKey }
      if (!failedLookup || raw !== localStorage.getItem(KEY) || (await vault.all('book')).length) throw Error('Partial IDB lookup')
      // A real IndexedDB constraint failure on the second insert rolls back the first.
      const add = IDBObjectStore.prototype.add
      IDBObjectStore.prototype.add = function (value) { return add.call(this, {...value, id:book.id}) }
      let failedInsert = false
      try { await commitBackup(incoming) } catch { failedInsert = true }
      finally { IDBObjectStore.prototype.add = add }
      if (!failedInsert || raw !== localStorage.getItem(KEY) || (await vault.all('book')).length) throw Error('Partial IDB write')
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = () => { throw Error('quota') }
      let aborted = false
      try { await commitBackup(incoming) } catch { aborted = true }
      finally { Storage.prototype.setItem = write }
      if (!aborted || raw !== localStorage.getItem(KEY) || (await vault.all('book')).length) throw Error('Partial restore')
      await commitBackup(incoming)
      await commitBackup(incoming)
      return (await vault.all('book')).length === 1 && (await vault.all('rec'))[0].blob.size === clip.size &&
        state.items.filter(x => x.id === 'from-backup').length === 1
    }""")
    cards = g.evaluate("Object.keys(state.cards).length"); g.reload(); g.wait_for_selector("#nav button")
    print("cards kept after reload:", cards == g.evaluate("Object.keys(state.cards).length"), cards)
    print("review cards that cannot be rebuilt:", g.evaluate("Object.keys(state.cards).filter(k => { try { return !askCard(k) } catch { return true } })"))
    print("merge idempotent:", g.evaluate("(() => { const b = JSON.parse(JSON.stringify(state)), m = merge(state, b); return m.log.length === state.log.length && Object.keys(m.cards).length === Object.keys(state.cards).length })()"))
    assert g.evaluate("Object.keys(state.cards).every(k => !!askCard(k))")
    assert cards == g.evaluate("Object.keys(state.cards).length")
    # Leave timed study before replacing the entire storage with a legacy installation.
    g.evaluate("""() => { go('home'); localStorage.clear(); localStorage.setItem('lisan.v1', JSON.stringify({started: 5, done: [0,1], events: [{id:'a', time: 9, concept:'سلام', skill:'تولید', status:'مستقل', answer:'سَلام', given:'سلام'}], items: [{id:'n', kind:'card', title:'بيت', text:'خانه'}]})) }""")
    g.reload(); g.wait_for_selector("#nav button"); print("v1 import:", g.evaluate("[state.log.length, state.items.length, state.v1.done.length]"))
    assert g.evaluate("""() => {
      const legacy = validateBackup({version:1,events:[],done:[0],items:[
        {id:'testbook',kind:'book',title:'کتاب',text:'بِسْمِ الله'},
        {id:'attempt',kind:'attempt',title:'نگارش',text:'کتاب'}]})
      state = merge(state, legacy)
      go('library','book/testbook')
      return !!$('#app .text .w') && state.log.length === 1 && state.v1.done.length === 2
    }""")
    g.evaluate("localStorage.clear()"); print("errors:", errs[:10]); c.close()
    sys.exit(bool(r["bad"] or r["wide"] or errs))
