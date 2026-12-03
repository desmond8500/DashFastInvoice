import { ref, onScopeDispose } from 'vue'
import { liveQuery } from 'dexie'

// Résultat réactif d'une requête Dexie : se met à jour à chaque modification de la base.
export function useLiveQuery(querier, initial = []) {
  const result = ref(initial)
  const subscription = liveQuery(querier).subscribe({
    next: (value) => (result.value = value),
    error: (err) => console.error(err),
  })
  onScopeDispose(() => subscription.unsubscribe())
  return result
}
