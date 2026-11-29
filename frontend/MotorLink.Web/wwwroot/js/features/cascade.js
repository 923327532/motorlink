// Selects en cascada alimentados por la API (vía /catalogos/*). Ejemplo:
//   <select id="brandId" data-cascade='{"target":"#modelId","url":"/catalogos/modelos","params":{"brandId":"#brandId"},"require":["brandId"],"placeholder":"Todos"}'>
// El destino puede declarar data-selected="<id>" para conservar su valor al cargar la página.
import { toast } from '../ui/toast.js';

const qs = s => document.querySelector(s);
const pending = new WeakMap();

async function load(cfg) {
    const target = qs(cfg.target);
    if (!target) return;
    pending.get(target)?.abort();
    const controller = new AbortController();
    pending.set(target, controller);
    const params = new URLSearchParams();
    for (const [name, sel] of Object.entries(cfg.params ?? {})) {
        const v = qs(sel)?.value;
        if (v) params.set(name, v);
    }
    const missing = (cfg.require ?? []).some(r => !params.get(r));
    const keep = target.dataset.selected;
    target.replaceChildren(new Option(cfg.placeholder ?? 'Seleccionar', ''));
    target.disabled = missing;
    target.removeAttribute('aria-busy');
    target.dispatchEvent(new CustomEvent('cascade:cleared'));
    if (missing) return;

    target.setAttribute('aria-busy', 'true');
    try {
        const res = await fetch(`${cfg.url}?${params}`, { headers: { Accept: 'application/json' }, signal: controller.signal });
        if (!res.ok) throw new Error('No se pudo cargar el catálogo.');
        const items = await res.json();
        if (!Array.isArray(items)) throw new Error('Catálogo no válido.');
        if (controller.signal.aborted) return;
        if (items.length === 0) target.options[0].textContent = 'No hay opciones disponibles';
        for (const it of items) target.append(new Option(it.name, it.id, false, String(it.id) === keep));
        delete target.dataset.selected;
        target.dispatchEvent(new CustomEvent('cascade:loaded'));
    } catch (error) {
        if (error.name !== 'AbortError') toast('error', 'No se pudieron cargar las opciones. Vuelve a seleccionar el campo anterior para reintentar.');
    } finally {
        if (pending.get(target) === controller) target.removeAttribute('aria-busy');
    }
}

export function initCascades() {
    const sources = [...document.querySelectorAll('[data-cascade]')].map(src => ({ src, cfg: JSON.parse(src.dataset.cascade) }));
    const targets = new Set(sources.map(({ cfg }) => qs(cfg.target)));
    sources.forEach(({ src, cfg }) => {
        const triggers = new Set([src, ...Object.values(cfg.params ?? {}).map(s => qs(s)).filter(Boolean)]);
        triggers.forEach(t => {
            t.addEventListener('change', () => load(cfg));
            t.addEventListener('cascade:loaded', () => load(cfg));
        });
        // Si el destino se vacía, sus propios dependientes también se reinician
        qs(cfg.target)?.addEventListener('cascade:cleared', () => qs(cfg.target).dispatchEvent(new Event('change')));
    });
    sources.filter(({ src }) => !targets.has(src) && src.dataset.cascadeInit !== 'false').forEach(({ cfg }) => load(cfg));
}
