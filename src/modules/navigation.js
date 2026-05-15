// @ts-check

const SELECTORS = Object.freeze({
  navigation: '#primary-navigation',
  toggle: '[data-nav-toggle]'
});

/**
 * @param {Document | ParentNode} root
 * @returns {() => void}
 */
export function setupMobileNavigation(root = document) {
  const nav = /** @type {HTMLElement | null} */ (root.querySelector(SELECTORS.navigation));
  const toggle = /** @type {HTMLElement | null} */ (root.querySelector(SELECTORS.toggle));

  if (!nav || !toggle) {
    return () => {};
  }

  /** @param {boolean} collapsed */
  const setCollapsed = (collapsed) => {
    nav.dataset.collapsed = String(collapsed);
    toggle.setAttribute('aria-expanded', String(!collapsed));
  };

  const handleToggle = () => {
    setCollapsed(nav.dataset.collapsed !== 'true');
  };

  toggle.addEventListener('click', handleToggle);

  return () => {
    toggle.removeEventListener('click', handleToggle);
  };
}
