import messages from '../../data/messages.json';
import type { ResultatEquipe } from './equipe';
import { reglages } from './reglages';
import { POKE_POUPEE } from './objets-utilisation';
import type { DonneesRegion } from './sauvegarde-types';
import { estZoneDeLigue } from './ligue';

type Chronos = DonneesRegion['chronos'];
type ResultatObjet = (ResultatEquipe & { ok: true; message: string }) | { ok: false; raison: string };
const effets = Object.entries(reglages.objetsActifs.temporises).map(([id, effet]) =>
  [id, effet] as const);

export function clesActives(chronos: Chronos): string[] {
  return effets.filter(([, effet]) => chronos[effet.chrono] > 0).map(([, effet]) => effet.cle);
}

export function restants(chronos: Chronos): { id: string; pastille: string; restantS: number }[] {
  return effets.filter(([, effet]) => chronos[effet.chrono] > 0).map(([id, effet]) => ({
    id, pastille: effet.pastille, restantS: Math.ceil(chronos[effet.chrono] / 1000),
  }));
}

export function utiliserTemporise(region: DonneesRegion, id: string): ResultatObjet {
  const effet = effets.find(([cle]) => cle === id)?.[1];
  if (!effet) return { ok: false, raison: 'Objet invalide !' };
  const stock = region.inventaire[id] ?? 0;
  if (stock <= 0) return { ok: false, raison: messages.objets.quantiteInvalide };
  return {
    ok: true, message: effet.message,
    region: {
      ...region,
      inventaire: { ...region.inventaire, [id]: stock - 1 },
      chronos: {
        ...region.chronos,
        [effet.chrono]: region.chronos[effet.chrono] + reglages.objetsActifs.dureeMs,
      },
    },
  };
}

export function refusPoupee(region: DonneesRegion, zoneId: string): string | undefined {
  if (estZoneDeLigue(zoneId) || !region.bossVaincus.includes(zoneId)) return 'Boss non vaincu !';
  if ((region.inventaire[POKE_POUPEE] ?? 0) <= 0) return messages.objets.quantiteInvalide;
}

export function utiliserPoupee(region: DonneesRegion, zoneId: string): ResultatObjet {
  const raison = refusPoupee(region, zoneId);
  if (raison) return { ok: false, raison };
  return {
    ok: true, message: 'Boss invoqué !',
    region: { ...region, inventaire: { ...region.inventaire, [POKE_POUPEE]: (region.inventaire[POKE_POUPEE] ?? 0) - 1 } },
  };
}

export function etatFauchage(region: DonneesRegion, boss: boolean): {
  possede: boolean; raison: string | undefined; rechargeS: number;
} {
  const possede = region.ameliorations.includes('falseSwipe');
  // Plafonné à la durée actuelle : une sauvegarde faite avec une recharge plus longue n'attend pas l'ancien délai.
  const restantMs = Math.min(region.chronos.rechargeFauchage, reglages.objetsActifs.rechargeFauchageMs);
  const rechargeS = Math.max(0, Math.ceil(restantMs / 1000));
  const raison = !possede ? 'Nécessite la CT Fauchage.'
    : boss ? 'Inutile sur un boss !' : rechargeS > 0 ? `Recharge : ${rechargeS} s` : undefined;
  return { possede, raison, rechargeS };
}

export function declencherRecharge(region: DonneesRegion): DonneesRegion {
  return {
    ...region,
    chronos: { ...region.chronos, rechargeFauchage: reglages.objetsActifs.rechargeFauchageMs },
  };
}
