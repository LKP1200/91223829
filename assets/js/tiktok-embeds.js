// Loads each TikTok player as it approaches the viewport and reloads the ones
// that fail to start: now and then TikTok leaves a player black. A player that
// starts always posts a message to this page, so silence means it is stuck.
(function () {
    const WAIT_MS = 4000;
    const MAX_TRIES = 5;
    const waiting = new Set();

    function inView(frame) {
        const box = frame.getBoundingClientRect();
        return box.bottom > 0 && box.right > 0 && box.top < window.innerHeight && box.left < window.innerWidth;
    }

    function load(player) {
        player.tries += 1;
        if (player.tries > 1) {
            // A fresh iframe retries without adding an entry to the browser history.
            const fresh = player.frame.cloneNode(false);
            fresh.removeAttribute('src');
            player.frame.replaceWith(fresh);
            player.frame = fresh;
        }
        player.frame.src = player.frame.dataset.tiktokSrc;
        waiting.add(player);
        watch(player);
    }

    function watch(player) {
        player.timer = setTimeout(() => {
            // Browsers slow down what is off screen, so only judge players in view.
            if (document.hidden || !inView(player.frame)) return watch(player);
            // Never reload a player that someone is already using.
            if (player.tries >= MAX_TRIES || document.activeElement === player.frame) return waiting.delete(player);
            load(player);
        }, WAIT_MS);
    }

    window.addEventListener('message', event => {
        if (event.origin !== 'https://www.tiktok.com') return;
        waiting.forEach(player => {
            if (event.source !== player.frame.contentWindow) return;
            clearTimeout(player.timer);
            waiting.delete(player);
            player.frame.dataset.tiktokReady = player.tries;
        });
    });

    const start = frame => load({ frame, tries: 0 });
    const frames = document.querySelectorAll('iframe[data-tiktok-src]');
    if (!('IntersectionObserver' in window)) {
        frames.forEach(start);
        return;
    }
    const observer = new IntersectionObserver(entries => {
        entries.filter(entry => entry.isIntersecting).forEach(entry => {
            observer.unobserve(entry.target);
            start(entry.target);
        });
    }, { rootMargin: '600px' });
    frames.forEach(frame => observer.observe(frame));
})();