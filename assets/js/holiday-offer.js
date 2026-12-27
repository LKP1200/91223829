/*
 * PRECIO Y OFERTAS: todo lo que se cambia está en este bloque.
 * Fuera de las fechas de una oferta, la web muestra sola el precio normal, sin nada tachado.
 */
window.LuckyOffer = (function () {
    const config = {
        // Precio normal: es lo que se cobra de verdad cuando no hay oferta.
        regularPrice: 80,
        // Una línea por oferta, con hora de Ciudad de México. "end" es el instante en que deja de valer
        // (para que acabe con el 17 de enero, se pone el 18 a las 00:00). holiday: true pone nieve y luces.
        offers: [
            { name: 'Insane holiday price', price: 20, start: '2026-12-26T00:00:00-06:00', end: '2027-01-18T00:00:00-06:00', lastDay: 'January 17', holiday: true }
        ],
        // Enlace de compra de LuckyTools 2 en Polar. Vacío = el botón no lleva a ninguna parte.
        checkoutUrl: 'https://buy.polar.sh/polar_cl_m7UqZDlbTjtFSTDr33QyiLAOX69k61T4Cr2Ub28xfQ8'
    };

    const root = document.documentElement;
    const money = value => '$' + (Number.isInteger(value) ? value : value.toFixed(2));
    const current = now => config.offers.find(offer => now >= new Date(offer.start).getTime() && now < new Date(offer.end).getTime());
    const all = name => document.querySelectorAll('[data-offer="' + name + '"]');
    const fill = (name, text) => all(name).forEach(el => { if (el.textContent !== text) el.textContent = text; });

    function render(date) {
        const now = date ? date.getTime() : Date.now();
        const offer = current(now);
        const active = Boolean(offer);
        root.classList.toggle('holiday', active && Boolean(offer.holiday));
        fill('price', money(active ? offer.price : config.regularPrice));
        fill('regular', money(config.regularPrice));
        if (active) {
            fill('name', offer.name);
            fill('percent', Math.floor(100 * (1 - offer.price / config.regularPrice)) + '% off');
            fill('end', offer.lastDay);
        }
        document.querySelectorAll('[data-offer-only]').forEach(el => { el.hidden = !active; });
        if (active) {
            const seconds = Math.floor((new Date(offer.end).getTime() - now) / 1000);
            const two = value => String(value).padStart(2, '0');
            fill('days', two(Math.floor(seconds / 86400)));
            fill('hours', two(Math.floor(seconds / 3600) % 24));
            fill('minutes', two(Math.floor(seconds / 60) % 60));
            fill('seconds', two(seconds % 60));
        }
        return active;
    }

    function setUpCheckout() {
        const link = document.getElementById('proceedPurchase');
        if (!link) return;
        if (config.checkoutUrl) {
            link.href = config.checkoutUrl;
            return;
        }
        link.removeAttribute('href');
        link.setAttribute('aria-disabled', 'true');
        link.textContent = 'Checkout link pending';
    }

    // Nieve: solo mientras la portada está a la vista y si el visitante no ha pedido menos movimiento.
    function setUpSnow() {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        document.querySelectorAll('[data-snow]').forEach(canvas => {
            const context = canvas.getContext('2d');
            let flakes = [];
            let frame = 0;
            let last = 0;

            function resize() {
                const scale = Math.min(devicePixelRatio || 1, 2);
                const { width, height } = canvas.getBoundingClientRect();
                canvas.width = width * scale;
                canvas.height = height * scale;
                context.setTransform(scale, 0, 0, scale, 0, 0);
                const count = Math.min(110, Math.round(width / 13));
                flakes = Array.from({ length: count }, () => {
                    const depth = Math.random();
                    return {
                        x: Math.random() * width, y: Math.random() * height,
                        size: .7 + depth * 2.1, speed: 14 + depth * 34,
                        sway: Math.random() * 6.28, alpha: .22 + depth * .5
                    };
                });
            }

            function draw(time) {
                const step = Math.min((time - last) / 1000, .05);
                last = time;
                const width = canvas.clientWidth;
                const height = canvas.clientHeight;
                context.clearRect(0, 0, width, height);
                context.fillStyle = '#fff';
                for (const flake of flakes) {
                    flake.y += flake.speed * step;
                    flake.sway += step;
                    if (flake.y > height + 4) {
                        flake.y = -4;
                        flake.x = Math.random() * width;
                    }
                    context.globalAlpha = flake.alpha;
                    context.beginPath();
                    context.arc(flake.x + Math.sin(flake.sway) * 9, flake.y, flake.size, 0, 6.283);
                    context.fill();
                }
                frame = requestAnimationFrame(draw);
            }

            new ResizeObserver(resize).observe(canvas);
            new IntersectionObserver(([entry]) => {
                cancelAnimationFrame(frame);
                if (entry.isIntersecting) {
                    last = performance.now();
                    frame = requestAnimationFrame(draw);
                }
            }).observe(canvas);
        });
    }

    // Desde la cabecera, para que la página no aparezca un instante sin decorar.
    root.classList.toggle('holiday', Boolean(current(Date.now())?.holiday));

    document.addEventListener('DOMContentLoaded', () => {
        setUpCheckout();
        if (!render()) return;
        setUpSnow();
        const clock = setInterval(() => { if (!render()) clearInterval(clock); }, 1000);
    });

    return { config, render };
})();
