import { gsap } from 'gsap';

export function initMotion(): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const revealElements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));

  if (reduced || !('IntersectionObserver' in window)) {
    revealElements.forEach((element) => element.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.06 },
    );

    revealElements.forEach((element) => observer.observe(element));
  }

  if (reduced) {
    return;
  }

  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero) {
    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });

    timeline
      .from('.hero-art-frame', { opacity: 0, duration: 1.15, ease: 'power2.out' }, 0)
      .from('.hero-visual-caption', { opacity: 0, y: 10, duration: 0.6 }, 0.45)
      .from(
        '[data-hero-line] .hero-word',
        { yPercent: 112, duration: 1.05, stagger: 0.1, ease: 'power4.out' },
        0.08,
      )
      .from(
        '[data-hero-item]',
        { y: 22, autoAlpha: 0, duration: 0.7, stagger: 0.08 },
        0.32,
      );
  }

  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const frame = document.querySelector<HTMLElement>('[data-parallax]');
  if (finePointer && hero && frame) {
    let raf = 0;
    let pendingX = 0;
    let pendingY = 0;

    const apply = (): void => {
      raf = 0;
      frame.style.setProperty('--px', `${(-pendingX * 10).toFixed(1)}px`);
      frame.style.setProperty('--py', `${(-pendingY * 8).toFixed(1)}px`);
    };

    hero.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse') return;
        pendingX = (event.clientX / window.innerWidth - 0.5) * 2;
        pendingY = (event.clientY / window.innerHeight - 0.5) * 2;
        if (!raf) raf = window.requestAnimationFrame(apply);
      },
      { passive: true },
    );

    hero.addEventListener('pointerleave', () => {
      pendingX = 0;
      pendingY = 0;
      if (!raf) raf = window.requestAnimationFrame(apply);
    });
  }
}
