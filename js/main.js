(() => {
    const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const limita = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
    const suave = t => 1 - Math.pow(1 - t, 3); // easeOutCubic

    document.getElementById('ano').textContent = new Date().getFullYear();

    /* ---------- Raio-X no nome ---------- */
    const xray = document.getElementById('xray');
    let ultimoToque = 0;

    function moverLente(x, y) {
        const r = xray.getBoundingClientRect();
        xray.style.setProperty('--mx', `${x - r.left}px`);
        xray.style.setProperty('--my', `${y - r.top}px`);
        ultimoToque = performance.now();
    }

    xray.addEventListener('pointermove', e => moverLente(e.clientX, e.clientY));
    xray.addEventListener('pointerdown', e => moverLente(e.clientX, e.clientY));

    // Sem interação, a lente passeia sozinha pelo nome
    function passear(t) {
        if (performance.now() - ultimoToque > 2500) {
            const r = xray.getBoundingClientRect();
            const s = reduz ? 0 : t / 1000;
            const x = r.width * (0.5 + 0.38 * Math.sin(s * 0.7));
            const y = r.height * (0.5 + 0.3 * Math.sin(s * 1.3));
            xray.style.setProperty('--mx', `${x}px`);
            xray.style.setProperty('--my', `${y}px`);
        }
        if (!reduz) requestAnimationFrame(passear);
    }
    requestAnimationFrame(passear);

    /* ---------- Cenas dos projetos ---------- */
    const cenas = [...document.querySelectorAll('.scene')].map(el => ({
        el,
        stage: el.querySelector('.stage'),
        device: el.querySelector('.device'),
        pecas: [...el.querySelectorAll('.piece')].map(p => ({
            el: p,
            d: parseFloat(p.style.getPropertyValue('--d')) || 0,
        })),
        shots: [...el.querySelectorAll('.shot')].map(s => ({ el: s, i: Number(s.style.getPropertyValue('--i')) })),
        legendas: [...el.querySelectorAll('.fw-caption span')],
        contou: false,
    }));

    const barra = document.querySelector('.progress span');

    function contar(cena) {
        if (cena.contou) return;
        cena.contou = true;
        cena.el.querySelectorAll('[data-count]').forEach(n => {
            const fim = Number(n.dataset.count);
            const t0 = performance.now();
            const passo = t => {
                const k = limita((t - t0) / 1200);
                n.textContent = Math.round(fim * suave(k));
                if (k < 1) requestAnimationFrame(passo);
            };
            requestAnimationFrame(passo);
        });
    }

    function atualizar() {
        const vh = window.innerHeight;
        const doc = document.documentElement;
        barra.style.setProperty('--sp', limita(doc.scrollTop / (doc.scrollHeight - vh)));

        let tema = '';
        for (const c of cenas) {
            const r = c.el.getBoundingClientRect();
            if (r.top < vh * 0.5 && r.bottom > vh * 0.5) tema = c.el.dataset.theme;
            if (r.bottom < -vh || r.top > vh * 2) continue; // fora da tela

            const p = reduz ? 1 : limita(-r.top / (r.height - vh));
            c.stage.style.setProperty('--p', p.toFixed(4));

            // 0 → 0.55 do trajeto: as peças se juntam
            const montagem = limita(p / 0.55);
            c.device.style.setProperty('--a', suave(montagem).toFixed(4));
            for (const pc of c.pecas) {
                const local = limita((montagem - pc.d) / (1 - 0.3));
                pc.el.style.setProperty('--pa', suave(local).toFixed(4));
            }

            // FitWay: depois de montado, as telas passam conforme a rolagem
            if (c.shots.length) {
                const atual = Math.min(c.shots.length - 1, Math.floor(limita((p - 0.55) / 0.4) * c.shots.length));
                c.shots.forEach(s => s.el.classList.toggle('gone', s.i < atual));
                c.legendas.forEach((l, i) => l.classList.toggle('on', i === atual));
            }

            const mostra = p > 0.5;
            c.el.classList.toggle('show', mostra);
            if (mostra) contar(c);
        }
        if (document.body.dataset.theme !== tema) {
            if (tema) document.body.dataset.theme = tema;
            else delete document.body.dataset.theme;
        }
    }

    let pedido = false;
    const agendar = () => {
        if (pedido) return;
        pedido = true;
        requestAnimationFrame(() => { pedido = false; atualizar(); });
    };
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    atualizar();

    /* ---------- Aparecer ao rolar ---------- */
    const obs = new IntersectionObserver(entradas => {
        entradas.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('in');
                obs.unobserve(e.target);
            }
        });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach((el, i) => {
        el.style.transitionDelay = `${(i % 4) * 0.07}s`;
        obs.observe(el);
    });

    /* ---------- Calculadora de IMC (mesma lógica do projeto original) ---------- */
    const res = document.getElementById('imc-res');
    document.getElementById('imc-calc').addEventListener('click', () => {
        const nome = document.getElementById('imc-nome').value.trim();
        const altura = Number(String(document.getElementById('imc-altura').value).replace(',', '.'));
        const peso = Number(String(document.getElementById('imc-peso').value).replace(',', '.'));

        if (!nome || !(altura > 0) || !(peso > 0)) {
            res.textContent = 'Preencha todos os campos corretamente!';
            return;
        }
        const imc = peso / (altura * altura);
        let classe;
        if (imc < 18.5) classe = 'abaixo do peso.';
        else if (imc < 25) classe = 'com peso ideal. Parabéns!';
        else if (imc < 30) classe = 'levemente acima do peso.';
        else if (imc < 35) classe = 'com obesidade grau I.';
        else if (imc < 40) classe = 'com obesidade grau II.';
        else classe = 'com obesidade grau III. Cuidado!';
        res.textContent = `${nome}, seu IMC é ${imc.toFixed(1).replace('.', ',')} e você está ${classe}`;
    });
})();
