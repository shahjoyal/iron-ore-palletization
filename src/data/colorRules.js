// How a change is coloured in the results. Anything not listed here: increase = green, decrease = red.

// Lower is better: decrease = green, increase = red.
export const LOWER_IS_BETTER = ['greenBallMoisture', 'abrasion', 'cracked', 'recycle', 'rdi', 'ri']

// Must stay inside a range: green inside, red outside, whichever way it moved.
export const LIMITS = { porosity: { min: 18, max: 27 } }

const round = (v, d) => Number(Number(v).toFixed(d))

export function outOfLimit(key, value, decimals = 2) {
  const l = LIMITS[key]
  if (!l || value === '') return false
  const v = round(value, decimals)
  return v < l.min || v > l.max
}

// Returns 'good', 'bad' or 'flat'. `change` is the with-OB value minus the without-OB value.
export function toneOf(key, value, change, decimals) {
  if (LIMITS[key]) return outOfLimit(key, value, decimals) ? 'bad' : 'good'
  if (Math.abs(change) < 0.5 * 10 ** -decimals) return 'flat'
  const better = LOWER_IS_BETTER.includes(key) ? change < 0 : change > 0
  return better ? 'good' : 'bad'
}
