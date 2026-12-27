import type React from 'react';

/** Event pointer agar efek tekan-masuk langsung aktif di HP (anti delay :active) */
export const menuPressEvents = {
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.dataset.pressed = 'true';
  },
  onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.dataset.pressed = 'false';
  },
  onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.dataset.pressed = 'false';
  },
  onPointerCancel: (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.dataset.pressed = 'false';
  },
};

/**
 * Menjalankan efek tekan-masuk + pantulan spring dulu sebelum pindah layar,
 * supaya animasinya beneran kelihatan di HP & PC.
 */
export function runMenuPress(
  el: HTMLElement | null,
  action: () => void,
  delayMs = 190,
): void {
  if (!el) {
    action();
    return;
  }
  if (el.dataset.pressBusy === '1') return;
  el.dataset.pressBusy = '1';
  el.dataset.pressed = 'true';

  window.setTimeout(() => {
    el.dataset.pressed = 'false';
  }, 45);

  window.setTimeout(() => {
    delete el.dataset.pressBusy;
    action();
  }, delayMs);
}
