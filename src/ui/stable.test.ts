import { describe, expect, it } from 'vitest';
import { stable } from './stable';

describe('stable', () => {
  it('rend la référence précédente pour une égalité profonde, indépendamment de l’ordre des clés', () => {
    const precedent = { a: [{ x: 1, y: 'oui' }], b: null };
    expect(stable({ b: null, a: [{ y: 'oui', x: 1 }] }, precedent)).toBe(precedent);
  });

  it('assimile undefined à une propriété absente dans les deux sens', () => {
    const precedent = { a: 1 };
    expect(stable({ a: 1, b: undefined }, precedent)).toBe(precedent);
    const avecUndefined = { a: 1, b: undefined };
    expect(stable({ a: 1 }, avecUndefined)).toBe(avecUndefined);
    expect(stable({ toString: undefined }, {})).toEqual({});
  });

  it('accepte les objets sans prototype', () => {
    const precedent = Object.assign(Object.create(null), { a: [1] });
    expect(stable({ a: [1] }, precedent)).toBe(precedent);
  });

  it('rend la valeur suivante au premier écart de contenu ou de longueur', () => {
    for (const precedent of [[1], [1, 2, 3], [1, 3], null, {}]) {
      const suivant = [1, 2];
      expect(stable(suivant, precedent)).toBe(suivant);
    }
    const suivant = { a: { b: 2 } };
    expect(stable(suivant, { a: { b: 1 } })).toBe(suivant);
  });

  it('traite null, undefined, NaN et les primitives', () => {
    expect(stable(null, null)).toBeNull();
    expect(stable(undefined, undefined)).toBeUndefined();
    expect(stable(null, {})).toBeNull();
    expect(stable({ a: 1 }, undefined)).toEqual({ a: 1 });
    const precedent = [NaN, 0, 'a'];
    expect(stable([NaN, -0, 'a'], precedent)).toBe(precedent);
    expect(stable(1, '1')).toBe(1);
  });

  it('compare les autres types uniquement par référence', () => {
    class Exemple { valeur = 1; }
    const paires = [
      [new Set([1]), new Set([1])], [new Map([['a', 1]]), new Map([['a', 1]])],
      [new Date(0), new Date(0)], [new Exemple(), new Exemple()], [() => 1, () => 1],
    ];
    for (const [suivant, precedent] of paires) {
      expect(stable(suivant, precedent)).toBe(suivant);
      expect(stable(suivant, suivant)).toBe(suivant);
    }
  });
});
