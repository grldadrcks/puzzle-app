const P = 'puzzle_'

export function getBest(key) {
  const v = localStorage.getItem(P + key)
  return v !== null ? Number(v) : null
}

export function updateBest(key, value, higherIsBetter = true) {
  const cur = getBest(key)
  if (cur === null || (higherIsBetter ? value > cur : value < cur)) {
    localStorage.setItem(P + key, String(value))
    return true
  }
  return false
}
