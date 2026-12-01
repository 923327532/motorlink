// Gráficos con Chart.js. Configuración declarativa en el marcado:
//   <canvas data-chart='{"type":"line","labels":["2026-10"],"datasets":[{"label":"Visualizaciones","data":[10]}]}' data-label="descripción accesible">
// Los colores salen de los tokens CSS y se actualizan al cambiar de tema (evento "ml:themechange").
const LIGHT = ['#1E5EFF', '#7A5CFF', '#FF6B2C', '#16A34A', '#0EA5E9', '#64748B'];
const DARK = ['#4C7DFF', '#9B85FF', '#FF8A4C', '#4ADE80', '#38BDF8', '#94A3B8'];
const charts = [];

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

function withAlpha(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function colorize(chart, cfg) {
    const palette = isDark() ? DARK : LIGHT;
    const round = cfg.type === 'doughnut';
    chart.data.datasets.forEach((d, i) => {
        const c = palette[i % palette.length];
        if (round) {
            d.backgroundColor = cfg.labels.map((_, k) => palette[k % palette.length]);
            d.borderColor = css('--ml-surface');
        } else if (cfg.type === 'line') {
            d.borderColor = c;
            d.pointBackgroundColor = c;
            d.backgroundColor = ctx => {
                const area = ctx.chart.chartArea;
                if (!area) return withAlpha(c, .12);
                const g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
                g.addColorStop(0, withAlpha(c, .28));
                g.addColorStop(1, withAlpha(c, 0));
                return g;
            };
        } else {
            d.borderColor = c;
            d.backgroundColor = c;
        }
    });
    const grid = css('--ml-border');
    const text = css('--ml-text-muted');
    chart.options.color = text;
    if (chart.options.scales?.y) {
        chart.options.scales.y.grid.color = grid;
        chart.options.scales.y.ticks.color = text;
        chart.options.scales.x.ticks.color = text;
    }
}

export function initCharts() {
    if (!window.Chart) return;
    Chart.defaults.font.family = '"Inter", system-ui, sans-serif';

    document.querySelectorAll('canvas[data-chart]').forEach(canvas => {
        const cfg = JSON.parse(canvas.dataset.chart);
        const round = cfg.type === 'doughnut';
        const chart = new Chart(canvas, {
            type: cfg.type,
            data: {
                labels: cfg.labels,
                datasets: cfg.datasets.map(d => ({
                    borderWidth: round ? 3 : 2.5,
                    borderRadius: cfg.type === 'bar' ? 8 : 0,
                    tension: .35, fill: cfg.type === 'line', pointRadius: 3.5, pointHoverRadius: 6,
                    ...d
                }))
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: round ? '68%' : undefined,
                indexAxis: cfg.horizontal ? 'y' : 'x',
                interaction: { mode: 'index', intersect: false },
                plugins: { legend: { display: round || cfg.datasets.length > 1, position: 'bottom', labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, padding: 16 } } },
                scales: round ? {} : {
                    y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#E2E8F0' }, border: { display: false } },
                    x: { grid: { display: false }, ticks: {}, border: { display: false } }
                }
            }
        });
        colorize(chart, cfg);
        chart.update('none');
        charts.push({ chart, cfg });
        canvas.setAttribute('role', 'img');
        if (canvas.dataset.label) canvas.setAttribute('aria-label', canvas.dataset.label);
    });

    document.addEventListener('ml:themechange', () => charts.forEach(({ chart, cfg }) => { colorize(chart, cfg); chart.update('none'); }));
}
