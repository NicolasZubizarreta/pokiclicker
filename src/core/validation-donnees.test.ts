import { describe, expect, it } from 'vitest';
import { entierSur, fractionUnitaire, ratioPositif, texteNonVide, validerForme } from './validation-donnees';
import { debiter } from './jeux-casino';
import casino from '../../data/casino.json';
import jeux from '../../data/casino-jeux.json';

describe('validation des données communes', () => {
  it('conserve les règles et les messages des modèles null', () => {
    expect(() => validerForme(null, null)).not.toThrow();
    expect(() => validerForme('image', null)).not.toThrow();
    expect(() => validerForme('image', null, { entiers: true })).not.toThrow();
    for (const valeur of ['', '  ', 1, false]) {
      expect(() => validerForme(valeur, null)).toThrow('Image casino invalide');
      expect(() => validerForme(valeur, null, { entiers: true })).toThrow('Texte casino invalide');
    }
    expect(() => validerForme(null, null, { entiers: true })).toThrow('Texte casino invalide');
  });

  it('propage le mode numérique aux objets et tableaux imbriqués', () => {
    const modele = { valeurs: [{ nombre: 1 }] };
    for (const nombre of [0.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => validerForme({ valeurs: [{ nombre }] }, modele)).not.toThrow();
      expect(() => validerForme({ valeurs: [{ nombre }] }, modele, { entiers: true })).toThrow('Nombre casino invalide');
    }
    for (const nombre of [0, -1, NaN, Infinity]) {
      expect(() => validerForme(nombre, 1)).toThrow('Nombre casino invalide');
      expect(() => validerForme(nombre, 1, { entiers: true })).toThrow('Nombre casino invalide');
    }
    expect(() => validerForme({ valeurs: [] }, modele)).toThrow('Liste casino invalide');
    expect(() => validerForme(null, modele)).toThrow('Données casino invalides');
  });

  it('préserve les limites des prédicats primitifs', () => {
    expect(['', '  ', null, 1].map(texteNonVide)).toEqual([false, false, false, false]);
    expect(texteNonVide(' texte ')).toBe(true);
    expect([0, -1, 0.5, Number.MAX_SAFE_INTEGER + 1].map(entierSur)).toEqual([true, true, false, false]);
    expect([0, 1, -0.1, 1.1, Infinity, NaN, '0'].map(fractionUnitaire)).toEqual([true, true, false, false, false, false, false]);
    expect([[1, 2], [0, 1], [1, Infinity], [1], [1, 2, 3]].map(ratioPositif)).toEqual([true, false, false, false, false]);
  });

  it('utilise les messages de débit fournis et ceux des jeux par défaut', () => {
    expect(debiter({ jetons: 0 }, 0)).toEqual({ ok: false, raison: jeux.messages.miseInvalide });
    expect(debiter({ jetons: 0 }, 1)).toEqual({ ok: false, raison: jeux.messages.jetonsInsuffisants });
    expect(debiter({ jetons: 0 }, 0, casino.messages)).toEqual({ ok: false, raison: casino.messages.miseInvalide });
    expect(debiter({ jetons: 0 }, 1, casino.messages)).toEqual({ ok: false, raison: casino.messages.jetonsInsuffisants });
    const region = { jetons: 5, autre: true };
    expect(debiter(region, 2)).toEqual({ ok: true, region: { jetons: 3, autre: true } });
    expect(region.jetons).toBe(5);
  });
});
