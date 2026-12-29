(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    // Panel icons travel along the curve to their place, once, when the graph is seen.
    const curve = document.querySelector('.sm-curve');
    const icons = [...document.querySelectorAll('.sm-alt-graph image')];
    if (curve && icons.length) {
        const total = curve.getTotalLength();
        const place = (progress) => icons.forEach((icon, i) => {
            const end = .06 + .88 * i / (icons.length - 1);
            const point = curve.getPointAtLength(total * end * progress);
            icon.setAttribute('x', point.x - 31);
            icon.setAttribute('y', point.y - 31);
        });
        place(1);
        if (!still.matches && 'IntersectionObserver' in window) {
            const seen = new IntersectionObserver(([entry]) => {
                if (!entry.isIntersecting) return;
                seen.disconnect();
                const start = performance.now();
                requestAnimationFrame(function step(now) {
                    const t = Math.min(1, Math.max(0, (now - start) / 1300));
                    place(1 - Math.pow(1 - t, 4));
                    if (t < 1) requestAnimationFrame(step);
                });
            }, { threshold: .35 });
            seen.observe(curve.closest('.sm-alt-graph'));
        }
    }

    const links = document.querySelectorAll('[data-smoothmotion]');
    let leaving = null;
    let timer = 0;
    const reset = () => {
        clearTimeout(timer);
        if (leaving) leaving.remove();
        leaving = null;
    };

    links.forEach((link) => link.addEventListener('click', (event) => {
        // New-tab clicks and reduced motion keep the normal link behaviour.
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || still.matches) return;
        event.preventDefault();
        if (leaving) return;
        const box = link.querySelector('img').getBoundingClientRect();
        leaving = document.createElement('div');
        leaving.className = 'sm-leave';
        leaving.setAttribute('role', 'status');
        leaving.setAttribute('aria-label', 'Opening SmoothMotion');
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        leaving.style.setProperty('--x', `${x}px`);
        leaving.style.setProperty('--y', `${y}px`);
        leaving.style.setProperty('--r', `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))}px`);
        const letters = [...'SmoothMotion 2'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
        leaving.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 96C48 96 34 6 100 6"/></svg>'
            + `<div class="sm-leave-brand" aria-hidden="true"><img src="${link.querySelector('img').src}" alt=""><div class="sm-leave-name">${letters}</div></div>`;
        document.body.append(leaving);
        timer = setTimeout(() => { location.href = link.href; }, 1650);
    }));

    // Escape cancels; the Back button must not return to a covered page.
    addEventListener('keydown', (event) => { if (event.key === 'Escape') reset(); });
    addEventListener('pageshow', (event) => { if (event.persisted) reset(); });
})();
