// Verifica navegación con una cuenta existente, sin modificar sus vehículos o publicaciones.
// E2E_EMAIL y E2E_PASSWORD son obligatorios; BASE permite probar otra instancia de la web.
import assert from 'node:assert/strict';
import { launch, open, login, BASE, shot } from './lib.mjs';

assert(process.env.E2E_EMAIL && process.env.E2E_PASSWORD, 'Define E2E_EMAIL y E2E_PASSWORD.');
const browser = await launch();
try {
    const page = await open(browser);
    await login(page, process.env.E2E_EMAIL, process.env.E2E_PASSWORD);
    assert(!page.url().includes('/ingresar'), 'No se pudo iniciar sesión.');
    const pages = ['/', '/vehiculos', '/vehiculos?operation=SALE', '/vehiculos?operation=RENT', '/vehiculos?operation=WORK_RENT', '/planes',
        '/panel', '/panel/vehicles', '/panel/listings', '/panel/negotiations/received', '/panel/negotiations/sent', '/panel/favorites',
        '/panel/subscription', '/panel/subscription/payments', '/panel/profile', '/panel/security', '/panel/notifications', '/panel/publish'];
    if (process.env.E2E_ADMIN === 'true') pages.push('/admin', '/admin/users', '/admin/businesses', '/admin/vehicles', '/admin/listings',
        '/admin/negotiations', '/admin/plans', '/admin/subscriptions', '/admin/payments', '/admin/catalog', '/admin/catalog?tab=models', '/admin/locations', '/admin/reports', '/admin/audit');
    const failures = [];
    const checkedPages = process.env.E2E_WIZARD_ONLY === 'true' ? [] : pages;
    for (const url of checkedPages) {
        page.problems.length = 0;
        const response = await page.goto(BASE + url, { waitUntil: 'networkidle0' });
        if (response.status() !== 200 || page.url().includes('/ingresar') || page.problems.length) {
            failures.push({ url, status: response.status(), problems: [...page.problems] });
        }
        console.log(`${response.status()} ${url}`);
    }
    assert.deepEqual(failures, [], 'Hay errores de navegación o de JavaScript.');

    // Los guardados se simulan aquí: comprueba el contrato de la pantalla sin crear datos reales.
    const vehicleId = '00000000-0000-0000-0000-000000000001';
    const listingId = '00000000-0000-0000-0000-000000000002';
    const saved = [];
    await page.setRequestInterception(true);
    page.on('request', request => {
        if (request.method() === 'POST' && /\/panel\/publish\/(vehicle|listing)(\?|$)/.test(request.url())) {
            saved.push({ url: request.url(), body: JSON.parse(request.postData()) });
            request.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, id: request.url().includes('/vehicle') ? vehicleId : listingId }) });
        } else request.continue();
    });
    await page.goto(BASE + '/panel/publish', { waitUntil: 'networkidle0' });
    assert.equal((await page.$$('[data-stepper]')).length, 5);
    await page.click('[data-next]');
    assert((await page.$$('.field-error')).length > 0, 'Debe validar campos obligatorios.');
    const set = (selector, value) => page.$eval(selector, (input, v) => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); }, value);
    const firstOption = selector => page.$eval(selector, select => [...select.options].find(o => o.value)?.value);
    const typeId = await firstOption('#vehicleTypeId');
    await page.select('#vehicleTypeId', typeId);
    const models = await page.evaluate(async id => (await fetch(`/catalogos/modelos?vehicleTypeId=${id}`)).json(), typeId);
    assert(models.length > 0, 'Se necesita al menos un modelo para probar la publicación.');
    await page.select('#brandId', String(models[0].brandId));
    await page.waitForFunction(() => document.querySelector('#modelId').options.length > 1);
    await page.select('#modelId', await firstOption('#modelId'));
    await set('#manufactureYear', '2021');
    assert.equal(await page.$eval('#modelYear', i => i.value), '2021');
    await page.select('#condition', 'USED');
    await set('#plate', 'ABC123');
    await page.click('[data-next]');
    await page.waitForFunction(() => !document.querySelector('[data-step="2"]').hidden);
    await page.select('#fuelType', 'GASOLINE');
    await page.select('#transmission', 'AUTOMATIC');
    await set('#doors', '4');
    await set('#seats', '5');
    await set('#engineDisplacementCc', '1800');
    await page.click('[data-next]');
    await page.waitForFunction(() => !document.querySelector('[data-step="3"]').hidden);
    await page.click('[data-op-toggle="SALE"]');
    await set('#sale-price', '50000');
    await page.click('[data-next]');
    await set('#phoneNumber', '987654321');
    // El catálogo inicial de UBIGEO es de demostración; Lima sí incluye provincias y distritos.
    await page.select('#departmentId', await page.$eval('#departmentId', select => [...select.options].find(o => o.text === 'Lima').value));
    await page.waitForFunction(() => document.querySelector('#provinceId').options.length > 1);
    await page.select('#provinceId', await firstOption('#provinceId'));
    await page.waitForFunction(() => document.querySelector('#districtId').options.length > 1);
    await page.select('#districtId', await firstOption('#districtId'));
    await page.click('[data-next]');
    await page.waitForFunction(() => !document.querySelector('[data-step="5"]').hidden);
    assert(saved.some(s => s.body.operations?.[0].salePrice === 50000), 'Debe enviar el precio de venta.');
    const location = await page.evaluate(() => ({ province: document.querySelector('#provinceId').value, district: document.querySelector('#districtId').value }));
    await page.evaluate(values => {
        document.querySelector('#provinceId').dataset.selected = values.province;
        document.querySelector('#districtId').dataset.selected = values.district;
        document.querySelector('#departmentId').dispatchEvent(new Event('change'));
    }, location);
    await page.waitForFunction(values => document.querySelector('#provinceId').value === values.province && document.querySelector('#districtId').value === values.district, {}, location);
    await page.click('[data-submit]');
    assert.equal(await page.$eval('[data-wizard-error]', e => e.hidden), false, 'Debe exigir una fotografía.');
    await shot(page, 'navigation-wizard-desktop');
    await page.setViewport({ width: 390, height: 844 });
    assert.equal(await page.$eval('.app-sidebar', sidebar => getComputedStyle(sidebar).display), 'none', 'El menú de escritorio debe ocultarse en móvil.');
    await shot(page, 'navigation-wizard-mobile');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'El asistente no debe desbordar en móvil.');
    assert.deepEqual(page.problems, [], 'El asistente no debe producir errores JavaScript.');
    console.log(`${checkedPages.length} rutas y los cinco pasos del asistente verificados.`);
} finally {
    await browser.close();
}
