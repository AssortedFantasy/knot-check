import { makeView } from './view.js'
import { START, EARS, END, step } from './motion.js'
const $ = (s) => document.querySelector(s),
  icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>'
const home = $('#home'),
  trainer = $('#trainer'),
  canvas = $('#scene'),
  panel = $('#panel'),
  toggle = $('#toggle'),
  timeline = $('#timeline')
const dialog = $('#about')
const speedButton = $('#speed')
const rates = [1, 0.75, 0.5, 0.25]
const baseRate = 1.5
const rewindMs = 1000
let rewinding = false
let time = 0,
  foot = -1,
  others = false,
  first = 0,
  second = 0,
  rateIndex = 0,
  playing = false,
  phase = '',
  raf = 0,
  last = 0,
  view,
  resume = false
let params = new URLSearchParams(location.search)
const label = (s) => (s === -1 ? 'Left over right' : 'Right over left')
function sketch(over, loops) {
  let path = loops
    ? 'M38 84 C64 66 84 54 123 31 C154 12 135 2 106 14 C78 26 58 50 27 77'
    : 'M22 80 Q64 60 88 40 T139 10'
  let stroke = (c, w, x = 0, y = 0, opacity = 1, dash = '') =>
    '<path d="' +
    path +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" opacity="' +
    opacity +
    '" transform="translate(' +
    x +
    ' ' +
    y +
    ')" stroke-dasharray="' +
    dash +
    '"/>'
  function line(s) {
    let blue = (loops ? s > 0 : s < 0) !== others,
      col = blue ? '#20b7d9' : '#fa813d',
      outline = blue ? '#18596d' : '#8f4928'
    return (
      '<g transform="' +
      (s === 1 ? 'translate(160 0) scale(-1 1)' : '') +
      '">' +
      stroke('#fffefa', 16) +
      stroke(outline, 11) +
      stroke(col, 8.5) +
      stroke('#fffefa', 0.74, -1, 1.1, 0.65, '3 4 14 3 10 1') +
      stroke('#fffdf2', 1, -1, -1, 0.86, '5 2 10 1') +
      stroke(outline, 1.1, 0.6, 3, 0.5, '7 1 3 1') +
      stroke(outline, 0.9, -1, -5, 0.55, '9 2 1 2') +
      '</g>'
    )
  }
  return (
    '<svg class="sketch" viewBox="0 0 160 94" fill="none" stroke-linecap="round" aria-hidden="true">' +
    line(-over) +
    line(over) +
    '<g transform="' +
    (over === 1 ? 'translate(160 0) scale(-1 1)' : '') +
    '" stroke="#253e4d" stroke-width="1.8" stroke-linejoin="round"><path d="' +
    (loops ? 'M103 52Q124 51 141 36L137 46M141 36L130 36' : 'M106 48Q131 43 145 25L143 37M145 25L134 27') +
    '"/></g></svg>'
  )
}
// Keep ticks aligned with the thumb centre, including at the track ends.
const stages = [START, 4.7, 7.45, 9, EARS, 13.45, 16.4]
const ticks = stages.map((t) => {
  let tick = document.createElement('i')
  tick.style.left = (100 * t) / END + '%'
  if (t === START || t === EARS) tick.className = 'choice-mark'
  $('#ticks').append(tick)
  return tick
})
function shoeSketch() {
  const shoe = `<path d="M26 81C13 80 10 67 12 52L9 30Q8 9 24 6Q41 3 44 24L41 52Q45 80 26 81Z" fill="#dce2e4" stroke="#273b4a" stroke-width="2.5"/>
   <path d="M15 24Q24 18 39 24M17 54Q26 48 37 54" fill="none" stroke="#566978" stroke-width="1.7"/>
   <ellipse cx="27" cy="65" rx="10" ry="11" fill="#455766"/>
   <path d="M18 30L36 37L18 45L36 51" stroke="#079ec4" stroke-width="4"/>
   <path d="M36 30L18 37L36 45L18 51" stroke="#f57939" stroke-width="4"/>`
  return `<svg class="sketch" viewBox="0 0 160 94" aria-hidden="true" stroke-linejoin="round" fill="none" stroke-linecap="round"><g transform="translate(80 47) rotate(${others ? 180 : 0}) scale(${-foot} 1) rotate(-8) translate(-26 -44)">${shoe}</g></svg>`
}
function boundary() {
  return !first ? START : !second ? EARS : END
}
function getPhase() {
  if (time >= END) return 'result'
  if (time >= boundary()) return first ? 'choose2' : 'choose1'
  if (time < START) return 'lift'
  if (time < 4.7) return 'cross'
  if (time < 7.45) return 'tuck'
  if (time < 9) return 'tight'
  if (time < EARS) return 'fold'
  if (time < 13.45) return 'cross2'
  if (time < 16.4) return 'tuck2'
  return 'finish'
}
const text = {
  lift: ['Pick up the laces', 'Follow the hands as if these were your shoes.'],
  cross: ['Cross the laces', 'The two ends are changing sides.'],
  tuck: ['Tuck one end through', 'Watch it wrap around the other lace and come up through the gap.'],
  tight: ['Pull the ends apart', 'That’s the first half of your knot.'],
  fold: ['Make two loops', 'Fold each lace back on itself to make bunny ears.'],
  cross2: ['Cross the loops', 'Keep both loops folded as they change sides.'],
  tuck2: ['Pass one loop through', 'Feed the whole folded loop through the gap.'],
  finish: ['Pull the loops apart', 'Watch how the bow settles when you let go.'],
}
function updatePanel() {
  const next = getPhase()
  if (next === phase) return
  phase = next
  let badge = (txt) => '<div class="eyebrow">' + txt + '</div>'
  const loop = time >= 9
  let html = badge(loop ? '02 / 02　 Bunny ears' : '01 / 02　 Starting knot')
  if (phase.startsWith('choose')) {
    html +=
      '<h2>Which ' +
      (loop ? 'loop' : 'lace') +
      ' goes over?</h2><p>Pick the move you usually make.</p><div class="options">' +
      [-1, 1]
        .map(
          (s) =>
            '<button class="option" data-side="' +
            s +
            '">' +
            sketch(s, loop) +
            '<span>' +
            label(s) +
            '</span><b>' +
            icon('arrow') +
            '</b></button>',
        )
        .join('') +
      '</div>'
  } else if (phase === 'result') {
    const good = first !== second
    html =
      badge('Your result') +
      '<h2>' +
      (good ? 'Balanced bow' : 'Granny bow') +
      '</h2><p>' +
      (good
        ? 'You switched directions. The bow tends to lie across the shoe and hold more securely.'
        : 'You crossed the same way twice. The bow tends to twist and loosen more easily.') +
      '</p><div class="summary"><div>Starting knot<strong>' +
      label(first) +
      '</strong></div><div>Bunny ears<strong>' +
      label(second) +
      `</strong></div></div><div class="actions">
      <button data-action="restart">${shoeSketch()}Start over</button>
      <button data-action="first">${sketch(first, false)}First choice</button>
      <button data-action="second">${sketch(second, true)}Second choice</button>
      </div>`
  } else html += '<h2>' + text[phase][0] + '</h2><p>' + text[phase][1] + '</p>'
  panel.innerHTML = html
}
function render() {
  if (trainer.hidden) return
  const { width, height } = canvas.getBoundingClientRect()
  view.draw({ width, height, t: time, foot, others, first: first || -1, second: second || 1, ...debug })
  if (!rewinding) updatePanel()
  timeline.value = time
  ticks.forEach((tick, i) => {
    tick.classList.toggle('past', time >= stages[i])
    tick.classList.toggle('at-thumb', Math.abs(time - stages[i]) < 0.68)
  })
  timeline.style.setProperty('--fill', (time / END) * 100 + '%')
  timeline.setAttribute('aria-valuetext', time.toFixed(1) + ' seconds')
  if (rewinding) return
  const state = playing ? 'pause' : time === END ? 'again' : 'play'
  if (toggle.dataset.state !== state) {
    toggle.dataset.state = state
    toggle.innerHTML = icon(state)
    toggle.setAttribute('aria-label', playing ? 'Pause' : time === END ? 'Replay' : 'Play')
  }
  toggle.disabled = phase.startsWith('choose')
}
function pause() {
  cancelAnimationFrame(raf)
  playing = false
  render()
}
function tick(now) {
  if (!playing) return
  // Hold the tuck long enough to follow the passage of the tip or the bight.
  const through =
    step(4.33, 4.73, time) - step(6.56, 7.15, time) + step(13.55, 14.15, time) - step(16.4, 17.2, time)
  time = Math.min(
    time +
      Math.max(0, Math.min(0.075, (now - last) / 1000)) *
        baseRate *
        rates[rateIndex] *
        (1 - 0.36 * through),
    boundary(),
  )
  last = now
  if (time >= boundary()) playing = false
  render()
  if (playing) raf = requestAnimationFrame(tick)
}
function play() {
  if (!view || trainer.hidden || playing || rewinding) return
  if (time >= END) time = 0
  if (time >= boundary()) return
  playing = true
  last = performance.now()
  raf = requestAnimationFrame(tick)
}
// Scrub through the completed branch before clearing any choices. Keep the
// result panel still so the intervening step titles never flash during rewind.
function setRewinding(active) {
  rewinding = active
  panel.inert = active
  timeline.disabled = toggle.disabled = active
}
function rewind(action) {
  if (rewinding || phase !== 'result') return
  const target = { restart: 0, first: START, second: EARS }[action]
  const startTime = performance.now()
  setRewinding(true)
  let progress = 0
  function reverse(now) {
    // Limit the jump per frame so even a slow renderer shows the rewind.
    progress = Math.min(progress + 0.4, Math.max(0, (now - startTime) / rewindMs), 1)
    time = END + (target - END) * step(0, 1, progress)
    if (progress < 1) {
      render()
      raf = requestAnimationFrame(reverse)
      return
    }
    time = target
    if (target !== EARS) first = 0
    second = 0
    setRewinding(false)
    if (target === 0) {
      if (dialog.open) resume = true
      else play()
    }
    render()
  }
  raf = requestAnimationFrame(reverse)
}
let debug = {}
async function start(s) {
  if (!view) return
  await view.ready
  foot = s
  time = 0
  first = second = 0
  phase = ''
  home.hidden = true
  trainer.hidden = false
  window.scrollTo(0, 0)
  render()
  play()
}
const flip = $('.flip')
function updateView() {
  flip.querySelector('span').textContent = others ? 'For others' : 'For yourself'
  flip.title = others ? 'Flip to tie your own shoes' : 'Flip to tie someone else’s shoes'
  flip.setAttribute('aria-label', flip.title)
  flip.setAttribute('aria-pressed', String(others))
  const pair = $('.pair')
  // Order cards from the observer’s left to right. Foot labels belong to the wearer.
  for (const side of others ? [1, -1] : [-1, 1]) {
    const card = $('[data-foot="' + side + '"]')
    pair.append(card)
    view.card(card.querySelector('canvas'), side, others)
  }
}
flip.disabled = true
flip.onclick = () => {
  others = !others
  updateView()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('.pair').animate(
      [
        { opacity: 0.48, transform: 'scale(.985)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 220 },
    )
}
function reset() {
  setRewinding(false)
  trainer.hidden = true
  home.hidden = false
  pause()
  first = second = time = 0
  window.scrollTo(0, 0)
}
document.querySelectorAll('.shoe').forEach((b) => {
  b.disabled = true
  b.onclick = () => start(+b.dataset.foot)
})
$('#back').onclick = $('#brand').onclick = reset
toggle.onclick = () => (playing ? pause() : play())
function showRate() {
  const label = rates[rateIndex] + '×'
  speedButton.textContent = label
  speedButton.setAttribute('aria-label', 'Playback speed ' + label + '. Change speed')
  speedButton.title = 'Switch to ' + rates[(rateIndex + 1) % rates.length] + '×'
}
speedButton.onclick = () => {
  rateIndex = (rateIndex + 1) % rates.length
  showRate()
}
showRate()
timeline.oninput = () => {
  time = Math.min(+timeline.value, boundary())
  pause()
}
panel.onclick = (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.side) {
    if (!first) first = +b.dataset.side
    else second = +b.dataset.side
  } else {
    rewind(b.dataset.action)
    return
  }
  phase = ''
  render()
  play()
}
$('#helpButton').onclick = () => {
  resume = playing
  if (!rewinding) pause()
  dialog.showModal()
}
$('#dismiss').onclick = () => dialog.close()
dialog.onclose = () => {
  if (resume) play()
}
dialog.onclick = (e) => {
  let r = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    dialog.close()
}
window.onresize = () => render()
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) pause()
})
document.addEventListener('keydown', (e) => {
  if (trainer.hidden || dialog.open || e.target.matches('button,input')) return
  if (e.code === 'Space') {
    e.preventDefault()
    toggle.click()
  }
})
try {
  view = await makeView(canvas)
  updateView()
  flip.disabled = false
  await view.ready
  $('#load').hidden = true
  document.querySelectorAll('.shoe').forEach((b) => (b.disabled = false))
  if (params.has('inspect'))
    window.inspectFrame = (t, f = -1, s = 1, h = -1, options = {}) => {
      trainer.hidden = false
      home.hidden = true
      first = f
      second = s
      foot = h
      debug = options
      time = t
      pause()
    }
} catch (err) {
  $('#load').textContent = 'Couldn’t load the 3D view. Try refreshing in a browser with WebGL enabled.'
  console.error(err)
}
