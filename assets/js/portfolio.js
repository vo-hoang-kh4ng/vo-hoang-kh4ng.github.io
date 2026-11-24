(function () {
    'use strict';

    var root = document.documentElement;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('pf-ready');

    /* Tháng hiện tại trên timeline */
    var month = new Date().getMonth() + 1;
    var cur = document.querySelector('[data-pf-timeline] [data-month="' + month + '"]');
    if (cur) cur.classList.add('is-current');

    /* Hiện dần khi cuộn, có stagger trong từng nhóm */
    document.querySelectorAll('[data-reveal-group]').forEach(function (g) {
        g.querySelectorAll('[data-reveal]').forEach(function (el, i) {
            el.style.setProperty('--d', Math.min(i, 8) * 70 + 'ms');
        });
    });

    var counted = new WeakSet();
    function countUp(el) {
        if (counted.has(el)) return;
        counted.add(el);
        var target = parseInt(el.getAttribute('data-count'), 10);
        if (reduce || !target) { el.textContent = target; return; }
        var start = null, dur = 900;
        function step(t) {
            if (!start) start = t;
            var p = Math.min((t - start) / dur, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(step);
        }
        el.textContent = '0';
        requestAnimationFrame(step);
    }

    var items = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window && !reduce) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.classList.add('is-in');
                e.target.querySelectorAll('[data-count]').forEach(countUp);
                io.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        items.forEach(function (el) { io.observe(el); });
    } else {
        items.forEach(function (el) { el.classList.add('is-in'); });
    }

    /* Chữ đổi luân phiên */
    var rot = document.querySelector('[data-rotate]');
    if (rot && !reduce) {
        var words = JSON.parse(rot.getAttribute('data-rotate'));
        var wi = 0;
        setInterval(function () {
            if (document.hidden) return;
            rot.classList.add('is-out');
            setTimeout(function () {
                wi = (wi + 1) % words.length;
                rot.textContent = words[wi];
                rot.classList.remove('is-out');
            }, 280);
        }, 3000);
    }

    /* Card sáng theo con trỏ */
    document.querySelectorAll('.pf-spot').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
    });

    /* Khung chat tự gõ */
    var chat = document.querySelector('[data-chat]');
    if (!chat || reduce) return;
    var body = chat.querySelector('[data-chat-body]');
    var convo = JSON.parse(chat.getAttribute('data-chat'));
    var visible = true, idx = 0, timer = null;

    function wait(ms) {
        return new Promise(function (res) { timer = setTimeout(res, ms); });
    }
    function whenActive() {
        return new Promise(function (res) {
            (function check() {
                if (visible && !document.hidden) res();
                else timer = setTimeout(check, 400);
            })();
        });
    }
    function el(cls, html) {
        var d = document.createElement('div');
        d.className = cls;
        d.innerHTML = html;
        return d;
    }

    async function play() {
        for (;;) {
            await whenActive();
            var c = convo[idx];
            body.classList.add('is-clearing');
            await wait(300);
            body.innerHTML = '';
            body.classList.remove('is-clearing');

            var u = el('pf-msg pf-msg-user is-pop', '<p></p>');
            u.querySelector('p').textContent = c.ask;
            body.appendChild(u);
            await wait(700);

            var a = el('pf-msg pf-msg-ai is-pop',
                '<span class="pf-avatar" aria-hidden="true">K</span>' +
                '<p><span class="pf-typing"><i></i><i></i><i></i></span></p>');
            body.appendChild(a);
            await wait(1100);

            var p = a.querySelector('p');
            p.textContent = '';
            var caret = document.createElement('span');
            caret.className = 'pf-caret';
            var text = document.createTextNode('');
            p.appendChild(text);
            p.appendChild(caret);
            for (var i = 0; i < c.answer.length; i++) {
                await whenActive();
                text.data += c.answer[i];
                var ch = c.answer[i];
                await wait(ch === ',' || ch === '.' || ch === ':' ? 140 : 18);
            }
            await wait(600);
            caret.remove();
            await wait(3200);
            idx = (idx + 1) % convo.length;
        }
    }

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(chat);
    }
    setTimeout(play, 1800);
})();
