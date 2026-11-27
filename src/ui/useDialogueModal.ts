import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject, type SyntheticEvent } from 'react';

export function useDialogueModal(action?: () => void) {
  const dialogueRef = useRef<HTMLDialogElement>(null);
  const fermer = () => dialogueRef.current?.close?.();
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (action) action();
    else fermer();
  };
  return { dialogueRef, fermer, onCancel };
}

function ouvrir(dialogueRef: RefObject<HTMLDialogElement | null>, focaliser: (fenetre: HTMLDialogElement) => void) {
  const origine = document.activeElement;
  const fenetre = dialogueRef.current!;
  if (fenetre.showModal) fenetre.showModal();
  else fenetre.open = true;
  focaliser(fenetre);
  return () => {
    fenetre.close?.();
    if (origine instanceof HTMLElement && origine.isConnected) origine.focus();
  };
}

export function useDialogueModalMonte(action: () => void, focusInitial: (fenetre: HTMLDialogElement) => void) {
  const dialogue = useDialogueModal(action);
  const { dialogueRef } = dialogue;
  const focaliser = useEffectEvent(focusInitial);
  useEffect(() => ouvrir(dialogueRef, focaliser), [dialogueRef]);
  return dialogue;
}

export function useDialogueModalMonteLayout(action: () => void) {
  const dialogue = useDialogueModal(action);
  const { dialogueRef } = dialogue;
  useLayoutEffect(() => ouvrir(dialogueRef, () => {}), [dialogueRef]);
  return dialogue;
}
