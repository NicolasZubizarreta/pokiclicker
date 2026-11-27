/** Réutilise la référence précédente lorsque les valeurs sont structurellement égales. */
export function stable<T>(suivant: T, precedent: unknown): T {
  return egaux(suivant, precedent) ? precedent as T : suivant;
}

function egaux(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!egaux(a[i], b[i])) return false;
    return true;
  }
  if (Array.isArray(b)) return false;
  const protoA = Object.getPrototypeOf(a);
  const protoB = Object.getPrototypeOf(b);
  if ((protoA !== null && protoA !== Object.prototype) || (protoB !== null && protoB !== Object.prototype)) return false;
  const objetA = a as Record<string, unknown>;
  const objetB = b as Record<string, unknown>;
  for (const cle in objetA) {
    if (Object.hasOwn(objetA, cle) && !egaux(objetA[cle], Object.hasOwn(objetB, cle) ? objetB[cle] : undefined)) return false;
  }
  for (const cle in objetB) {
    if (Object.hasOwn(objetB, cle) && !Object.hasOwn(objetA, cle) && objetB[cle] !== undefined) return false;
  }
  return true;
}
