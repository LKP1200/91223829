(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    // The LuckyTools wheel turns into SmoothMotion's, once, when it is seen. The two buttons switch it by hand.
    const wheel = document.querySelector('.sm-wheel');
    if (wheel) {
        const buttons = wheel.querySelectorAll('button');
        const show = (app) => {
            wheel.dataset.app = app;
            buttons.forEach((button) => button.setAttribute('aria-pressed', button.dataset.app === app));
        };
        let turn = 0;
        let seen = null;
        buttons.forEach((button) => button.addEventListener('click', () => {
            clearTimeout(turn);
            if (seen) seen.disconnect();
            show(button.dataset.app);
        }));
        if (!still.matches && 'IntersectionObserver' in window) {
            show('pr');
            seen = new IntersectionObserver((entries) => {
                if (!entries[entries.length - 1].isIntersecting) return;
                seen.disconnect();
                turn = setTimeout(show, 1400, 'ae');
            }, { threshold: .5 });
            seen.observe(wheel);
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
