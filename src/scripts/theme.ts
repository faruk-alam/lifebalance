import { browserStore } from '../utils/storage';

const store = browserStore();

document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    const dark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', dark);
    store.set('theme', dark ? 'dark' : 'light');
    document.dispatchEvent(new CustomEvent('themechange', { detail: { dark } }));
  });
});

// Close the mobile menu after choosing a link or pressing Escape.
const menu = document.querySelector<HTMLDetailsElement>('[data-mobile-menu]');
menu?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary')?.focus();
  }
});
