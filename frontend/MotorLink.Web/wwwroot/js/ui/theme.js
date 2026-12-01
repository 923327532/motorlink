// Botón de tema claro/oscuro. Guarda la preferencia y avisa a otros módulos (p. ej. gráficos) con "ml:themechange".
const KEY = 'ml-theme';

export const currentTheme = () => document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

function apply(theme) {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-bs-theme', theme);
    try { localStorage.setItem(KEY, theme); } catch { /* sin almacenamiento */ }
    sync();
    document.dispatchEvent(new CustomEvent('ml:themechange', { detail: { theme } }));
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
}

function sync() {
    const dark = currentTheme() === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(b => {
        b.setAttribute('aria-pressed', dark ? 'true' : 'false');
        b.setAttribute('aria-label', dark ? 'Activar tema claro' : 'Activar tema oscuro');
        b.title = dark ? 'Tema claro' : 'Tema oscuro';
    });
}

export function initTheme() {
    sync();
    document.addEventListener('click', e => {
        if (e.target.closest('[data-theme-toggle]')) apply(currentTheme() === 'dark' ? 'light' : 'dark');
    });
}
