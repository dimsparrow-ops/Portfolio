import { gsap, ease, dur, reduced, finePointer, rise, splitWords, typer, hoverLabel, type Destroy } from './motion';

/** Services (leoleo.studio): big list, hovered line shifts, preview follows cursor. */
export function initServices(root: HTMLElement): Destroy {
  const list = root.querySelector<HTMLElement>('[data-svc-list]')!;
  const desc = root.querySelector<HTMLElement>('[data-svc-desc]')!;
  // typed live on hover; the box grows line by line with the text
  const { write, kill } = typer(desc.querySelector<HTMLElement>('[data-svc-typed]')!);
  const items = Array.from(list.querySelectorAll<HTMLElement>('.svc-item'));
  const spans = items.map((it) => it.querySelector<HTMLElement>('span')!);
  // same masked word rise as About: line by line, words inside each line
  const words = spans.map(splitWords);
  if (!reduced) {
    gsap.set(words.flat(), { yPercent: 110 });
    const tl = gsap.timeline({ delay: 0.1 });
    words.forEach((line, i) => tl.to(line, rise(line, 0.3), i * 0.09));
  }
  if (!finePointer()) return () => gsap.killTweensOf([...spans, ...words.flat()]);

  const ABOVE = 90; // px the box hangs above the pointer
  const tag = hoverLabel(desc, (y) => y - ABOVE);
  const onMove = (e: PointerEvent) => tag.follow(e.clientX, e.clientY);
  const offs = items.map((it, i) => {
    const span = spans[i];
    const enter = () => {
      if (it.classList.contains('is-hover')) return;
      list.classList.add('is-hovering');
      it.classList.add('is-hover');
      write(it.dataset.text ?? '');
      // overwrite: a quick flick in and out would otherwise leave this longer show tween running past the hide
      gsap.to(span, { x: 28, duration: dur.base, ease: ease.out, overwrite: 'auto' });
      tag.show();
    };
    const leave = () => {
      it.classList.remove('is-hover');
      list.classList.remove('is-hovering');
      gsap.to(span, { x: 0, duration: dur.base, ease: ease.out, overwrite: 'auto' });
      tag.hide();
    };
    // keyboard: focusing a line shows the same preview, parked beside it with its top 24px above the line
    const link = it.querySelector<HTMLElement>('a')!;
    const onFocus = () => {
      if (!link.matches(':focus-visible')) return;
      const r = span.getBoundingClientRect();
      tag.follow(r.right, r.top - 24 + ABOVE);
      enter();
    };
    it.addEventListener('pointerenter', enter);
    it.addEventListener('pointerleave', leave);
    link.addEventListener('focus', onFocus);
    link.addEventListener('blur', leave);
    return () => {
      it.removeEventListener('pointerenter', enter);
      it.removeEventListener('pointerleave', leave);
      link.removeEventListener('focus', onFocus);
      link.removeEventListener('blur', leave);
    };
  });
  window.addEventListener('pointermove', onMove);
  return () => {
    window.removeEventListener('pointermove', onMove);
    offs.forEach((f) => f());
    kill();
    tag.kill();
    gsap.killTweensOf([...spans, ...words.flat()]);
  };
}
