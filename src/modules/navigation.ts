interface NavigationController {
  closeMenu: (restoreFocus?: boolean) => void;
}

const SECTION_IDS = ['about', 'capabilities', 'work', 'ai', 'experience', 'contact'];

export function initNavigation(): NavigationController {
  const header = document.getElementById('site-header');
  const progress = document.getElementById('scroll-progress');
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  const nav = document.getElementById('primary-nav');
  const toggle = document.getElementById('menu-toggle') as HTMLButtonElement | null;
  let backdrop: HTMLDivElement | null = null;
  let menuOpen = false;

  const setActiveLink = (id: string | null): void => {
    navLinks.forEach((link) => {
      const active = id !== null && link.hash === `#${id}`;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const onScroll = (): void => {
    const y = window.scrollY;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;

    if (header) {
      header.classList.toggle('is-scrolled', y > 12);
    }

    if (progress) {
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }

    const threshold = y + (header?.offsetHeight ?? 78) + 110;
    let active: string | null = null;
    for (const id of SECTION_IDS) {
      const section = document.getElementById(id);
      if (section && section.offsetTop <= threshold) {
        active = id;
      }
    }

    if (max > 0 && y >= max - 4) {
      active = 'contact';
    }

    setActiveLink(active);
  };

  let ticking = false;
  const requestScrollUpdate = (): void => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      onScroll();
    });
  };

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  window.addEventListener('load', onScroll);
  onScroll();

  const setMenuState = (open: boolean): void => {
    if (!toggle || !nav) return;
    menuOpen = open;
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (backdrop) {
      backdrop.hidden = !open;
    }
  };

  const closeMenu = (restoreFocus = false): void => {
    if (!menuOpen) return;
    setMenuState(false);
    if (restoreFocus) {
      toggle?.focus();
    }
  };

  if (toggle && nav) {
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    backdrop.hidden = true;
    backdrop.addEventListener('click', () => closeMenu(true));
    document.body.appendChild(backdrop);

    toggle.addEventListener('click', () => {
      const next = !menuOpen;
      setMenuState(next);
      if (next) {
        const firstLink = nav.querySelector<HTMLAnchorElement>('a');
        window.requestAnimationFrame(() => firstLink?.focus());
      }
    });

    nav.addEventListener('click', (event) => {
      const target = event.target as Element | null;
      if (target?.closest('a')) {
        setMenuState(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!menuOpen) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      }

      if (event.key === 'Tab') {
        const navFocusables = Array.from(
          nav.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
        );
        if (navFocusables.length === 0) return;
        const firstLink = navFocusables[0];
        const lastLink = navFocusables[navFocusables.length - 1];
        const activeEl = document.activeElement;
        if (event.shiftKey && activeEl === toggle) {
          event.preventDefault();
          lastLink.focus();
        } else if (event.shiftKey && activeEl === firstLink) {
          event.preventDefault();
          toggle.focus();
        } else if (!event.shiftKey && activeEl === lastLink) {
          event.preventDefault();
          toggle.focus();
        } else if (!event.shiftKey && activeEl === toggle) {
          event.preventDefault();
          firstLink.focus();
        } else if (!nav.contains(activeEl) && activeEl !== toggle) {
          event.preventDefault();
          firstLink.focus();
        }
      }
    });

    const mq = window.matchMedia('(min-width: 961px)');
    mq.addEventListener('change', (event) => {
      if (event.matches) {
        closeMenu(false);
      }
    });

    document.addEventListener('project:open', () => closeMenu(false));
  }

  const copyButton = document.getElementById('copy-email') as HTMLButtonElement | null;

  const copyText = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to legacy path
    }

    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  };

  if (copyButton) {
    const label = copyButton.querySelector<HTMLElement>('.copy-label');
    const defaultLabel = label?.textContent ?? 'Copy email';
    let resetTimer = 0;

    copyButton.addEventListener('click', async () => {
      const email = copyButton.dataset.email ?? '';
      if (!email) return;
      const copied = await copyText(email);
      window.clearTimeout(resetTimer);

      if (label) {
        label.textContent = copied ? 'Copied to clipboard' : 'Press Ctrl+C to copy';
      }
      copyButton.classList.toggle('is-copied', copied);
      copyButton.setAttribute('aria-live', 'polite');

      if (!copied) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(copyButton);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }

      resetTimer = window.setTimeout(() => {
        if (label) label.textContent = defaultLabel;
        copyButton.classList.remove('is-copied');
      }, 2400);
    });
  }

  return { closeMenu };
}
