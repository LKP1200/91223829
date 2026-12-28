// La rueda de LuckyTools 2 y las muestras animadas (curva de un preset y regalo).
window.LuckyWheel = (function () {
    // El menú que trae LuckyTools 2 de fábrica, en su orden.
    const SLOTS = [
        ['Nest', 'fa-compress'], ['Unnest', 'fa-expand'], ['Adjustment Layer', 'fa-sun'], ['Label', 'fa-tag'],
        ['Curves', 'fa-bezier-curve', true], ['Paste', 'fa-paste'],
        ['Anchor Point Transform', 'fa-crosshairs', true], ['Video Presets', 'fa-film', true]
    ];
    const MIDDLE = 212;
    const point = (radius, angle) => [MIDDLE + radius * Math.cos(angle), MIDDLE + radius * Math.sin(angle)];

    function wedge(angle) {
        const half = Math.PI / SLOTS.length;
        const [a, b] = [angle - half, angle + half];
        const corners = [point(205, a), point(205, b), point(76, b), point(76, a)].map(p => p.map(n => n.toFixed(1)).join(' '));
        return `M${corners[0]}A205 205 0 0 1 ${corners[1]}L${corners[2]}A76 76 0 0 0 ${corners[3]}Z`;
    }

    function mount(host) {
        if (host.firstElementChild) return;
        const angles = SLOTS.map((_, i) => i * Math.PI * 2 / SLOTS.length - Math.PI / 2);
        host.classList.add('lucky-wheel');
        host.setAttribute('role', 'img');
        host.setAttribute('aria-label', 'The LuckyTools 2 round menu: ' + SLOTS.map(s => s[0]).join(', '));
        host.innerHTML =
            '<svg viewBox="0 0 424 424" aria-hidden="true"><circle class="wheel-face" cx="212" cy="212" r="211"/>' +
            SLOTS.map((slot, i) => {
                const dots = slot[2] ? [-1, 0, 1].map(n => {
                    const [x, y] = point(195, angles[i] + n * .036);
                    return `<circle class="wheel-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.6"/>`;
                }).join('') : '';
                return `<g data-slot="${i}"><path d="${wedge(angles[i])}"/>${dots}</g>`;
            }).join('') + '<circle class="wheel-middle" cx="212" cy="212" r="70"/></svg>' +
            SLOTS.map((slot, i) => {
                const [x, y] = point(140, angles[i]);
                return `<span class="wheel-slot" data-slot="${i}" style="left:${(x / 4.24).toFixed(2)}%;top:${(y / 4.24).toFixed(2)}%"><i class="fas ${slot[1]}"></i>${slot[0]}</span>`;
            }).join('') +
            '<span class="wheel-search"><i class="fas fa-magnifying-glass"></i>Click or type<br>to search</span>';

        const show = slot => host.querySelectorAll('[data-slot]').forEach(el => el.classList.toggle('is-on', Number(el.dataset.slot) === slot));
        show(4);
        host.addEventListener('pointermove', event => {
            const box = host.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width - .5;
            const y = (event.clientY - box.top) / box.height - .5;
            const reach = Math.hypot(x, y);
            if (reach < .17 || reach > .5) return show(-1);
            const turn = (Math.atan2(y, x) + Math.PI / 2 + Math.PI * 2) / (Math.PI * 2);
            show(Math.round(turn * SLOTS.length) % SLOTS.length);
        });
        host.addEventListener('pointerleave', () => show(4));
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-lucky-wheel]').forEach(mount);

        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

        const gift = document.querySelector('[data-demo-gift]');
        if (gift && !still) {
            new IntersectionObserver(([entry]) => gift.classList.toggle('is-playing', entry.isIntersecting), { threshold: .4 }).observe(gift);
        }

        // Texto, contador y temporizador: se mueven solo mientras se ven.
        const stage = document.querySelector('.lt2-demos');
        if (stage && !still) {
            const counter = stage.querySelector('[data-demo-counter]');
            const timer = stage.querySelector('[data-demo-timer]');
            let tick = 0;
            let since = 0;
            const run = time => {
                const past = Math.max(time - since, 0);
                // Cuenta durante 3,4 s y se queda quieto en el total antes de repetir.
                const part = Math.min((past % 5000) / 3400, 1);
                counter.textContent = Math.round(10000 * (1 - Math.pow(1 - part, 3))).toLocaleString('en-US');
                timer.textContent = '00:' + ((10000 - past % 10000) / 1000).toFixed(2).padStart(5, '0');
                tick = requestAnimationFrame(run);
            };
            new IntersectionObserver(([entry]) => {
                cancelAnimationFrame(tick);
                stage.classList.toggle('is-playing', entry.isIntersecting);
                if (entry.isIntersecting) {
                    since = performance.now();
                    tick = requestAnimationFrame(run);
                }
            }, { threshold: .1 }).observe(stage);
        }

        // El cabezal recorre la misma curva Bézier que se ve dibujada, y el cuadro la sigue.
        const demo = document.querySelector('[data-demo-curve]');
        if (!demo) return;
        const [playhead, dot, subject] = ['playhead', 'dot', 'subject'].map(name => demo.querySelector('[data-' + name + ']'));
        const bezier = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;

        function place(time) {
            const x = 300 + 290 * time;
            let [low, high] = [0, 1];
            for (let i = 0; i < 18; i++) {
                const middle = (low + high) / 2;
                if (bezier(middle, 300, 340, 445, 590) < x) low = middle; else high = middle;
            }
            const y = bezier(low, 366, 187, 238, 238);
            playhead.setAttribute('transform', 'translate(' + x.toFixed(1) + ')');
            dot.setAttribute('cx', x.toFixed(1));
            dot.setAttribute('cy', y.toFixed(1));
            subject.setAttribute('transform', 'translate(125 294) scale(' + Math.max(0, (366 - y) / 128).toFixed(3) + ')');
        }

        place(1);
        if (still) return;
        let frame = 0;
        let start = 0;
        const draw = now => {
            place(Math.min(((now - start) % 3200) / 1700, 1));
            frame = requestAnimationFrame(draw);
        };
        new IntersectionObserver(([entry]) => {
            cancelAnimationFrame(frame);
            if (entry.isIntersecting) {
                start = performance.now();
                frame = requestAnimationFrame(draw);
            }
        }, { threshold: .2 }).observe(demo);
    });

    return { mount };
})();
