// MotorLink · mejoras visuales: header que se oculta al bajar, titular animado, contadores,
// inclinación de tarjetas, selector mensual/anual de planes, pasos y medidor de contraseña.
// Es progresivo: sin JS o con "reducir movimiento" la página sigue completa.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function initHeader() {
    const header = document.querySelector('.site-header');
    if (!header) return;
    let last = window.scrollY, ticking = false;
    const update = () => {
        const y = window.scrollY;
        header.classList.toggle('is-scrolled', y > 12);
        const open = document.querySelector('.offcanvas.show, .dropdown-menu.show');
        header.classList.toggle('is-hidden', y > 220 && y > last + 4 && !open);
        if (y < last - 4 || y < 220) header.classList.remove('is-hidden');
        last = y; ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
}

function initHeadline() {
    const h1 = document.querySelector('.hero h1');
    if (!h1 || reduce || h1.dataset.split) return;
    h1.dataset.split = '1';
    const text = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', h1.textContent.trim());
    h1.textContent = '';
    text.forEach((w, i) => {
        const s = document.createElement('span');
        s.className = 'word' + (i >= text.length - 2 ? ' word--accent' : '');
        s.setAttribute('aria-hidden', 'true');
        s.style.setProperty('--i', i);
        s.textContent = w;
        h1.append(s, ' ');
    });
}

function initCounters() {
    const els = document.querySelectorAll('.hero__stats dd');
    if (!els.length) return;
    const fmt = new Intl.NumberFormat('es-PE');
    const run = el => {
        const target = parseInt(el.textContent.replace(/\D/g, ''), 10);
        if (!Number.isFinite(target) || reduce) return;
        const t0 = performance.now(), dur = 1100;
        const step = t => {
            const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
            el.textContent = fmt.format(Math.round(target * e));
            if (k < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(en => en.forEach(x => { if (x.isIntersecting) { run(x.target); io.unobserve(x.target); } }), { threshold: .6 });
    els.forEach(el => io.observe(el));
}

function initTilt() {
    if (reduce || !fine) return;
    document.querySelectorAll('.listing-card, .category-tile, .plan-card, .work-item').forEach(card => {
        card.classList.add('tilt');
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            card.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
            card.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
            card.style.setProperty('--gx', `${((x + .5) * 100).toFixed(0)}%`);
            card.style.setProperty('--gy', `${((y + .5) * 100).toFixed(0)}%`);
        });
        card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
}

function initPlanToggle() {
    const cards = document.querySelectorAll('.plan-card__price');
    if (!cards.length) return;
    const first = cards[0].closest('.row, .plan-grid, section') ;
    const host = first?.parentElement;
    if (!host || host.querySelector('.billing-toggle')) return;
    const wrap = document.createElement('div');
    wrap.className = 'billing-toggle';
    wrap.innerHTML = '<div class="segmented" role="radiogroup" aria-label="Facturación">' +
        '<input type="radio" name="billing" id="bill-m" value="m" checked /><label for="bill-m">Mensual</label>' +
        '<input type="radio" name="billing" id="bill-a" value="a" /><label for="bill-a">Anual</label></div>' +
        '<span class="billing-toggle__save">Ahorra 20%</span>';
    host.insertBefore(wrap, first);
    const originals = [...cards].map(p => ({ el: p, html: p.innerHTML, n: parseFloat((p.textContent.match(/[\d.,]+/) || ['0'])[0].replace(',', '')) }));
    wrap.addEventListener('change', e => {
        const annual = e.target.value === 'a';
        originals.forEach(o => {
            if (!o.n) return;
            o.el.classList.add('is-swap');
            setTimeout(() => {
                o.el.innerHTML = annual
                    ? `S/ ${Math.round(o.n * .8)} <small>al mes · pago anual</small>`
                    : o.html;
                o.el.classList.remove('is-swap');
            }, 160);
        });
    });
}

function initPasswordMeter() {
    const input = document.querySelector('form input#Password[autocomplete="new-password"]');
    if (!input) return;
    const box = document.createElement('div');
    box.className = 'pw-meter';
    box.innerHTML = '<span></span><span></span><span></span><span></span><em></em>';
    input.closest('.input-affix').after(box);
    const labels = ['', 'Débil', 'Regular', 'Buena', 'Excelente'];
    input.addEventListener('input', () => {
        const v = input.value;
        let s = 0;
        if (v.length >= 8) s++;
        if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
        if (/\d/.test(v)) s++;
        if (/[^A-Za-z0-9]/.test(v) || v.length >= 14) s++;
        if (!v) s = 0;
        box.dataset.level = s;
        box.querySelector('em').textContent = labels[s];
    });
}

function initFieldState() {
    document.querySelectorAll('.auth-card .form-control').forEach(el => {
        const mark = () => el.classList.toggle('is-filled', el.value.trim().length > 0 && el.checkValidity());
        el.addEventListener('input', mark); el.addEventListener('blur', mark); mark();
    });
}

function initSteps() {
    const wrap = document.querySelector('[data-steps]');
    const form = wrap?.parentElement.querySelector('form');
    if (!form) return;
    const items = [...wrap.querySelectorAll('li')];
    const req = [...form.querySelectorAll('input.form-control:not([type=hidden])')].filter(i => i.offsetParent !== null || i.type === 'password');
    const update = () => {
        const names = ['FirstName', 'LastName', 'Email'].map(n => form.querySelector('#' + n)?.value.trim());
        const s1 = names.every(Boolean);
        const pw = form.querySelector('#Password')?.value || '', pw2 = form.querySelector('#ConfirmPassword')?.value || '';
        const s2 = s1 && pw.length >= 8 && pw === pw2;
        const s3 = s2 && form.querySelector('input[type=checkbox]')?.checked;
        const level = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
        items.forEach((li, i) => { li.classList.toggle('is-done', i < level); li.classList.toggle('is-active', i === level); });
    };
    form.addEventListener('input', update); form.addEventListener('change', update); update();
}

export function initEnhancements() {
    initSteps();
    initHeader();
    initHeadline();
    initCounters();
    initTilt();
    initPlanToggle();
    initPasswordMeter();
    initFieldState();
}
