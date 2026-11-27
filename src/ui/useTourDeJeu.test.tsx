// @vitest-environment jsdom
import { StrictMode, useEffect } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useTourDeJeu } from './casino-interface';

afterEach(() => { cleanup(); vi.useRealTimers(); });

it('garde un verrou synchrone entre les rendus et le libère au moment choisi', () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(useTourDeJeu);
  const verrou = result.current.actifRef;
  const jouer = vi.fn();
  const lancer = () => {
    if (result.current.actifRef.current) return;
    result.current.actifRef.current = true;
    jouer();
    result.current.attendre(() => { result.current.actifRef.current = false; }, 100);
  };
  expect(verrou.current).toBe(false);
  lancer(); lancer();
  expect(jouer).toHaveBeenCalledTimes(1);
  rerender();
  expect(result.current.actifRef).toBe(verrou);
  expect(verrou.current).toBe(true);
  act(() => vi.advanceTimersByTime(100));
  lancer();
  expect(jouer).toHaveBeenCalledTimes(2);
});

it('annule au démontage les délais imbriqués, intervalles et animations sans rappel', () => {
  vi.useFakeTimers();
  const { result, unmount } = renderHook(useTourDeJeu);
  const suite = vi.fn(), defiler = vi.fn(), cancel = vi.fn();
  result.current.animationsRef.current.push({ cancel } as unknown as Animation);
  result.current.repeter(defiler, 5);
  result.current.attendre(() => { result.current.attendre(suite, 100); }, 10);
  act(() => vi.advanceTimersByTime(10));
  expect(defiler).toHaveBeenCalledTimes(2);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
  expect(cancel).toHaveBeenCalledTimes(1);
  act(() => vi.runAllTimers());
  expect(suite).not.toHaveBeenCalled();
  expect(defiler).toHaveBeenCalledTimes(2);
});

it('peut annuler un tour et programmer le suivant après le nettoyage en mode strict', () => {
  vi.useFakeTimers();
  const suite = vi.fn();
  const { result } = renderHook(() => {
    const tour = useTourDeJeu();
    const { attendre } = tour;
    useEffect(() => { attendre(suite, 100); }, [attendre]);
    return tour;
  }, { wrapper: StrictMode });
  expect(vi.getTimerCount()).toBe(1);
  result.current.annuler();
  expect(vi.getTimerCount()).toBe(0);
  result.current.attendre(suite, 100);
  act(() => vi.advanceTimersByTime(100));
  expect(suite).toHaveBeenCalledTimes(1);
});
