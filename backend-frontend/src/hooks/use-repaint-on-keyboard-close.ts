import { useEffect, type RefObject } from 'react';

export { useRepaintOnKeyboardClose };

// -------------------------------------------------------------------
// Works around an Android Chrome paint bug seen on ExpenseForm: with
// the focus on a numeric field, closing the on-screen keyboard left
// everything below the field unpainted (blank) until the screen was
// touched. The content is there — it just isn't redrawn.
//
// The visual viewport shrinks while the keyboard opens and grows back
// when it closes, firing several resize events during the animation.
// Once they settle and the viewport has grown by more than
// KEYBOARD_MIN_PX (so the URL bar showing/hiding doesn't count):
//   1. blur the focused field inside the element — the keyboard is
//      gone, so editing is over; the bug only shows while a field
//      stays focused with no keyboard;
//   2. promote the element to its own compositing layer for a couple
//      of frames and drop it again, forcing Chrome to re-raster it.
// -------------------------------------------------------------------
const SETTLE_MS = 150;
const KEYBOARD_MIN_PX = 150;

function useRepaintOnKeyboardClose(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;

    // Height at the last settled state (keyboard fully open or closed)
    let settledHeight = viewport.height;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    const repaint = (el: HTMLElement) => {
      el.style.transform = 'translateZ(0)';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.style.transform = '';
        });
      });
    };

    const onSettled = () => {
      const grownBy = viewport.height - settledHeight;
      settledHeight = viewport.height;
      if (grownBy <= KEYBOARD_MIN_PX) return;

      const el = ref.current;
      if (!el) return;

      const active = document.activeElement;
      if (active instanceof HTMLElement && el.contains(active)) {
        active.blur();
      }
      repaint(el);
    };

    const onResize = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(onSettled, SETTLE_MS);
    };

    viewport.addEventListener('resize', onResize);
    return () => {
      viewport.removeEventListener('resize', onResize);
      clearTimeout(settleTimer);
    };
  }, [ref]);
}
