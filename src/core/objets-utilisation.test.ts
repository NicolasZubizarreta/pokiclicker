import { describe, expect, it } from 'vitest';
import { chargerObjets } from './boutique';
import { chargerObjetsRecompense } from './progression';
import { cleInventaire, empilable, modeUtilisation, repetable, type ModeUtilisation } from './objets-utilisation';

const attendus: Record<string, ModeUtilisation | null> = {
  pokeball: null, superball: null, hyperball: null, candy: 'bonbon', masterball: null,
  repel: 'direct', xAttack: 'direct', xSpecial: 'direct', calcium: 'calcium', pomegBerry: 'baie',
  fireStone: 'pierre', waterStone: 'pierre', leafStone: 'pierre', thunderStone: 'pierre', moonStone: 'pierre',
  superRepel: 'direct', pokeDoll: 'direct', everstone: 'stase', shinyToken: 'jeton',
  runningShoes: null, amuletCoin: null, protein: null, expShare: null, hardStone: null,
  bicycle: null, luckyEgg: null, pokeradar: null, leftovers: null, falseSwipe: null,
  ctJackpot: null, shinyCharm: null, diploma: null, omniExp: null,
};

describe('modes d’utilisation des objets', () => {
  for (const objet of [...chargerObjets(), ...chargerObjetsRecompense()]) {
    it(objet.id, () => {
      expect(attendus).toHaveProperty(objet.id);
      expect(modeUtilisation(objet.inventaire ?? '')).toBe(attendus[objet.id]);
    });
  }

  it('ne classe pas une clé inconnue', () => {
    expect(modeUtilisation('inconnu')).toBeNull();
  });

  it.each<[ModeUtilisation, boolean]>([
    ['bonbon', true], ['calcium', true], ['baie', true],
    ['pierre', false], ['stase', false], ['jeton', false], ['direct', false],
  ])('répétable : %s', (mode, attendu) => {
    expect(repetable(mode)).toBe(attendu);
  });

  it('retrouve la clé d’inventaire des objets d’équipe', () => {
    expect(cleInventaire('baie')).toBe('pomegBerry');
    expect(cleInventaire('bonbon')).toBe('bonbon');
    expect(cleInventaire('calcium')).toBe('calcium');
  });

  it('empile les temporisés et exclut la poupée', () => {
    for (const cle of ['repel', 'superRepel', 'xAttack', 'xSpecial']) expect(empilable('direct', cle)).toBe(true);
    expect(empilable('direct', 'pokeDoll')).toBe(false);
    expect(empilable('bonbon', 'candy')).toBe(false);
    expect(empilable(null, 'inconnu')).toBe(false);
  });
});
