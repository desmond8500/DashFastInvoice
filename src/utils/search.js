// Normalise pour une recherche sans accents ni casse.
export function normalize(text) {
  return String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export function matches(query, ...fields) {
  const q = normalize(query)
  if (!q) return true
  return fields.some((f) => normalize(f).includes(q))
}
