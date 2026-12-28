export const texteNonVide = (valeur: unknown): valeur is string =>
  typeof valeur === 'string' && valeur.trim().length > 0;

export const entierSur = (valeur: unknown): valeur is number =>
  typeof valeur === 'number' && Number.isSafeInteger(valeur);

export const fractionUnitaire = (valeur: unknown): valeur is number =>
  typeof valeur === 'number' && Number.isFinite(valeur) && valeur >= 0 && valeur <= 1;

export const ratioPositif = (valeur: unknown): valeur is [number, number] =>
  Array.isArray(valeur) && valeur.length === 2
  && valeur.every(n => typeof n === 'number' && Number.isFinite(n) && n > 0);

// Le modèle fournit les champs requis et la longueur des tableaux.
export function validerForme(valeur: unknown, modele: unknown, options?: { entiers?: boolean }): void {
  if (modele === null && !options?.entiers) {
    if (valeur !== null && !texteNonVide(valeur)) throw new Error('Image casino invalide');
  } else if (Array.isArray(modele)) {
    if (!Array.isArray(valeur) || valeur.length !== modele.length) throw new Error('Liste casino invalide');
    modele.forEach((entree, i) => validerForme(valeur[i], entree, options));
  } else if (modele !== null && typeof modele === 'object') {
    if (!valeur || typeof valeur !== 'object') throw new Error('Données casino invalides');
    for (const [cle, entree] of Object.entries(modele)) {
      validerForme((valeur as Record<string, unknown>)[cle], entree, options);
    }
  } else if (typeof modele === 'number') {
    if (typeof valeur !== 'number' || !(options?.entiers ? entierSur(valeur) : Number.isFinite(valeur)) || valeur <= 0) {
      throw new Error('Nombre casino invalide');
    }
  } else if (typeof modele === 'boolean') {
    if (typeof valeur !== 'boolean') throw new Error('Interrupteur casino invalide');
  } else if (!texteNonVide(valeur)) throw new Error('Texte casino invalide');
}
