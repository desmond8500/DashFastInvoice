const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

// Montant en francs CFA, sans décimales : 12 500 FCFA
export function formatFCFA(value) {
  return `${nf.format(Math.round(Number(value) || 0))} FCFA`
}

export function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('fr-FR')
}
