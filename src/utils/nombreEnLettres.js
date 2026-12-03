// Conversion d'un entier en toutes lettres (français, orthographe traditionnelle).
const UNITES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt']

function moinsDeCent(n) {
  if (n < 20) return UNITES[n]
  const d = Math.floor(n / 10)
  let u = n % 10
  if (d === 7 || d === 9) u += 10
  let mot = DIZAINES[d]
  if (u === 0) return d === 8 ? 'quatre-vingts' : mot
  if ((u === 1 || u === 11) && d < 8) return `${mot} et ${UNITES[u]}`
  return `${mot}-${UNITES[u]}`
}

function moinsDeMille(n) {
  const c = Math.floor(n / 100)
  const r = n % 100
  let mot = ''
  if (c > 0) mot = c === 1 ? 'cent' : `${UNITES[c]} cent${r === 0 ? 's' : ''}`
  if (r > 0) mot += (mot ? ' ' : '') + moinsDeCent(r)
  return mot
}

export function nombreEnLettres(nombre) {
  let n = Math.floor(Math.abs(Number(nombre) || 0))
  if (n === 0) return 'zéro'
  const echelles = [
    [1e9, 'milliard', 'milliards'],
    [1e6, 'million', 'millions'],
  ]
  const parts = []
  for (const [val, sing, plur] of echelles) {
    const q = Math.floor(n / val)
    if (q > 0) {
      parts.push(`${moinsDeMille(q)} ${q > 1 ? plur : sing}`)
      n %= val
    }
  }
  const milliers = Math.floor(n / 1000)
  if (milliers > 0) {
    let m = moinsDeMille(milliers)
    // « quatre-vingts » et « deux cents » perdent leur s devant « mille »
    m = m.replace(/(cent|vingt)s$/, '$1')
    parts.push(milliers === 1 ? 'mille' : `${m} mille`)
    n %= 1000
  }
  if (n > 0) parts.push(moinsDeMille(n))
  return parts.join(' ')
}
