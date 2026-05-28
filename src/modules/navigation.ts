const SELECTORS = Object.freeze({
  navigation: '#primary-navigation',
  toggle: '[data-nav-toggle]'
} as const);

export type NavigationCleanup = () => void;

export function setupMobileNavigation(root: ParentNode = document): NavigationCleanup {
  const nav = root.querySelector<HTMLElement>(SELECTORS.navigation);
  const toggle = root.querySelector<HTMLElement>(SELECTORS.toggle);

  if (!nav || !toggle) {
    return () => {};
  }

  const setCollapsed = (collapsed: boolean): void => {
    nav.dataset.collapsed = String(collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? 'Open navigation menu' : 'Close navigation menu');
    toggle.textContent = collapsed ? 'Menu' : 'Close menu';
  };

  const handleToggle = (): void => {
    setCollapsed(nav.dataset.collapsed !== 'true');
  };

  const handleNavClick = (event: MouseEvent): void => {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    if (target.closest('a, button')) {
      setCollapsed(true);
    }
  };

  const handleKeyDown = (event: Event): void => {
    if (!(event instanceof KeyboardEvent)) {
      return;
    }

    if (event.key === 'Escape' && nav.dataset.collapsed !== 'true') {
      setCollapsed(true);
      toggle.focus();
    }
  };

  toggle.addEventListener('click', handleToggle);
  nav.addEventListener('click', handleNavClick);
  root.addEventListener('keydown', handleKeyDown);

  setCollapsed(nav.dataset.collapsed === 'true');

  return () => {
    toggle.removeEventListener('click', handleToggle);
    nav.removeEventListener('click', handleNavClick);
    root.removeEventListener('keydown', handleKeyDown);
  };
}
