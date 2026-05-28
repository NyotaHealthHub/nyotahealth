export function getCurrentYear(date: Date = new Date()): number {
  return date.getFullYear();
}

export function renderCurrentYear(root: ParentNode = document, date: Date = new Date()): void {
  const year = root.querySelector<HTMLElement>('[data-year]');

  if (year) {
    year.textContent = String(getCurrentYear(date));
  }
}
