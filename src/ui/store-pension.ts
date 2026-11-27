export { construireEclosions, type EclosionAffichee } from '../core/eclosions';

const ecouteursPremiereEntree = new Set<() => void>();
/**
 * Crochet unique de la première entrée dans la pension, pour le mini-tuto (ticket E) : `surPremiereEntreePension(() => ouvrirTuto())`.
 * Appelé une seule fois par partie, quand le joueur entre dans la pension pour la première fois ; renvoie la fonction qui retire l'écouteur.
 */
export function surPremiereEntreePension(ecouteur: () => void): () => void {
  ecouteursPremiereEntree.add(ecouteur);
  return () => { ecouteursPremiereEntree.delete(ecouteur); };
}
export function signalerPremiereEntreePension(): void {
  for (const ecouteur of ecouteursPremiereEntree) {
    try { ecouteur(); } catch { /* un tuto en erreur ne doit pas gêner le jeu */ }
  }
}
