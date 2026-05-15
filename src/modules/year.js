// @ts-check

/**
 * @param {Date} [date]
 * @returns {number}
 */
export function getCurrentYear(date = new Date()) {
  return date.getFullYear();
}

/**
 * @param {Document | ParentNode} root
 * @param {Date} [date]
 * @returns {void}
 */
export function renderCurrentYear(root = document, date = new Date()) {
  const year = /** @type {HTMLElement | null} */ (root.querySelector('[data-year]'));

  if (year) {
    year.textContent = String(getCurrentYear(date));
  }
}
