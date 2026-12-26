export function initCapabilities(): void {
  const root = document.querySelector<HTMLElement>('[data-capabilities]');
  if (!root) return;

  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cap-tab]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-cap-panel]'));
  if (tabs.length === 0) return;

  const activate = (key: string, focus = false): void => {
    tabs.forEach((tab) => {
      const active = tab.dataset.capTab === key;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) {
        tab.focus();
      }
    });

    panels.forEach((panel) => {
      const active = panel.dataset.capPanel === key;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.capTab;
      if (key) activate(key);
    });

    tab.addEventListener('keydown', (event) => {
      let nextIndex = index;
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowRight':
          nextIndex = (index + 1) % tabs.length;
          break;
        case 'ArrowUp':
        case 'ArrowLeft':
          nextIndex = (index - 1 + tabs.length) % tabs.length;
          break;
        case 'Home':
          nextIndex = 0;
          break;
        case 'End':
          nextIndex = tabs.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      const nextKey = tabs[nextIndex].dataset.capTab;
      if (nextKey) {
        activate(nextKey, true);
      }
    });
  });
}
