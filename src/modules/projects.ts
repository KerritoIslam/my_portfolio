import { projects, type Project } from '../data/projects';

const ARROW_ICON =
  '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11m0 0L9 4m4 4L9 12" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const EXTERNAL_ICON =
  '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12L12 4M6 4h6v6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

function renderMedia(project: Project): string {
  const { media } = project;
  if (media.kind === 'screens') {
    const images = media.images
      .map(
        (image) =>
          `<figure class="dialog-screen"><img src="${image.src}" alt="${image.alt}" width="405" height="900" loading="lazy"></figure>`,
      )
      .join('');
    return `<div class="dialog-media dialog-media--screens">${images}</div>`;
  }

  if (media.kind === 'wide') {
    return `<div class="dialog-media dialog-media--wide"><img src="${media.src}" alt="${media.alt}" width="1280" height="720" loading="lazy"></div>`;
  }

  return `<div class="dialog-media dialog-visual"><span class="dialog-visual-code" aria-hidden="true">${media.code}</span><p>${media.text}</p></div>`;
}

function renderProject(project: Project): string {
  const bullets = project.bullets.map((bullet) => `<li>${bullet}</li>`).join('');
  const tags = project.stack.map((item) => `<span class="tag">${item}</span>`).join('');
  const facts = project.facts
    .map((fact) => `<div class="dialog-fact"><dt>${fact.label}</dt><dd>${fact.value}</dd></div>`)
    .join('');

  const links = project.links
    .map((link, index) => {
      const cls = index === 0 ? 'btn btn--small btn--primary' : 'btn btn--small btn--ghost';
      const targetAttrs = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a class="${cls}" href="${link.href}"${targetAttrs}><span>${link.label}</span>${
        link.external ? EXTERNAL_ICON : ARROW_ICON
      }</a>`;
    })
    .join('');

  const actions = project.links.length
    ? `<div class="dialog-actions">${links}</div>`
    : '';

  const note = project.note
    ? `<div class="dialog-note-box"><span class="mono">${project.note.label}</span><p>${project.note.text}</p></div>`
    : '';

  return `
    <div class="dialog-grid">
      <div class="dialog-main">
        <div class="dialog-meta">
          <span class="status ${project.statusClass}">${project.statusLabel}</span>
          <span class="dialog-date mono">${project.date}</span>
        </div>
        <h2 class="dialog-title" id="dialog-title">${project.title}</h2>
        <p class="dialog-lede">${project.lede}</p>
        <div class="dialog-section">
          <span class="dialog-label mono">What I built</span>
          <ul class="dialog-list">${bullets}</ul>
        </div>
        <div class="dialog-section">
          <span class="dialog-label mono">Stack</span>
          <div class="tag-row">${tags}</div>
        </div>
        ${actions}
      </div>
      <aside class="dialog-aside">
        ${renderMedia(project)}
        <dl class="dialog-facts">${facts}</dl>
        ${note}
      </aside>
    </div>
  `;
}

export function initProjects(): void {
  const grid = document.getElementById('projects-grid');
  const filterButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-filter]'));

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter ?? 'all';
      filterButtons.forEach((chip) => {
        const active = chip === button;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
      });

      if (!grid) return;
      grid.querySelectorAll<HTMLElement>('.project-card').forEach((card) => {
        const category = card.dataset.category ?? '';
        const hidden = filter !== 'all' && category !== filter;
        card.classList.toggle('is-filtered-out', hidden);
      });
    });
  });

  const dialog = document.getElementById('project-dialog') as HTMLDialogElement | null;
  const content = document.getElementById('dialog-content');
  const indexLabel = document.getElementById('dialog-index');
  const prevBtn = document.getElementById('dialog-prev') as HTMLButtonElement | null;
  const nextBtn = document.getElementById('dialog-next') as HTMLButtonElement | null;
  const closeBtn = document.getElementById('dialog-close') as HTMLButtonElement | null;
  const backdrop = dialog?.querySelector<HTMLElement>('[data-dialog-close]') ?? null;

  if (!dialog || !content) return;

  let currentIndex = -1;
  let lastFocused: HTMLElement | null = null;

  const updateChrome = (index: number): void => {
    const total = String(projects.length).padStart(2, '0');
    const current = String(index + 1).padStart(2, '0');
    if (indexLabel) {
      indexLabel.textContent = `${current} / ${total}`;
    }

    const prevProject = projects[(index - 1 + projects.length) % projects.length];
    const nextProject = projects[(index + 1) % projects.length];
    prevBtn?.setAttribute('aria-label', `Previous project: ${prevProject.title}`);
    nextBtn?.setAttribute('aria-label', `Next project: ${nextProject.title}`);
  };

  const showProjectAt = (index: number): void => {
    const normalized = ((index % projects.length) + projects.length) % projects.length;
    const project = projects[normalized];
    currentIndex = normalized;
    content.innerHTML = renderProject(project);
    content.scrollTop = 0;
    updateChrome(normalized);
  };

  const openProject = (id: string, trigger: HTMLElement | null): void => {
    const index = projects.findIndex((project) => project.id === id);
    if (index === -1) return;

    lastFocused = trigger ?? (document.activeElement as HTMLElement | null);
    showProjectAt(index);

    if (!dialog.open) {
      dialog.showModal();
      document.body.classList.add('is-dialog-open');
      document.dispatchEvent(new CustomEvent('project:open'));
    }

    closeBtn?.focus({ preventScroll: true });
  };

  const closeProject = (): void => {
    if (dialog.open) {
      dialog.close();
    }
  };

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target || dialog.open) return;

    const trigger = target.closest<HTMLElement>('[data-open-project]');
    if (trigger) {
      event.preventDefault();
      openProject(trigger.dataset.openProject ?? '', trigger);
      return;
    }

    const card = target.closest<HTMLElement>('.project-card');
    if (card && !target.closest('a, button')) {
      const fallbackTrigger =
        card.querySelector<HTMLElement>('[data-open-project]') ?? (card as HTMLElement);
      openProject(card.dataset.project ?? '', fallbackTrigger);
    }
  });

  prevBtn?.addEventListener('click', () => {
    if (currentIndex >= 0) showProjectAt(currentIndex - 1);
  });

  nextBtn?.addEventListener('click', () => {
    if (currentIndex >= 0) showProjectAt(currentIndex + 1);
  });

  closeBtn?.addEventListener('click', closeProject);
  backdrop?.addEventListener('click', closeProject);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeProject();
  });

  dialog.addEventListener('close', () => {
    document.body.classList.remove('is-dialog-open');
    if (lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
  });

  document.addEventListener('keydown', (event) => {
    if (!dialog.open) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeProject();
      return;
    }

    if (event.key === 'Tab') {
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null || element === document.activeElement);

      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (!active || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
        return;
      }

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}
