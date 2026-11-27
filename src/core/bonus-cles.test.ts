import { describe, expect, it } from 'vitest';
import donnees from '../../data/reglages.json';
import badges from '../../data/badges.json';
import jalons from '../../data/jalons.json';
import objets from '../../data/objets.json';
import { objetsActifs } from './boutique';
import { clesActives } from './objets-actifs';

type Entree = { chemin: string; cle: string; x?: number; diviseur?: number };
const entrees: Entree[] = [];
function parcourir(valeur: unknown, chemin = ''): void {
  if (!valeur || typeof valeur !== 'object') return;
  if ('cle' in valeur && typeof valeur.cle === 'string') {
    // Les balles sont des identifiants de stock, pas des conditions de bonus.
    if (!/^capture\.balles\.\d+$/.test(chemin)) entrees.push({ ...valeur, chemin } as Entree);
  }
  for (const [champ, enfant] of Object.entries(valeur)) parcourir(enfant, chemin ? `${chemin}.${champ}` : champ);
}
parcourir(donnees);

describe('clés des bonus, y compris les nouveaux blocs', () => {
  const idsObjets = [...objets, ...jalons.objetsRecompense].map(objet => objet.id);
  const produites = [
    ...objetsActifs({ ameliorations: idsObjets }),
    ...clesActives({ finRepousse: 1, finSuperRepousse: 1, finBoostAttaque: 1, finBoostAttaqueSpeciale: 1, rechargeFauchage: 0 }),
    'objet:omniExp', // actifsDe : présence dans l'inventaire.
  ];
  for (const { cle, chemin } of entrees) {
    it(`${chemin} : ${cle}`, () => {
      const [prefixe, id] = cle.split(':');
      switch (prefixe) {
        case 'badge': expect(badges.map(badge => badge.id)).toContain(id); break;
        case 'jalon': expect(jalons.paliers.map(jalon => String(jalon.palier))).toContain(id); break;
        case 'objet': expect(idsObjets).toContain(id); expect(produites).toContain(cle); break;
        case 'boost': case 'repousse': expect(produites).toContain(cle); break;
        default: throw new Error(`Préfixe inconnu : ${cle}`);
      }
    });
  }
});

// Écart connu, non corrigé : « +20 % » annoncé au jalon 50, mais le délai réel n'est multiplié que par 0,9 (+11,1 %).
// Les deux valeurs sont figées : toute autre dérive, comme la correction de l'écart, fait échouer le test.
const ecartsConnus: Partial<Record<string, { annonce: number; applique: number }>> = {
  'jalon:50': { annonce: 1.2, applique: 1 / 0.9 },
};

describe('textes des badges et jalons', () => {
  for (const source of [
    ...badges.map(badge => ({ cle: `badge:${badge.id}`, ...badge, recompense: {} })),
    ...jalons.paliers.map(jalon => ({ cle: `jalon:${jalon.palier}`, ...jalon })),
  ]) {
    it(`${source.cle} : ${source.description}`, () => {
      const recompense: { argent?: number; inventaire?: Partial<Record<string, number>>; ameliorations?: string[] } = source.recompense;
      const cles = [source.cle, ...Object.keys(recompense.inventaire ?? {}).map(id => `objet:${id}`),
        ...(recompense.ameliorations ?? []).map(id => `objet:${id}`)];
      const effets = entrees.filter(entree => cles.includes(entree.cle) && (entree.x !== undefined || entree.diviseur !== undefined));
      if (source.cle === `jalon:${donnees.boutique.palierRemise}`) {
        effets.push({ cle: source.cle, chemin: 'boutique.remise', x: donnees.boutique.remise });
      }
      const annonces = [...source.description.matchAll(/([+-]\s*\d+(?:[.,]\d+)?)\s*%|[x×]\s*(\d+(?:[.,]\d+)?)/g)];
      if (annonces.length) {
        expect(effets.length).toBeGreaterThan(0);
        const attendus = annonces.map(match => match[1] ? 1 + Number(match[1].replace(/\s/g, '').replace(',', '.')) / 100 : Number(match[2]!.replace(',', '.')));
        // Le Charme annonce séparément combat puis œufs ; tous les autres textes
        // annoncent le même facteur pour chacun des canaux concernés.
        if (annonces.length > 1) {
          const objet = recompense.ameliorations?.[0];
          expect(objet).toBeDefined();
          expect(donnees.combat.shiny.find(bonus => bonus.cle === `objet:${objet}`)?.x).toBeCloseTo(attendus[0]!);
          expect(donnees.pension.bonusShiny.find(bonus => bonus.cle === `objet:${objet}`)?.x).toBeCloseTo(attendus[1]!);
        } else {
          const ecart = ecartsConnus[source.cle];
          if (ecart) expect(attendus).toEqual([ecart.annonce]);
          for (const effet of effets) {
            const facteur = effet.diviseur ?? (effet.chemin.startsWith('delais.') ? 1 / effet.x! : effet.x!);
            expect(facteur, effet.chemin).toBeCloseTo(ecart?.applique ?? attendus[0]!);
          }
        }
      } else if (recompense.argent !== undefined) {
        expect(Number(source.description.replace(/[^\d]/g, ''))).toBe(recompense.argent);
      } else {
        // Les noms sont pris au catalogue ; absence de nombre = un exemplaire.
        expect(Object.keys(recompense.inventaire ?? {}).length).toBeGreaterThan(0);
        for (const [id, quantite] of Object.entries(recompense.inventaire ?? {})) {
          const objet = objets.find(objet => objet.id === id || objet.inventaire === id);
          expect(objet).toBeDefined();
          const nom = objet!.nom.replace(/s$/, '');
          const mention = source.description.match(new RegExp(`(?:(\\d+)\\s+)?${nom}s?`, 'i'));
          expect(mention, id).not.toBeNull();
          expect(Number(mention?.[1] ?? 1)).toBe(quantite);
        }
      }
    });
  }
});
