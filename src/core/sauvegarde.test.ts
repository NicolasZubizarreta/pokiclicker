import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { creerHorlogeSimulee } from './clock';
import { reglages } from './reglages';
import { compteInitial, creerGestionnaire, creerStockageMemoire, etatMondeDe, partieInitiale,
  regionInitiale, versMembreEquipe, validerDonneesRegion, validerPokemonPossede } from './sauvegarde';
import type { DonneesRegion, PokemonPossede } from './sauvegarde';
import { migrationsParDefaut } from './migrations';
import v0 from './migrations/__fixtures__/partie-v0.json';
import v1 from './migrations/__fixtures__/partie-v1.json';
import v2 from './migrations/__fixtures__/partie-v2.json';
import regionV1 from './migrations/__fixtures__/region-v1.json';
import regionV2 from './migrations/__fixtures__/region-v2.json';
import compteV1 from './migrations/__fixtures__/compte-v1.json';
import compteV2 from './migrations/__fixtures__/compte-v2.json';
import exportV1 from './migrations/__fixtures__/export-v1.json';
import { validerDonneesCompte } from './sauvegarde-validation';
import { ouvrirPartie } from '../ui/persistance';
import { assurer, construirePaquet, construireSabot, distribuer, rester, separer } from './casino';
import type { MainBlackjack } from './sauvegarde-types';

// Les espèces des fixtures v2 (1 et 25) ne figurent dans aucune liste à sexe fixe.
const v3 = { ...v2, version: 6, donnees: { ...v2.donnees, vus: [1, 25] } };
const regionV3 = { ...regionV2, version: 6, donnees: { ...regionV2.donnees, especesShiny: [25] } };
const compteV3 = { ...compteV2, version: 6 };

const pokemon: PokemonPossede = { uid: 'bulbizarre', numero: 1, niveau: 5, xp: 12, shiny: true,
  bonheur: 20, pierreEternelle: true, calcium: 2, surnom: 'Forêt', sexe: 'femelle', favori: false };
function contexte() {
  const stockage = creerStockageMemoire();
  const horloge = creerHorlogeSimulee(Date.UTC(2026, 9, 23));
  let sequence = 0;
  return { stockage, horloge, jeu: creerGestionnaire({ stockage, horloge, genererId: () => `partie-${++sequence}` }) };
}
function instantane(stockage: ReturnType<typeof creerStockageMemoire>) {
  return stockage.cles().map(cle => [cle, stockage.lire(cle)]);
}
const cle = 'pokiclicker:partie:partie-1';
it('renomme en changeant la revision et la date', () => {
  const { jeu, horloge } = contexte();
  const avant = jeu.creerPartie('Avant');
  horloge.avancer(1000);
  const apres = jeu.renommerPartie(avant.id, ' Nouveau ');
  expect(apres).toEqual({ ...avant, revision: avant.revision + 1, ecritLe: new Date(horloge.maintenant()).toISOString(), donnees: { ...avant.donnees, nom: 'Nouveau' } });
  expect(jeu.chargerPartie(avant.id)).toEqual(apres);
  for (const nom of ['  ', 'a'.repeat(101)]) {
    expect(() => jeu.renommerPartie(avant.id, nom)).toThrow();
    expect(jeu.chargerPartie(avant.id)).toEqual(apres);
  }
  expect(() => jeu.renommerPartie('inconnue', 'Nom')).toThrow('Partie introuvable');
});
it('choisit explicitement la partie courante et garde le compte intact', () => {
  const { jeu, stockage, horloge } = contexte();
  jeu.ecrireCompte({ ...compteInitial(), diamants: 42, succes: ['test'], skins: ['test'] });
  const compte = stockage.lire('pokiclicker:compte:local');
  expect(jeu.partieCourante()).toBeNull();
  const a = jeu.creerPartie('A');
  horloge.avancer(1000);
  const b = jeu.creerPartie('B');
  expect(jeu.partieCourante()).toBe(b.id);
  jeu.choisirPartie(a.id);
  expect(stockage.lire('pokiclicker:courante')).toBe(a.id);
  expect(jeu.partieCourante()).toBe(a.id);
  expect(() => jeu.choisirPartie('inconnue')).toThrow();
  for (const valeur of ['{illisible', 'inconnue', '"a"']) {
    stockage.ecrire('pokiclicker:courante', valeur);
    expect(jeu.partieCourante()).toBe(b.id);
  }
  jeu.choisirPartie(a.id);
  jeu.supprimerPartie(b.id);
  expect(jeu.partieCourante()).toBe(a.id);
  jeu.supprimerPartie(a.id);
  expect(stockage.lire('pokiclicker:courante')).toBeNull();
  expect(jeu.partieCourante()).toBeNull();
  expect(stockage.lire('pokiclicker:compte:local')).toBe(compte);
});
it('ignore une clé courante vers une partie supprimée ou inaccessible', () => {
  const { jeu, stockage } = contexte();
  const p = jeu.creerPartie('A');
  stockage.ecrire('pokiclicker:courante', 'supprimee');
  expect(jeu.partieCourante()).toBe(p.id);
  const lire = stockage.lire.bind(stockage);
  vi.spyOn(stockage, 'lire').mockImplementation(cle => {
    if (cle === 'pokiclicker:courante') throw new Error('Lecture refusée');
    return lire(cle);
  });
  expect(() => jeu.partieCourante()).toThrow('Stockage indisponible.');
});
it('installe les révisions serveur et retire les régions locales absentes', () => {
  const source = contexte();
  const partie = source.jeu.creerPartie('Serveur');
  const compte = source.jeu.ecrireCompte(compteInitial());
  const regions = [source.jeu.chargerRegion(partie.id, 'kanto')!];
  const cible = contexte();
  cible.jeu.installerVersion({ compte, partie, regions });
  expect(cible.jeu.chargerPartie(partie.id)).toEqual(partie);
  expect(cible.jeu.chargerCompte()).toEqual(compte);
  cible.stockage.ecrire(`pokiclicker:region:${partie.id}:johto`, '{}');
  cible.jeu.installerVersion({ partie, regions });
  expect(cible.jeu.chargerRegion(partie.id, 'johto')).toBeNull();
  expect(cible.jeu.chargerRegion(partie.id, 'kanto')).toEqual(regions[0]);
});
it('refuse une installation invalide avant toute écriture', () => {
  const { jeu, stockage } = contexte();
  const partie = jeu.creerPartie('Locale');
  const region = jeu.chargerRegion(partie.id, 'kanto')!;
  const avant = instantane(stockage);
  for (const regions of [[], [region, region], [{ ...region, revision: -1 }], [{ ...region, id: 'johto' }]]) {
    expect(() => jeu.installerVersion({ partie, regions })).toThrow();
    expect(instantane(stockage)).toEqual(avant);
  }
});
afterEach(() => { delete migrationsParDefaut[0]; });

describe('sauvegarde du blackjack', () => {
  it('accepte une ancienne région sans main et passe à la version 6', () => {
    const { jeu } = contexte();
    const partie = jeu.creerPartie('Casino');
    const region = jeu.chargerRegion(partie.id, 'kanto')!;
    expect(region.version).toBe(6);
    expect(region.donnees).not.toHaveProperty('blackjackEnCours');
    expect(() => validerDonneesRegion(region.donnees)).not.toThrow();
  });
  const depart = (jetons = 100): DonneesRegion => ({ ...regionInitiale('kanto', 'kanto.route-1'), jetons });
  const remplissage = construireSabot(() => 0.25).slice(0, 80);
  it('reprend une main après écriture, lecture, export et import puis la supprime', () => {
    const { jeu } = contexte();
    const partie = jeu.creerPartie('Casino');
    const donne = distribuer(depart(), 3, () => 0.5, ['5-S', '10-D', '6-H', '7-C', ...remplissage]);
    if (!donne.ok) throw new Error(donne.raison);
    expect(donne.region.blackjackEnCours).toBeDefined();
    expect(donne.region.sabotBlackjack).toHaveLength(80);
    jeu.ecrireRegion(partie.id, 'kanto', donne.region);
    const copie = jeu.importerPartie(jeu.exporterPartie(partie.id));
    const reprise = jeu.chargerRegion(copie.id, 'kanto')!;
    expect(reprise.donnees).toEqual(donne.region);
    expect(reprise.donnees.jetons).toBe(97);
    const fin = rester(reprise.donnees, () => 0.5);
    if (!fin.ok) throw new Error(fin.raison);
    jeu.ecrireRegion(copie.id, 'kanto', fin.region);
    const finale = jeu.chargerRegion(copie.id, 'kanto')!.donnees;
    expect(finale).not.toHaveProperty('blackjackEnCours');
    expect(finale.sabotBlackjack).toHaveLength(80);
  });
  it('reprend plusieurs mains séparées et une assurance prise, y compris après export et import', () => {
    const { jeu } = contexte();
    const partie = jeu.creerPartie('Casino');
    const separee = distribuer(depart(), 10, () => 0.5, ['8-S', '6-C', '8-H', '10-D', '3-D', '9-S', ...remplissage]);
    if (!separee.ok) throw new Error(separee.raison);
    const deux = separer(separee.region, () => 0.5);
    if (!deux.ok) throw new Error(deux.raison);
    expect(deux.region.blackjackEnCours).toMatchObject({ mains: [{ cartes: ['8-S', '3-D'] }, { cartes: ['8-H', '9-S'] }] });
    const assure = distribuer(depart(), 10, () => 0.5, ['10-S', 'A-D', '8-H', '6-C', ...remplissage]);
    if (!assure.ok) throw new Error(assure.raison);
    const pris = assurer(assure.region, () => 0.5);
    if (!pris.ok) throw new Error(pris.raison);
    expect(pris.region.blackjackEnCours).toMatchObject({ phase: 'jeu', assurance: 5 });
    for (const [region, jetons] of [[deux.region, 80], [assure.region, 90], [pris.region, 85]] as const) {
      jeu.ecrireRegion(partie.id, 'kanto', region);
      const copie = jeu.importerPartie(jeu.exporterPartie(partie.id));
      const reprise = jeu.chargerRegion(copie.id, 'kanto')!.donnees;
      expect(reprise).toEqual(region);
      expect(reprise.jetons).toBe(jetons);
      expect(() => validerDonneesRegion(reprise)).not.toThrow();
    }
    const suite = rester(jeu.chargerRegion(partie.id, 'kanto')!.donnees, () => 0.5);
    expect(suite.ok && suite.termine).toBe(true);
  });
  it('lit encore une main de l’ancien format (un paquet de 52 cartes) et la convertit à la première action', () => {
    const cartes = construirePaquet(() => 0.5);
    const ancienne = { mise: 5, paquet: cartes.slice(3), joueur: cartes.slice(0, 2), croupier: cartes.slice(2, 3) };
    const region = { ...depart(), blackjackEnCours: ancienne };
    expect(() => validerDonneesRegion(region)).not.toThrow();
    const { jeu } = contexte();
    const partie = jeu.creerPartie('Casino');
    jeu.ecrireRegion(partie.id, 'kanto', region);
    const lue = jeu.chargerRegion(partie.id, 'kanto')!.donnees;
    expect(lue.blackjackEnCours).toEqual(ancienne);
    const fin = rester(lue, () => 0.5);
    expect(fin.ok && fin.termine).toBe(true);
    if (fin.ok) expect(() => validerDonneesRegion(fin.region)).not.toThrow();
  });
  it('supprime une ancienne main illisible et retire ses champs inconnus', () => {
    const cartes = construirePaquet(() => 0.5);
    const main = { mise: 1, paquet: cartes.slice(3), joueur: cartes.slice(0, 2), croupier: cartes.slice(2, 3) };
    for (const invalide of [
      { ...main, mise: 0 }, { ...main, mise: -1 }, { ...main, mise: 1.5 },
      { ...main, mise: Number.MAX_SAFE_INTEGER + 1 },
      { ...main, joueur: ['X-S', cartes[1]] },
      { ...main, joueur: [cartes[0], cartes[0]] },
      { ...main, paquet: main.paquet.slice(1) },
      { ...main, joueur: [] }, { ...main, croupier: [] },
      { ...main, inconnu: true },
    ]) {
      const region = { ...regionInitiale('kanto', 'kanto.route-1'), blackjackEnCours: invalide };
      const champInconnu = 'inconnu' in invalide;
      validerDonneesRegion(region);
      if (champInconnu) expect(region.blackjackEnCours).toEqual(main);
      else expect(region).not.toHaveProperty('blackjackEnCours');
    }
  });
  it('supprime une main ou un sabot illisible et retire les champs inconnus (nouveau format)', () => {
    const donne = distribuer(depart(), 10, () => 0.5, ['8-S', '6-C', '8-H', '10-D', ...remplissage]);
    if (!donne.ok) throw new Error(donne.raison);
    const main = donne.region.blackjackEnCours as MainBlackjack;
    const mains = (cartes: string[]) => [{ ...main.mains[0]!, cartes }];
    const sept = Array.from({ length: 7 }, () => '2-S');
    for (const invalide of [
      { ...main, phase: 'attente' }, { ...main, mains: [] }, { ...main, mains: Array.from({ length: 5 }, () => main.mains[0]) },
      { ...main, mains: [{ ...main.mains[0]!, mise: 0 }] }, { ...main, mains: [{ ...main.mains[0]!, mise: 1.5 }] },
      { ...main, mains: [{ ...main.mains[0]!, statut: 'perdu' }] }, { ...main, mains: [{ ...main.mains[0]!, cartes: [] }] },
      { ...main, mains: mains(['X-S', '8-H']) }, { ...main, mains: mains(sept) },
      { ...main, active: 1 }, { ...main, active: -1 }, { ...main, croupier: ['6-C'] }, { ...main, assurance: 1.5 },
      { ...main, mains: [{ ...main.mains[0]!, statut: 'reste' }] },
      { ...main, phase: 'assurance', assurance: 3 }, { ...main, inconnu: true },
    ]) {
      const region = { ...donne.region, blackjackEnCours: invalide };
      const champInconnu = 'inconnu' in invalide;
      validerDonneesRegion(region);
      if (champInconnu) expect(region.blackjackEnCours).toEqual(main);
      else expect(region).not.toHaveProperty('blackjackEnCours');
    }
    const sabot = construireSabot(() => 0.5);
    expect(() => validerDonneesRegion({ ...donne.region, sabotBlackjack: sabot })).not.toThrow();
    for (const invalide of [[...sabot, '2-S'], ['X-S'], sept, [1], 'sabot']) {
      const region = { ...donne.region, sabotBlackjack: invalide };
      validerDonneesRegion(region);
      expect(region).not.toHaveProperty('sabotBlackjack');
    }
  });
});

describe('sauvegarde des evenements', () => {
  it('accepte une region sans evenement en cours', () => {
    const region = regionInitiale('kanto', 'kanto.route-1');
    expect(region).not.toHaveProperty('evenementEnCours');
    expect(() => validerDonneesRegion(region)).not.toThrow();
  });
  it.each([0, 2])('accepte un evenement en cours a l’etape %i', etape => {
    expect(() => validerDonneesRegion({ ...regionInitiale('kanto', 'kanto.route-1'),
      evenementEnCours: { id: 'kanto.essai', etape, file: ['kanto.suite'] } })).not.toThrow();
  });
  it.each([
    { id: 'kanto.essai', etape: -1, file: [] },
    { id: 'kanto.essai', etape: 0.5, file: [] },
    { id: 'kanto.essai', etape: 0, file: [3] },
    { id: '', etape: 0, file: [] },
    { id: 'kanto.essai', etape: 0, file: [''] },
  ])('supprime un evenement en cours invalide : %j', evenementEnCours => {
    const region = { ...regionInitiale('kanto', 'kanto.route-1'), evenementEnCours };
    validerDonneesRegion(region);
    expect(region).not.toHaveProperty('evenementEnCours');
  });
  it('conserve les drapeaux, les evenements joues et la reprise apres export et import', () => {
    const { jeu } = contexte();
    const partie = jeu.creerPartie('Evenements');
    const region: DonneesRegion = { ...regionInitiale('kanto', 'kanto.route-1'),
      drapeaux: ['essai-fait', 'flute'], evenementsJoues: ['depart', 'kanto.termine'],
      evenementEnCours: { id: 'kanto.essai', etape: 2, file: ['kanto.suite', 'kanto.fin'] } };
    const avant = structuredClone(region);
    jeu.ecrireRegion(partie.id, 'kanto', region);
    const copie = jeu.importerPartie(jeu.exporterPartie(partie.id));
    expect(jeu.chargerRegion(copie.id, 'kanto')?.donnees).toEqual(avant);
    expect(region).toEqual(avant);
  });
});

describe('préférences de combat du compte', () => {
  it('lit un compte v3 sans les nouveaux champs sans écrire et résout les valeurs par défaut', () => {
    const { stockage, horloge, jeu } = contexte();
    jeu.creerPartie('Test');
    const compte = jeu.ecrireCompte({ ...compteInitial(), preferences: { sombre: true } });
    const avant = instantane(stockage);
    const session = ouvrirPartie({ stockage, horloge, genererId: () => 'nouvelle' });
    expect(jeu.chargerCompte()).toEqual(compte);
    expect(session.preferences).toMatchObject(reglages.depart.preferences);
    expect(instantane(stockage)).toEqual(avant);
    session.enregistrerPreferences(structuredClone(session.preferences));
    expect(instantane(stockage)).toEqual(avant);
  });
  it('supprime les préférences illisibles et retire les champs inconnus du bloc arrêt', () => {
    const arretAuto = reglages.depart.preferences.arretAuto;
    for (const cle of Object.keys(arretAuto)) {
      const incomplet = { ...arretAuto };
      Reflect.deleteProperty(incomplet, cle);
      for (const valeur of [incomplet, { ...arretAuto, [cle]: 1 }]) {
        const compte = { ...compteInitial(), preferences: { arretAuto: valeur } };
        validerDonneesCompte(compte);
        expect(compte.preferences).not.toHaveProperty('arretAuto');
      }
    }
    const illisible = { ...compteInitial(), preferences: { autoAttaque: 1 } };
    validerDonneesCompte(illisible);
    expect(illisible.preferences).not.toHaveProperty('autoAttaque');
    const inconnu = { ...compteInitial(), preferences: { arretAuto: { ...arretAuto, inconnu: true } } };
    validerDonneesCompte(inconnu);
    expect(inconnu.preferences.arretAuto).toEqual(arretAuto);
  });
  it('répare les diamants en entiers positifs ou nuls', () => {
    for (const diamants of [0, 15]) expect(() => validerDonneesCompte({ ...compteInitial(), diamants })).not.toThrow();
    for (const [diamants, attendu] of [[1.5, 1], [1e300, Number.MAX_SAFE_INTEGER], [-1, 0]]) {
      const compte = { ...compteInitial(), diamants };
      validerDonneesCompte(compte);
      expect(compte.diamants).toBe(attendu);
    }
  });
  it.each(['autoAttaque', 'autoClicLie', 'arretAuto'] as const)('résout séparément le champ facultatif %s', cle => {
    const { stockage, horloge, jeu } = contexte();
    const preferences = { autoAttaque: false, autoClicLie: false, arretAuto: { ...reglages.depart.preferences.arretAuto, actif: false } };
    jeu.ecrireCompte({ ...compteInitial(), preferences: { [cle]: preferences[cle] } });
    const session = ouvrirPartie({ stockage, horloge, genererId: () => 'nouvelle' });
    expect(session.preferences).toMatchObject({ ...reglages.depart.preferences, [cle]: preferences[cle] });
  });
  it.each([false, true])('enregistre puis relit les préférences sans doublon (compte présent : %s)', present => {
    const { stockage, horloge, jeu } = contexte();
    if (present) jeu.ecrireCompte({ ...compteInitial(), diamants: 18, succes: ['premier'],
      skins: ['rouge'], preferences: { sombre: true, sonActive: false } });
    const options = { stockage, horloge, genererId: () => 'nouvelle' };
    const session = ouvrirPartie(options);
    const preferences = { autoAttaque: false, autoClicLie: false, evolutionAuto: false, passerEclosions: true, relacherDoublons: true, notifications: false, balleChoisie: 'hyperball',
      arretAuto: { ...reglages.depart.preferences.arretAuto, rare: false } };
    const avant = structuredClone(preferences);
    const ecrire = vi.spyOn(stockage, 'ecrire');
    session.enregistrerPreferences(preferences);
    expect(preferences).toEqual(avant);
    expect(ecrire).toHaveBeenCalledTimes(1);
    expect(ecrire.mock.calls[0]![0]).toBe('pokiclicker:compte:local');
    const compte = jeu.chargerCompte()!;
    expect(compte.donnees).toEqual(present
      ? { ...compteInitial(), diamants: 18, succes: ['premier'], skins: ['rouge'],
        preferences: { sombre: true, sonActive: false, ...avant } }
      : { ...compteInitial(), preferences: avant });
    expect(ouvrirPartie(options).preferences).toMatchObject(avant);
    session.enregistrerPreferences(structuredClone(preferences));
    expect(ecrire).toHaveBeenCalledTimes(1);
    expect(jeu.chargerCompte()).toEqual(compte);
    preferences.arretAuto.rare = true;
    expect(ouvrirPartie(options).preferences.arretAuto.rare).toBe(false);
    expect(reglages.depart.preferences.arretAuto.rare).toBe(true);
  });
  it('relit la balle choisie et ignore une valeur inconnue ou illisible sans refuser le compte', () => {
    for (const [ecrite, attendue] of [['hyperball', 'hyperball'], ['balle-disparue', undefined], [42, undefined], [{ x: 1 }, undefined]] as const) {
      const { stockage, horloge, jeu } = contexte();
      jeu.ecrireCompte({ ...compteInitial(), preferences: { balleChoisie: ecrite as unknown as string } });
      const session = ouvrirPartie({ stockage, horloge, genererId: () => 'nouvelle' });
      expect(session.preferences.balleChoisie).toBe(attendue);
      expect(session.preferences.evolutionAuto).toBe(true);
      expect(session.preferences.passerEclosions).toBe(false);
      expect(session.preferences.relacherDoublons).toBe(false);
      expect(session.preferences.notifications).toBe(true);
    }
  });
});

describe('sauvegarde à trois niveaux', () => {
  it('initialise des données indépendantes avec les réglages de départ', () => {
    expect(regionInitiale('johto', 'johto.depart')).toMatchObject({ argent: reglages.depart.argent, etape: reglages.depart.etape });
    expect(partieInitiale('Essai')).toMatchObject({ regionCourante: 'kanto', regionsDebloquees: ['kanto'] });
    const premiere = compteInitial();
    premiere.succes.push('test');
    expect(compteInitial().succes).toEqual([]);
  });
  it('retrouve strictement compte, partie et région, avec révisions 1 puis 2 et dates injectées', () => {
    const { jeu, horloge } = contexte();
    const compte = { ...compteInitial(), diamants: 18, succes: ['premier'], skins: ['rouge'], preferences: { sombre: true, sonActive: false } };
    const partie = jeu.creerPartie('Épopée', 'kanto.bourg-palette');
    const donnees = { ...partie.donnees, pcGlobal: [pokemon], pokedexNational: [1], statistiques: { victoires: 10, argentTotalGagne: 500 } };
    const region: DonneesRegion = { ...regionInitiale('kanto', 'kanto.route-1'), equipe: [pokemon], especesShiny: [1], argent: 70,
      inventaire: { pokeball: 3 }, badges: ['roche'], bossVaincus: ['pierre'], objetsCles: ['carte'],
      quetes: ['chen'], drapeaux: ['intro'], evenementsJoues: ['depart'], ligueGagnee: 1 };
    expect(jeu.ecrireCompte(compte).revision).toBe(1);
    expect(partie.revision).toBe(1);
    expect(jeu.chargerRegion(partie.id, 'kanto')?.revision).toBe(1);
    horloge.avancer(1000);
    const ecrits = [jeu.ecrireCompte(compte), jeu.ecrirePartie(partie.id, donnees), jeu.ecrireRegion(partie.id, 'kanto', region)];
    expect(ecrits.map(e => e.revision)).toEqual([2, 2, 2]);
    expect(ecrits.map(e => e.ecritLe)).toEqual(Array(3).fill('2026-10-23T00:00:01.000Z'));
    expect(jeu.chargerCompte()).toEqual(ecrits[0]);
    expect(jeu.chargerPartie(partie.id)).toEqual(ecrits[1]);
    expect(jeu.chargerRegion(partie.id, 'kanto')).toEqual(ecrits[2]);
    expect(jeu.chargerCompte()?.donnees).toEqual(compte);
    expect(jeu.chargerPartie(partie.id)?.donnees).toEqual(donnees);
    expect(jeu.chargerRegion(partie.id, 'kanto')?.donnees).toEqual(region);
    expect(etatMondeDe(region)).toEqual({ badges: ['roche'], bossVaincus: ['pierre'], objets: ['carte'], quetes: ['chen'], drapeaux: ['intro'] });
    expect(versMembreEquipe(pokemon)).toEqual({ numero: 1, niveau: 5, shiny: true, bonheur: 20, pierreEternelle: true, calcium: 2 });
  });
  it('renvoie null pour un niveau absent et liste les parties par date décroissante', () => {
    const { jeu, horloge, stockage } = contexte();
    expect(jeu.chargerCompte()).toBeNull();
    expect(jeu.chargerPartie('absente')).toBeNull();
    expect(jeu.chargerRegion('absente', 'kanto')).toBeNull();
    const premiere = jeu.creerPartie('Première');
    horloge.avancer(1000);
    const seconde = jeu.creerPartie('Seconde');
    const avant = instantane(stockage);
    expect(jeu.listerParties()).toEqual([seconde, premiere].map(p => ({ id: p.id, nom: p.donnees.nom, regionCourante: 'kanto', ecritLe: p.ecritLe })));
    jeu.chargerPartie(premiere.id);
    jeu.chargerRegion(premiere.id, 'kanto');
    jeu.exporterPartie(premiere.id);
    expect(instantane(stockage)).toEqual(avant);
  });
  it.each(['partie', 'region'] as const)('refuse exactement un conflit de révision (%s), sans écrire', niveau => {
    const { jeu, stockage } = contexte();
    const p = jeu.creerPartie('Test');
    const avant = instantane(stockage);
    const ecrire = (revisionAttendue: number) => niveau === 'partie'
      ? jeu.ecrirePartie(p.id, p.donnees, { revisionAttendue })
      : jeu.ecrireRegion(p.id, 'kanto', regionInitiale('kanto', 'kanto.route-1'), { revisionAttendue });
    expect(() => ecrire(0)).toThrowError(new Error('Conflit : cette sauvegarde a changé depuis ta dernière lecture.'));
    expect(instantane(stockage)).toEqual(avant);
    expect(ecrire(1).revision).toBe(2);
  });
  it('isole les régions et supprime uniquement les clés de la partie choisie', () => {
    const { jeu, stockage } = contexte();
    const p = jeu.creerPartie('Première');
    const autre = jeu.creerPartie('Seconde');
    jeu.ecrireCompte(compteInitial());
    stockage.ecrire(`pokiclicker:region:${p.id}:johto`, '{}');
    const cleJohto = `pokiclicker:region:${p.id}:johto`;
    const johto = stockage.lire(cleJohto);
    jeu.ecrireRegion(p.id, 'kanto', { ...regionInitiale('kanto', 'kanto.route-1'), argent: 35 });
    expect(stockage.lire(cleJohto)).toBe(johto);
    const autres = instantane(stockage).filter(([cle]) => !cle?.includes(`:${p.id}`));
    jeu.supprimerPartie(p.id);
    expect(instantane(stockage)).toEqual(autres);
    expect(jeu.chargerPartie(autre.id)).toEqual(autre);
  });
  it('refuse un identifiant généré déjà utilisé, sans remplacer de données', () => {
    const { stockage, horloge } = contexte();
    const jeu = creerGestionnaire({ stockage, horloge, genererId: () => 'fixe' });
    const p = jeu.creerPartie('Première');
    const avant = instantane(stockage);
    expect(() => jeu.creerPartie('Deuxième')).toThrow('Identifiant de partie déjà utilisé');
    expect(() => jeu.importerPartie(jeu.exporterPartie(p.id))).toThrow('Identifiant de partie déjà utilisé');
    expect(instantane(stockage)).toEqual(avant);
  });
});

describe('chargement sûr et import', () => {
  it.each(['compte', 'partie', 'region'] as const)('lit la version 1 du niveau %s sans aucune écriture', niveau => {
    const { stockage, horloge } = contexte();
    // La fixture de migration contient volontairement un champ inconnu, interdit au chargement.
    const region = structuredClone(regionV1);
    Reflect.deleteProperty(region.donnees, 'futur');
    const attendue = structuredClone(regionV3);
    Reflect.deleteProperty(attendue.donnees, 'futur');
    const sources = { compte: compteV1, partie: v1, region };
    const attendus = { compte: compteV3, partie: v3, region: attendue };
    const cles = { compte: 'pokiclicker:compte:local', partie: `pokiclicker:partie:${v1.id}`,
      region: `pokiclicker:region:${v1.id}:kanto` };
    const texte = `  ${JSON.stringify(sources[niveau])}\n`;
    stockage.ecrire(cles[niveau], texte);
    const ecrire = vi.spyOn(stockage, 'ecrire');
    const supprimer = vi.spyOn(stockage, 'supprimer');
    const jeu = creerGestionnaire({ stockage, horloge, genererId: () => 'nouvelle' });
    const lire = () => niveau === 'compte' ? jeu.chargerCompte()
      : niveau === 'partie' ? jeu.chargerPartie(v1.id) : jeu.chargerRegion(v1.id, 'kanto');
    expect(lire()).toEqual(attendus[niveau]);
    expect(lire()).toEqual(attendus[niveau]);
    expect(stockage.lire(cles[niveau])).toBe(texte);
    expect(ecrire).not.toHaveBeenCalled();
    expect(supprimer).not.toHaveBeenCalled();
  });
  it.each(['compte', 'partie', 'region'] as const)('refuse la version 7 du niveau %s sans écriture', niveau => {
    const { stockage, horloge } = contexte();
    const source = { compte: compteV1, partie: v1, region: regionV1 }[niveau];
    const cle = niveau === 'compte' ? 'pokiclicker:compte:local'
      : niveau === 'partie' ? `pokiclicker:partie:${v1.id}` : `pokiclicker:region:${v1.id}:kanto`;
    const texte = JSON.stringify({ ...source, version: 7 });
    stockage.ecrire(cle, texte);
    const ecrire = vi.spyOn(stockage, 'ecrire');
    const supprimer = vi.spyOn(stockage, 'supprimer');
    const jeu = creerGestionnaire({ stockage, horloge, genererId: () => 'nouvelle' });
    const lire = () => niveau === 'compte' ? jeu.chargerCompte()
      : niveau === 'partie' ? jeu.chargerPartie(v1.id) : jeu.chargerRegion(v1.id, 'kanto');
    expect(lire).toThrowError(new Error("Cette sauvegarde vient d'une version plus récente du jeu."));
    expect(stockage.lire(cle)).toBe(texte);
    expect(ecrire).not.toHaveBeenCalled();
    expect(supprimer).not.toHaveBeenCalled();
  });
  it('importe la fixture d’export en version 1 vers les données figées de version 6', () => {
    const { jeu } = contexte();
    const attendue = structuredClone(regionV3.donnees);
    Reflect.deleteProperty(attendue, 'futur');
    const fichier = structuredClone(exportV1);
    fichier.partie.donnees.pcGlobal[0]!.uid = 'pikachu-global';
    Reflect.deleteProperty(fichier.regions[0]!.donnees, 'futur');
    const { id } = jeu.importerPartie(JSON.stringify(fichier));
    const partieAttendue = structuredClone(v3.donnees);
    partieAttendue.pcGlobal[0]!.uid = 'pikachu-global';
    expect(jeu.chargerPartie(id)).toMatchObject({ version: 6, donnees: partieAttendue });
    expect(jeu.chargerPartie(id)?.donnees).toEqual(partieAttendue);
    expect(jeu.chargerRegion(id, 'kanto')).toMatchObject({ version: 6, donnees: attendue });
    expect(jeu.chargerRegion(id, 'kanto')?.donnees).toEqual(attendue);
  });
  it.each(['fichier', 'partie', 'region'] as const)('refuse un export v1 contenant une version 7 (%s) sans appeler le stockage en écriture', cible => {
    const { stockage, horloge } = contexte();
    const ecrire = vi.spyOn(stockage, 'ecrire');
    const supprimer = vi.spyOn(stockage, 'supprimer');
    const genererId = vi.fn(() => 'nouvelle');
    const jeu = creerGestionnaire({ stockage, horloge, genererId });
    const fichier = structuredClone(exportV1);
    if (cible === 'fichier') fichier.version = 7;
    if (cible === 'partie') fichier.partie.version = 7;
    if (cible === 'region') fichier.regions[0]!.version = 7;
    expect(() => jeu.importerPartie(JSON.stringify(fichier))).toThrowError(
      new Error("Cette sauvegarde vient d'une version plus récente du jeu."));
    expect(ecrire).not.toHaveBeenCalled();
    expect(supprimer).not.toHaveBeenCalled();
    expect(genererId).not.toHaveBeenCalled();
  });
  it('refuse une version future avec le message exact et préserve chaque octet', () => {
    const { jeu, stockage } = contexte();
    const p = jeu.creerPartie('Test');
    const texte = `  ${JSON.stringify({ ...p, version: 99 })}\n`;
    stockage.ecrire(cle, texte);
    expect(() => jeu.chargerPartie(p.id)).toThrowError(new Error("Cette sauvegarde vient d'une version plus récente du jeu."));
    expect(() => jeu.ecrirePartie(p.id, p.donnees)).toThrowError(new Error("Cette sauvegarde vient d'une version plus récente du jeu."));
    expect(stockage.lire(cle)).toBe(texte);
  });
  it.each(['tronque', 'sans-donnees', 'niveau', 'version', 'date', 'identifiant', 'donnees'])('répare le champ inconnu ou refuse la corruption (%s), sans écriture', cas => {
    const { jeu, stockage } = contexte();
    const p = jeu.creerPartie('Test');
    const sansDonnees: Partial<typeof p> = { ...p };
    delete sansDonnees.donnees;
    const valeurs = { tronque: '{"version":', 'sans-donnees': JSON.stringify(sansDonnees),
      niveau: JSON.stringify({ ...p, niveau: 'region' }), version: JSON.stringify({ ...p, version: 1.5 }),
      date: JSON.stringify({ ...p, ecritLe: 'hier' }), identifiant: JSON.stringify({ ...p, id: 'autre' }),
      donnees: JSON.stringify({ ...p, donnees: { ...p.donnees, argent: 4 } }) };
    stockage.ecrire(cle, valeurs[cas as keyof typeof valeurs]);
    const avant = instantane(stockage);
    if (cas === 'donnees') expect(jeu.chargerPartie(p.id)?.donnees).toEqual(p.donnees);
    else expect(() => jeu.chargerPartie(p.id)).toThrow('Cette sauvegarde est illisible.');
    expect(instantane(stockage)).toEqual(avant);
  });
  it('migre au chargement sans écrire, puis écrit la version courante explicitement', () => {
    const { jeu, stockage } = contexte();
    migrationsParDefaut[0] = donnees => {
      const { nomPartie, ...reste } = donnees as Record<string, unknown>;
      return { ...reste, nom: nomPartie };
    };
    const texte = JSON.stringify(v0);
    const ancienneCle = `pokiclicker:partie:${v0.id}`;
    stockage.ecrire(ancienneCle, texte);
    const lue = jeu.chargerPartie(v0.id);
    expect(lue).toEqual(v3);
    expect(stockage.lire(ancienneCle)).toBe(texte);
    expect(jeu.ecrirePartie(v0.id, lue!.donnees)).toMatchObject({ version: 6, revision: 8 });
  });
  it('exporte et importe toutes les régions sous un nouvel identifiant sans information de compte', () => {
    const { jeu, stockage } = contexte();
    jeu.ecrireCompte({ ...compteInitial(), diamants: 42 });
    const p = jeu.creerPartie('Aventure');
    jeu.ecrirePartie(p.id, { ...p.donnees, pcGlobal: [{ ...pokemon, uid: 'global' }], regionsDebloquees: ['kanto'] });
    jeu.ecrireRegion(p.id, 'kanto', { ...regionInitiale('kanto', 'kanto.route-1'), equipe: [pokemon], argent: 99,
      pc: [{ ...pokemon, uid: 'pc', numero: 100, sexe: 'sansSexe', favori: true }], ameliorations: ['chaussures'],
      jalonsRecus: [10, 20], starterId: 1, statistiques: { eliminations: 45, argentTotalGagne: 987 },
      chronos: { finRepousse: 1000, finSuperRepousse: 2000, finBoostAttaque: 3000,
        finBoostAttaqueSpeciale: 4000, rechargeFauchage: 5000 },
      pension: { parents: [{ ...pokemon, uid: 'parent-1' }, { ...pokemon, uid: 'parent-2', sexe: 'male' }],
        oeufs: [{ ...pokemon, uid: 'oeuf', oeuf: { pasRestants: 6, pasMax: 10 } }], emplacementsOeuf: 3 },
      jetons: 53, arretAuto: { commun: true, peuCommun: true, rare: false, tresRare: false,
        legendaire: false, shiny: false, nouveau: false } });
    const texte = jeu.exporterPartie(p.id);
    const fichier = JSON.parse(texte);
    expect(fichier.version).toBe(6);
    expect(fichier.partie.version).toBe(6);
    expect(fichier.regions.every((r: { version: number }) => r.version === 6)).toBe(true);
    function verifier(v: unknown) {
      if (typeof v === 'string') {
        expect(v).not.toMatch(/mail|compte|local/i);
      } else if (v && typeof v === 'object') {
        for (const [cle, valeur] of Object.entries(v)) { verifier(cle); verifier(valeur); }
      }
    }
    verifier(fichier);
    expect(texte).not.toMatch(/mail|compte|local/i);
    const avant = instantane(stockage);
    const importe = jeu.importerPartie(texte);
    expect(importe.id).not.toBe(p.id);
    expect(jeu.chargerPartie(importe.id)?.donnees).toEqual(jeu.chargerPartie(p.id)?.donnees);
    expect(jeu.chargerPartie(importe.id)?.revision).toBe(1);
    for (const region of ['kanto']) {
      expect(jeu.chargerRegion(importe.id, region)?.donnees).toEqual(jeu.chargerRegion(p.id, region)?.donnees);
      expect(jeu.chargerRegion(importe.id, region)?.revision).toBe(1);
    }
    for (const [cle, valeur] of avant) expect(stockage.lire(cle!)).toBe(valeur);
  });
  it.each(['tronque', 'partie', 'region', 'doublon', 'absente', 'format', 'version'])('valide tout un import corrompu (%s) avant toute écriture', cas => {
    const { jeu, stockage } = contexte();
    const p = jeu.creerPartie('Partie en cours');
    const fichier = JSON.parse(jeu.exporterPartie(p.id));
    if (cas === 'partie') delete fichier.partie.donnees;
    if (cas === 'region') fichier.regions.push({ ...fichier.regions[0], donnees: { argent: -1 } });
    if (cas === 'doublon') fichier.regions.push(fichier.regions[0]);
    if (cas === 'absente') fichier.regions = [];
    if (cas === 'format') fichier.format = 'ancien-jeu';
    if (cas === 'version') fichier.version = 0.5;
    const avant = instantane(stockage);
    expect(() => jeu.importerPartie(cas === 'tronque' ? '{' : JSON.stringify(fichier)))
      .toThrow("Ce fichier n'est pas une sauvegarde de partie valide.");
    expect(instantane(stockage)).toEqual(avant);
  });
  it('refuse exactement un fichier futur et ne change rien', () => {
    const { jeu, stockage } = contexte();
    const p = jeu.creerPartie('Test');
    const fichier = JSON.parse(jeu.exporterPartie(p.id));
    const avant = instantane(stockage);
    for (const cible of [fichier, fichier.partie, fichier.regions[0]]) {
      cible.version = 7;
      expect(() => jeu.importerPartie(JSON.stringify(fichier))).toThrowError(
        new Error("Cette sauvegarde vient d'une version plus récente du jeu."));
      cible.version = 6;
    }
    expect(instantane(stockage)).toEqual(avant);
  });
  it('importe une version fictive ancienne quand une migration est disponible', () => {
    const { jeu } = contexte();
    const p = jeu.creerPartie('Test');
    const fichier = JSON.parse(jeu.exporterPartie(p.id));
    fichier.version = 0;
    fichier.partie = v0;
    migrationsParDefaut[0] = donnees => {
      const { nomPartie, ...reste } = donnees as Record<string, unknown>;
      return { ...reste, nom: nomPartie };
    };
    const { id } = jeu.importerPartie(JSON.stringify(fichier));
    expect(jeu.chargerPartie(id)?.donnees).toEqual(v3.donnees);
  });
  it('garde le module et ses voisins de production indépendants du navigateur', () => {
    const dossier = new URL('.', import.meta.url);
    const fichiers = readdirSync(dossier).filter(nom => nom.startsWith('sauvegarde') && !nom.endsWith('.test.ts'));
    for (const nom of fichiers) expect(readFileSync(new URL(nom, dossier), 'utf8')).not.toMatch(/localStorage|window/);
    expect(readFileSync(new URL('migrations/index.ts', dossier), 'utf8')).not.toMatch(/localStorage|window/);
  });
});

describe('validation du schéma de version 6', () => {
  it.each([
    [{ sexe: 'inconnu' }, 'Sexe invalide : inconnu'],
    [{ oeuf: { pasRestants: 11, pasMax: 10 } }, { oeuf: { pasRestants: 10, pasMax: 10 } }],
    [{ oeuf: { pasRestants: 0, pasMax: 0 } }, 'Œuf invalide : Entier strictement positif attendu'],
    [{ oeuf: { pasRestants: -1, pasMax: 10 } }, { oeuf: { pasRestants: 0, pasMax: 10 } }],
    [{ oeuf: { pasRestants: 0.5, pasMax: 10 } }, { oeuf: { pasRestants: 0, pasMax: 10 } }],
    [{ oeuf: { pasRestants: 0, pasMax: 1.5 } }, 'Œuf invalide : Entier attendu'],
    [{ oeuf: { pasRestants: 0, pasMax: 1, inconnu: true } }, { oeuf: { pasRestants: 0, pasMax: 1 } }],
    [{ oeuf: { pasRestants: 0 } }, 'Œuf invalide : Champ manquant : pasMax'],
    [{ favori: 'oui' }, 'Booléen attendu'],
    [{ inconnu: true }, {}],
  ])('répare le Pokémon ou conserve le refus de corruption (%j)', (modification, attendu) => {
    const copie = structuredClone({ ...pokemon, ...modification });
    if (typeof attendu === 'string') expect(() => validerPokemonPossede(copie)).toThrow(attendu);
    else {
      validerPokemonPossede(copie);
      expect(copie).toEqual({ ...pokemon, ...attendu });
    }
  });
  it.each(['male', 'femelle', 'sansSexe'])('accepte le sexe %s et les bornes des pas d’œuf', sexe => {
    for (const pasRestants of [0, 10]) {
      expect(() => validerPokemonPossede({ ...pokemon, numero: sexe === 'sansSexe' ? 100 : pokemon.numero,
        sexe, oeuf: { pasRestants, pasMax: 10 } })).not.toThrow();
    }
  });
  it.each([
    [{ jetons: -1 }, { jetons: 0 }],
    [{ jetons: 0.5 }, { jetons: 0 }],
    [{ starterId: '1' }, 'Nombre positif ou nul attendu'],
    [{ starterId: 0 }, 'Entier strictement positif attendu'],
    [{ starterId: 1.5 }, 'Entier attendu'],
    [{ pc: [null] }, 'Objet attendu'],
    [{ ameliorations: [1] }, 'Texte attendu'],
    [{ jalonsRecus: [0] }, { jalonsRecus: [0] }],
    [{ statistiques: { eliminations: -1, argentTotalGagne: 0 } }, { statistiques: { eliminations: 0, argentTotalGagne: 0 } }],
    [{ statistiques: { eliminations: 0, argentTotalGagne: Infinity } }, 'Nombre attendu'],
    [{ pension: { parents: [{ ...pokemon }, { ...pokemon }, { ...pokemon }], oeufs: [], emplacementsOeuf: 1 } }, {
      pension: { parents: [{ ...pokemon, uid: `${pokemon.uid}~2` }, { ...pokemon, uid: `${pokemon.uid}~3` }], oeufs: [], emplacementsOeuf: 1 },
      pc: [pokemon] }],
    [{ pension: { parents: [], oeufs: [pokemon], emplacementsOeuf: 1 } }, {
      pension: { parents: [], oeufs: [], emplacementsOeuf: 1 }, pc: [pokemon] }],
    [{ pension: { parents: [], oeufs: [], emplacementsOeuf: 0 } }, { pension: { parents: [], oeufs: [], emplacementsOeuf: 1 } }],
    [{ pension: { parents: [], oeufs: [], emplacementsOeuf: 1.5 } }, { pension: { parents: [], oeufs: [], emplacementsOeuf: 1 } }],
    [{ pension: { parents: [], oeufs: [], emplacementsOeuf: 6 } }, { pension: { parents: [], oeufs: [], emplacementsOeuf: reglages.pension.emplacementsMax } }],
    [{ pension: { parents: [], oeufs: [
      { ...pokemon, oeuf: { pasRestants: 25, pasMax: 25 } },
      { ...pokemon, uid: 'autre-oeuf', oeuf: { pasRestants: 25, pasMax: 25 } },
    ], emplacementsOeuf: 1 } }, { pension: { parents: [], oeufs: [
      { ...pokemon, oeuf: { pasRestants: 25, pasMax: 25 } },
      { ...pokemon, uid: 'autre-oeuf', oeuf: { pasRestants: 25, pasMax: 25 } },
    ], emplacementsOeuf: 2 } }],
    [{ inconnu: true }, {}],
    [{ arretAuto: {} }, 'Champ manquant : commun'],
    [{ chronos: {} }, 'Champ manquant : finRepousse'],
  ])('répare la région ou conserve le refus de corruption (%j)', (modification, attendu) => {
    const depart = regionInitiale('kanto', 'kanto.route-1');
    const copie = structuredClone({ ...depart, ...modification });
    if (typeof attendu === 'string') expect(() => validerDonneesRegion(copie)).toThrow(attendu);
    else {
      validerDonneesRegion(copie);
      expect(copie).toEqual({ ...depart, ...attendu });
    }
  });
  it('exige tous les champs du schéma et isole profondément les valeurs de départ', () => {
    const region = regionInitiale('kanto', 'kanto.route-1');
    for (const cle of Object.keys(region)) {
      const incomplet = { ...region };
      Reflect.deleteProperty(incomplet, cle);
      expect(() => validerDonneesRegion(incomplet)).toThrow(`Champ manquant : ${cle}`);
    }
    for (const cle of ['sexe', 'favori']) {
      const incomplet = { ...pokemon };
      Reflect.deleteProperty(incomplet, cle);
      expect(() => validerPokemonPossede(incomplet)).toThrow(`Champ manquant : ${cle}`);
    }
    region.pc.push(pokemon);
    region.pension.parents.push(pokemon);
    region.chronos.finRepousse = 123;
    region.arretAuto.rare = false;
    const autre = regionInitiale('kanto', 'kanto.route-1');
    expect(autre).toMatchObject(reglages.depart.region);
    expect(autre.pension.emplacementsOeuf).toBe(1);
  });
  it('répare les chronos finis, refuse les types corrompus et retire les champs supplémentaires', () => {
    const region = regionInitiale('kanto', 'kanto.route-1');
    for (const cle of Object.keys(region.chronos)) {
      for (const valeur of [-1, 0.5, Infinity, '0']) {
        const copie = { ...region, chronos: { ...region.chronos, [cle]: valeur } };
        if (typeof valeur === 'number' && Number.isFinite(valeur)) {
          validerDonneesRegion(copie);
          expect(copie.chronos).toHaveProperty(cle, 0);
        } else expect(() => validerDonneesRegion(copie)).toThrow(/attendu/);
      }
    }
    for (const cle of Object.keys(region.arretAuto)) {
      expect(() => validerDonneesRegion({ ...region, arretAuto: { ...region.arretAuto, [cle]: 1 } })).toThrow('Booléen attendu');
    }
    for (const cle of ['chronos', 'arretAuto', 'pension', 'statistiques'] as const) {
      const copie = { ...region, [cle]: { ...region[cle], inconnu: true } };
      validerDonneesRegion(copie);
      expect(copie[cle]).toEqual(region[cle]);
    }
    expect(() => validerDonneesRegion({ ...region, starterId: 1 })).not.toThrow();
  });
});

it('abandonne la visite d’un ancien Parc Safari, valide ou mal formée, sans toucher au reste', () => {
  for (const visite of [{ pas: 10, balles: 5, captures: 0 }, 'illisible']) {
    const region = { ...regionInitiale('kanto', 'kanto.route-1'), argent: 1234, equipe: [{ ...pokemon }], safariEnCours: visite };
    expect(() => validerDonneesRegion(region)).not.toThrow();
    expect(region).not.toHaveProperty('safariEnCours');
    expect(region.argent).toBe(1234);
    expect(region.equipe).toEqual([pokemon]);
  }
});
