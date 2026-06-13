let _ctx = null
function ctx() {
  if (!_ctx) {
    try { _ctx = new (window.AudioContext || window.webkitAudioContext)() } catch (_) { return null }
  }
  return _ctx
}

function beep(freq, type = 'sine', dur = 0.1, vol = 0.25) {
  const ac = ctx(); if (!ac) return
  try {
    const o = ac.createOscillator(), g = ac.createGain()
    o.connect(g); g.connect(ac.destination)
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(vol, ac.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur)
    o.start(); o.stop(ac.currentTime + dur)
  } catch (_) {}
}

function chord(notes, delay = 80) {
  notes.forEach((f, i) => setTimeout(() => beep(f), i * delay))
}

export const sfx = {
  tap:      () => beep(600, 'sine', 0.08, 0.2),
  slide:    () => beep(440, 'triangle', 0.1, 0.2),
  pop:      () => beep(880, 'sine', 0.12, 0.28),
  fill:     () => beep(660, 'sine', 0.1, 0.22),
  wrong:    () => beep(160, 'sawtooth', 0.3, 0.28),
  match:    () => chord([660, 880]),
  clear:    () => chord([440, 660, 880]),
  drop:     () => beep(200, 'square', 0.1, 0.28),
  win:      () => chord([523, 659, 784, 1047], 110),
  special:  () => chord([1047, 1319], 80),
  rowClear: () => chord([330, 440, 660], 70),
  cross:    () => beep(300, 'triangle', 0.08, 0.15),
}
