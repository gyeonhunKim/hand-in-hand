// Remembers the visitor's country (guessed from the browser language the first time).
import { countries } from '../data/services';
const KEY = 'country';

export function currentCountry(): string {
  const saved = localStorage.getItem(KEY);
  if (saved && saved in countries) return saved;
  for (const l of navigator.languages ?? [navigator.language]) {
    const region = l.split('-')[1]?.toUpperCase();
    if (region && region in countries) return region;
  }
  return 'US';
}

export function initCountry(select: HTMLSelectElement, onChange?: (c: string) => void) {
  select.value = currentCountry();
  onChange?.(select.value);
  select.addEventListener('change', () => {
    localStorage.setItem(KEY, select.value);
    onChange?.(select.value);
  });
}
