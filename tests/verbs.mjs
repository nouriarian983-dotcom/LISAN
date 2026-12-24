// Compares generated conjugations with every sound verb form in the Quran corpus.
import fs from 'node:fs'
import vm from 'node:vm'
const root = new URL('..', import.meta.url), rd = f => fs.readFileSync(new URL(f, root), 'utf8')
const w = {}; vm.runInNewContext(rd('data/quran.js'), { window: w })
const code = rd('src/verbs.js').split('const VERBS')[0]
const { conj, isSound, PERSONS } = vm.runInNewContext(code + ';({conj,isSound,PERSONS})')
const Q = w.QURAN, real = x => /[\u0621-\u064a\u0671]/.test(x)
const n = s => s.normalize('NFC').replace(/ٱ/g, 'ا').replace(/آ$/, 'ا').replace(/ى/g, 'ي').replace(/^(.)ّ/, '$1').replace(/دت/g, 'تت').replace(/تّ(?=ُم|َ|ُ)/g, 'تت').replace(/ـٰ|ٰ/g, 'َا').replace(/ََا/g, 'َا').replace(/[\u06d6-\u06ed\u0653\u0640]/g, '').replace(/ْ/g, '').replace(/([\u064b-\u0650])ّ/g, 'ّ$1').replace(/^ا[َُِ]?/, 'ا').replace(/[أإ]/g, 'ء')
let ok = 0, total = 0; const bad = {}
Q.suras.forEach((S, s) => S.forEach(([t, skip, , an], a) => {
  const words = t.split(' ').slice(skip).filter(real)
  words.forEach((word, i) => {
    const r = Q.roots[an[i * 3]], [m, pre, suf] = Q.tags[an[i * 3 + 2]].split('~'), f = m.split('|')
    if (f[0] !== 'V' || !r || !isSound(r) || pre || f.includes('PASS') || /,|^[A-Z0-9]+$/.test(suf) && suf && !f.includes(suf)) return
    const p = f.find(x => PERSONS.includes(x)), form = +(f.find(x => x.startsWith('VF:')) || 'VF:1').slice(3)
    const tense = f.includes('PERF') ? 'past' : f.includes('IMPF') ? 'present' : 'imperative', mood = (f.find(x => x.startsWith('MOOD:')) || 'MOOD:IND').slice(5)
    const V = ['َ', 'ِ', 'ُ'], made = V.flatMap(x => V.map(y => conj(r, form, tense, p, [x, y], mood))).filter(Boolean)
    if (!made.length) return
    total++
    // The last vowel may change before a following word (liaison), so it is ignored.
    const end = x => n(x).replace(/[\u064b-\u0650]$/, '')
    // Object pronouns that the packed tag does not separate, and the dropped second ت of forms V and VI, are not conjugation errors.
    const obj = /^[\u064b-\u0650]?(هُ?|هَا|كَ|كُمُ?|نَّ?)$/, same = x => end(x) === end(word) || (n(word).startsWith(end(x)) && obj.test(n(word).slice(end(x).length))) || (form > 4 && n(x).replace(/^تَتَ/, 'تَ').replace(/[\u064b-\u0650]$/, '') === end(word))
    if (made.some(same)) ok++
    else (bad[form + tense + p] ||= []).push(word + '≠' + made[0] + ' ' + (s + 1) + ':' + (a + 1))
  })
}))
console.log(ok + '/' + total); for (const [k, v] of Object.entries(bad)) console.log(k, v.length, v.slice(0, 3).join(' | '))
if (ok / total < 0.97) process.exit(1)
