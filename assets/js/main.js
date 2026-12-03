/* Academia Drena Corpus · tudo roda no navegador: sem login, sem servidor, sem salvar dados. */
(() => {
  'use strict';

  // Troque pelo endereço final do site quando publicar.
  const SITE_URL = 'https://leofonseca30102009.github.io/drena-corpus/';
  const WHATS = '5543996394404';
  const TZ = 'America/Sao_Paulo';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  document.documentElement.classList.add('js');

  /* ---------------- Tempo (America/Sao_Paulo) ---------------- */
  const fmtParts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
  });
  function spNow() {
    const o = {};
    fmtParts.formatToParts(new Date()).forEach(p => { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, mins: (+o.hour % 24) * 60 + (+o.minute) };
  }
  const WD_LONG = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const WD_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const WD_NAME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  // Funcionamento em minutos desde 00:00
  const OPEN = { 1: [330, 1260], 2: [330, 1260], 3: [330, 1260], 4: [330, 1260], 5: [330, 1260], 6: [600, 780] };
  const DANCE_DAYS = [1, 3];
  const DANCE_TIME = '19:00';
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const toHHMM = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  // Horários de aula de 1 em 1 hora dentro do funcionamento.
  // Seg a sex abre às 05:30: a primeira aula é 05:30 e as seguintes começam na hora cheia (06:00 a 20:00).
  function slotsFor(wd) {
    if (wd === 6) return ['10:00', '11:00', '12:00'];
    if (!OPEN[wd]) return [];
    const out = ['05:30'];
    for (let h = 6; h <= 20; h++) out.push(toHHMM(h * 60));
    return out;
  }

  function dayInfo(offset) {
    const n = spNow();
    const dt = new Date(Date.UTC(n.y, n.m - 1, n.d + offset));
    const wd = dt.getUTCDay();
    return { offset, wd, day: dt.getUTCDate(), month: dt.getUTCMonth(), date: dt };
  }

  /* ---------------- Status de hoje (hero + faixa de horários) ---------------- */
  function nextOpening(fromOffset) {
    for (let i = fromOffset; i < fromOffset + 8; i++) {
      const di = dayInfo(i);
      if (OPEN[di.wd]) return { ...di, at: toHHMM(OPEN[di.wd][0]) };
    }
    return null;
  }
  function relDay(offset, wd) {
    if (offset === 0) return 'hoje';
    if (offset === 1) return 'amanhã';
    return WD_NAME[wd];
  }
  function renderToday() {
    const pill = $('#statusPill');
    const now = spNow();
    const today = dayInfo(0);
    const hrs = OPEN[today.wd];
    const open = !!hrs && now.mins >= hrs[0] && now.mins < hrs[1];
    if (pill) {
      $('#statusText').textContent = open ? 'Aberto agora' : 'Fechado agora';
      pill.classList.toggle('is-open', open);
      pill.classList.toggle('is-closed', !open);
    }
    $$('.hours-row [data-days]').forEach(el => {
      el.classList.toggle('is-today', el.dataset.days.split(',').map(Number).includes(today.wd));
    });
  }
  renderToday();
  setInterval(renderToday, 60 * 1000);

  /* ---------------- Cabeçalho e menu ---------------- */
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const toggle = $('.menu-toggle');
  const menu = $('#menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('.sr', toggle).textContent = open ? 'Fechar menu' : 'Abrir menu';
    $('use', toggle).setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(spNow().y);

  /* ---------------- Revelação ao rolar ---------------- */
  const revealEls = $$('.about-grid, .mod-cards, .tool, .hours, .booking');
  if ('IntersectionObserver' in window) {
    revealEls.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(el => io.observe(el));
  }

  // CTA fixo no celular: aparece depois do hero e some perto do agendador.
  const sticky = $('#stickyCta');
  if (sticky && 'IntersectionObserver' in window) {
    let heroVisible = true, bookingVisible = false, footerVisible = false, typing = false;
    const upd = () => sticky.classList.toggle('show', !heroVisible && !bookingVisible && !footerVisible && !typing);
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; upd(); }).observe($('.hero'));
    new IntersectionObserver(([en]) => { bookingVisible = en.isIntersecting; upd(); }, { threshold: 0.05 }).observe($('#agendar'));
    new IntersectionObserver(([en]) => { footerVisible = en.isIntersecting; upd(); }).observe($('.site-footer'));
    // Some enquanto a pessoa digita: o teclado do celular empurraria o botão para cima dos campos.
    const isField = el => el && el.matches && el.matches('input:not([type=radio]):not([type=file]), select, textarea');
    document.addEventListener('focusin', e => { if (isField(e.target)) { typing = true; upd(); } });
    document.addEventListener('focusout', e => { if (isField(e.target)) { typing = false; upd(); } });
  }

  /* ---------------- Utilidades ---------------- */
  const fmtInt = n => Math.round(n).toLocaleString('pt-BR');
  function showError(el, msg) { el.textContent = msg; el.hidden = !msg; }
  function numField(form, name, min, max, label) {
    const input = form.elements[name];
    const v = parseFloat(String(input.value).replace(',', '.'));
    const ok = Number.isFinite(v) && v >= min && v <= max;
    input.setAttribute('aria-invalid', String(!ok));
    return ok ? v : { error: `${label}: use um valor entre ${min} e ${max}.`, input };
  }
  document.addEventListener('input', e => {
    if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') e.target.setAttribute('aria-invalid', 'false');
  });
  function openExternal(url) {
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------------- Balança de calorias ---------------- */
  const GOALS = { emagrecer: 'Emagrecer', manter: 'Manter o peso', ganhar: 'Ganhar massa' };
  let lastBalance = null;

  $('#balForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.currentTarget;
    const err = $('#balError');
    const sexo = f.elements.sexo.value;
    const objetivo = f.elements.objetivo.value;
    const idade = numField(f, 'idade', 14, 90, 'Idade');
    const peso = numField(f, 'peso', 35, 250, 'Peso (kg)');
    const altura = numField(f, 'altura', 130, 220, 'Altura (cm)');
    const bad = [idade, peso, altura].find(v => typeof v === 'object');
    if (!sexo) return showError(err, 'Escolha o sexo para o cálculo.');
    if (bad) { showError(err, bad.error); bad.input.focus(); return; }
    if (!objetivo) return showError(err, 'Escolha o seu objetivo.');
    showError(err, '');

    const fator = parseFloat(f.elements.atividade.value);
    const tmb = 10 * peso + 6.25 * altura - 5 * idade + (sexo === 'm' ? 5 : -161);
    const gasto = Math.round(tmb * fator / 10) * 10;
    let meta = gasto;
    if (objetivo === 'emagrecer') meta = Math.max(gasto - 500, sexo === 'm' ? 1500 : 1200);
    if (objetivo === 'ganhar') meta = gasto + 300;
    meta = Math.round(meta / 10) * 10;
    const diff = meta - gasto;
    const situ = Math.abs(diff) <= 50 ? 'equilibrio' : diff < 0 ? 'deficit' : 'superavit';
    const situText = situ === 'equilibrio' ? 'Equilíbrio' : `${situ === 'deficit' ? 'Déficit' : 'Superávit'} de ${fmtInt(Math.abs(diff))} kcal`;

    // Só o resultado fica guardado para o cartão: sem peso, idade ou altura.
    lastBalance = { meta, gasto, diff, situ, situText, objetivo, goalLabel: GOALS[objetivo] };

    $('#balMeta').textContent = fmtInt(meta);
    const pill = $('#balPill');
    pill.textContent = situText;
    pill.classList.toggle('is-even', situ === 'equilibrio');
    $('#balEat').textContent = `${fmtInt(meta)} kcal`;
    $('#balBurn').textContent = `${fmtInt(gasto)} kcal`;

    const res = $('#balResult');
    const firstTime = res.hidden;
    res.hidden = false;
    $('#story').hidden = true;
    const beam = $('#beam');
    beam.style.transform = 'rotate(0deg)';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      beam.style.transform = `rotate(${tilt(gasto - meta)}deg)`;
    }));
    if (firstTime) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    res.focus({ preventScroll: true });
  });
  const tilt = d => Math.max(-12, Math.min(12, d / 45));

  /* ---------------- Cartão para Stories (canvas 1080x1920) ---------------- */
  const canvas = $('#storyCanvas');
  let storyBlob = null, storyUrl = null;

  function fitFont(ctx, text, weight, size, family, maxW) {
    let s = size;
    do { ctx.font = `${weight} ${s}px ${family}`; s -= 4; } while (ctx.measureText(text).width > maxW && s > 20);
  }

  async function drawCard(b) {
    if (document.fonts) {
      await Promise.all([
        document.fonts.load('900 120px "Big Shoulders"'),
        document.fonts.load('800 60px "Big Shoulders"'),
        document.fonts.load('600 36px "Archivo"'),
        document.fonts.load('400 36px "Archivo"')
      ]).catch(() => {});
      await document.fonts.ready;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas indisponível');
    const W = 1080, H = 1920, X = 88;
    const D = '"Big Shoulders", "Arial Narrow", sans-serif';
    const B = '"Archivo", system-ui, sans-serif';
    const RED = '#e3121b', BONE = '#f3f1ee', INK = '#0b0b0c', MUTE = '#a5a5ad';
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    // Bloco vermelho do hero
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.arc(1010, 150, 330, 0, Math.PI * 2); ctx.fill();

    // Marca
    ctx.fillStyle = '#ff5a5f';
    ctx.font = `600 30px ${B}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
    ctx.fillText('ACADEMIA', X, 150);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = BONE;
    ctx.font = `900 104px ${D}`;
    ctx.fillText('DRENA CORPUS', X, 246);

    // Título
    ctx.font = `900 132px ${D}`;
    ctx.fillText('MINHA BALANÇA', X, 560);
    ctx.fillStyle = RED;
    ctx.fillText('DE CALORIAS', X, 680);

    // Meta
    ctx.fillStyle = MUTE;
    ctx.font = `600 38px ${B}`;
    ctx.fillText('Meta diária', X, 820);
    ctx.fillStyle = BONE;
    ctx.font = `900 300px ${D}`;
    const metaTxt = fmtInt(b.meta);
    ctx.fillText(metaTxt, X - 6, 1080);
    const mw = ctx.measureText(metaTxt).width;
    ctx.fillStyle = MUTE;
    ctx.font = `800 64px ${D}`;
    ctx.fillText('KCAL/DIA', X + mw + 18, 1080);

    // Situação
    const pillTxt = b.situText.toUpperCase();
    ctx.font = `800 58px ${D}`;
    const pw = ctx.measureText(pillTxt).width + 72;
    ctx.fillStyle = b.situ === 'equilibrio' ? BONE : RED;
    roundRect(ctx, X, 1130, pw, 96, 48); ctx.fill();
    ctx.fillStyle = b.situ === 'equilibrio' ? INK : '#fff';
    ctx.fillText(pillTxt, X + 36, 1198);

    ctx.fillStyle = '#d6d6db';
    ctx.font = `400 40px ${B}`;
    ctx.fillText('Objetivo: ', X, 1300);
    const ow = ctx.measureText('Objetivo: ').width;
    ctx.fillStyle = BONE;
    ctx.font = `600 40px ${B}`;
    ctx.fillText(b.goalLabel, X + ow, 1300);

    // Balança simplificada
    const cx = 540, py = 1400, half = 300;
    const ang = tilt(b.gasto - b.meta) * Math.PI / 180;
    ctx.strokeStyle = '#5b5b62'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx, 1600); ctx.moveTo(cx - 110, 1612); ctx.lineTo(cx + 110, 1612); ctx.stroke();
    ctx.save();
    ctx.translate(cx, py); ctx.rotate(ang);
    ctx.strokeStyle = BONE; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(-half, 0); ctx.lineTo(half, 0); ctx.stroke();
    ctx.restore();
    // pratos ficam na horizontal, pendurados nas pontas do braço
    [[-1, RED, 'COME'], [1, BONE, 'GASTA']].forEach(([side, color, label]) => {
      const tx = cx + side * half * Math.cos(ang);
      const ty = py + side * half * Math.sin(ang);
      const ex = tx, ey = ty + 120;
      ctx.strokeStyle = '#8a8a92'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(ex - 80, ey); ctx.moveTo(tx, ty); ctx.lineTo(ex + 80, ey); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(ex - 86, ey); ctx.lineTo(ex + 86, ey);
      ctx.ellipse(ex, ey, 86, 34, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = MUTE; ctx.font = `800 38px ${D}`; ctx.textAlign = 'center';
      ctx.fillText(label, ex, ey + 90);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(cx, py, 18, 0, Math.PI * 2); ctx.fill();

    // Rodapé vermelho
    ctx.fillStyle = RED; ctx.fillRect(0, 1700, W, 220);
    ctx.fillStyle = '#fff';
    fitFont(ctx, '@drenacorpuscalifornia', 900, 92, D, W - 2 * X);
    ctx.fillText('@drenacorpuscalifornia', X, 1800);
    fitFont(ctx, `Faça a sua em ${SITE_URL}`, 500, 38, B, W - 2 * X);
    ctx.fillText(`Faça a sua em ${SITE_URL}`, X, 1866);

    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('toBlob vazio')), 'image/png');
      } catch (er) { reject(er); }
    });
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  const cardBtn = $('#cardOpen');
  cardBtn.addEventListener('click', async () => {
    if (!lastBalance) return;
    const story = $('#story');
    const err = $('#storyError');
    story.hidden = false;
    showError(err, '');
    cardBtn.disabled = true;
    const label = cardBtn.lastChild;
    const prev = label.textContent;
    label.textContent = 'Gerando cartão…';
    try {
      storyBlob = await drawCard(lastBalance);
      if (storyUrl) URL.revokeObjectURL(storyUrl);
      storyUrl = URL.createObjectURL(storyBlob);
      $('#storyImg').src = storyUrl;
      $$('.story-actions .btn').forEach(b => { b.disabled = false; });
    } catch (er) {
      storyBlob = null;
      $$('.story-actions .btn').forEach(b => { b.disabled = true; });
      showError(err, 'Não deu para gerar o cartão neste navegador. Tire um print do resultado acima ou tente pelo Chrome ou Safari.');
    } finally {
      cardBtn.disabled = false;
      label.textContent = prev;
      story.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  function downloadStory() {
    if (!storyUrl) return;
    const a = document.createElement('a');
    a.href = storyUrl; a.download = 'drena-corpus-minha-balanca.png';
    document.body.appendChild(a); a.click(); a.remove();
  }
  $('#storyDownload').addEventListener('click', downloadStory);
  $('#storyShare').addEventListener('click', async () => {
    if (!storyBlob) return;
    const file = new File([storyBlob], 'drena-corpus-minha-balanca.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Minha balança de calorias', text: '@drenacorpuscalifornia' });
      } catch (er) {
        if (er && er.name !== 'AbortError') downloadStory();
      }
    } else {
      downloadStory();
    }
  });

  /* ---------------- Água por dia ---------------- */
  $('#waterForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.currentTarget;
    const peso = numField(f, 'peso', 35, 250, 'Peso (kg)');
    if (typeof peso === 'object') { showError($('#waterError'), peso.error); peso.input.focus(); return; }
    showError($('#waterError'), '');
    const ml = peso * 35 + (f.elements.treino.value === '1' ? 500 : 0);
    const litros = (Math.round(ml / 100) / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1 });
    $('#waterL').textContent = litros;
    $('#waterCups').textContent = `Cerca de ${Math.ceil(ml / 250)} copos de 250 ml ao longo do dia.`;
    const res = $('#waterResult');
    res.hidden = false;
    res.focus({ preventScroll: true });
  });

  /* ---------------- Traga um amigo ---------------- */
  const INVITE = `Descobri a Academia Drena Corpus em Califórnia-PR e lembrei de você. Dá uma olhada: ${SITE_URL}`;
  document.addEventListener('click', async e => {
    const btn = e.target.closest('.js-invite');
    if (!btn) return;
    const fb = $('#inviteFeedback');
    if (navigator.share) {
      try {
        await navigator.share({ text: INVITE });
        if (fb) fb.textContent = 'Convite enviado. Valeu!';
        return;
      } catch (er) {
        if (er && er.name === 'AbortError') return;
      }
    }
    openExternal(`https://wa.me/?text=${encodeURIComponent(INVITE)}`);
    if (fb) fb.textContent = 'Abrimos o WhatsApp com o convite pronto.';
  });

  /* ---------------- Agendador: um passo por vez ---------------- */
  const bk = { day: null, time: null, modal: null, preferModal: null, autoModal: false };
  const steps = { day: $('#stepDay'), time: $('#stepTime'), modal: $('#stepModal'), name: $('#stepName') };
  const dayStrip = $('#dayStrip'), timeGrid = $('#timeGrid'), modalGrid = $('#modalGrid');
  const goalSel = $('#bkGoal'), otherWrap = $('#bkOtherWrap');

  function availableSlots(di) {
    let s = slotsFor(di.wd);
    if (di.offset === 0) { const now = spNow().mins; s = s.filter(t => toMin(t) > now); }
    return s;
  }
  const isDance = (di, t) => DANCE_DAYS.includes(di.wd) && t === DANCE_TIME;
  const dayLabel = di => `${WD_LONG[di.wd]}, ${String(di.day).padStart(2, '0')}/${String(di.month + 1).padStart(2, '0')}`;
  const dayShort = di => `${WD_SHORT[di.wd][0].toUpperCase()}${WD_SHORT[di.wd].slice(1)}, ${String(di.day).padStart(2, '0')}/${String(di.month + 1).padStart(2, '0')}`;

  function renderDays() {
    dayStrip.innerHTML = '';
    for (let i = 0; i < 7; i++) {
      const di = dayInfo(i);
      const closed = di.wd === 0;
      const over = !closed && availableSlots(di).length === 0;
      const note = closed ? 'fechado' : over ? 'encerrado' : i === 0 ? 'hoje' : i === 1 ? 'amanhã' : MONTHS[di.month];
      const lab = document.createElement('label');
      lab.className = 'day';
      lab.innerHTML = `<input type="radio" name="dia" value="${i}" ${closed || over ? 'disabled' : ''}><span><small>${WD_SHORT[di.wd]}</small><b>${di.day}</b><em>${note}</em></span>`;
      $('input', lab).setAttribute('aria-label', `${WD_LONG[di.wd]}, ${di.day} de ${MONTHS[di.month]}${closed ? ', fechado' : over ? ', sem horários hoje' : ''}`);
      dayStrip.appendChild(lab);
    }
  }
  function renderTimes() {
    const di = dayInfo(bk.day);
    timeGrid.innerHTML = '';
    availableSlots(di).forEach(t => {
      const dance = isDance(di, t);
      const lab = document.createElement('label');
      lab.className = 'chip';
      lab.innerHTML = `<input type="radio" name="hora" value="${t}"${bk.time === t ? ' checked' : ''}><span>${t}${dance ? '<small>+ dança</small>' : ''}</span>`;
      if (dance) $('input', lab).setAttribute('aria-label', `${t}, também tem aula de dança`);
      timeGrid.appendChild(lab);
    });
  }
  function renderModals() {
    const opts = ['Musculação'].concat(isDance(dayInfo(bk.day), bk.time) ? ['Aula de dança'] : []);
    modalGrid.innerHTML = opts.map(m => `<label class="chip"><input type="radio" name="modalidade" value="${m}"${bk.modal === m ? ' checked' : ''}><span>${m}</span></label>`).join('');
    return opts;
  }

  function show(stepKey) {
    Object.entries(steps).forEach(([k, el]) => { el.hidden = k !== stepKey; });
    renderDone();
    const el = steps[stepKey];
    const target = $('input:checked:not(:disabled)', el) || $('input:not(:disabled), select', el);
    if (target && document.activeElement && document.activeElement !== document.body && $('#agendar').contains(document.activeElement)) {
      target.focus({ preventScroll: true });
    }
  }
  function renderDone() {
    const ol = $('#doneSteps');
    const items = [];
    if (bk.day !== null && steps.day.hidden) items.push(['day', dayShort(dayInfo(bk.day))]);
    if (bk.time && (steps.modal.hidden === false || steps.name.hidden === false)) items.push(['time', bk.time]);
    if (bk.modal && steps.name.hidden === false) items.push(['modal', bk.modal, bk.autoModal]);
    ol.innerHTML = items.map(([k, txt, fixed]) =>
      `<li>${txt}${fixed ? '' : ` <button type="button" data-edit="${k}" aria-label="Alterar ${k === 'day' ? 'o dia' : k === 'time' ? 'o horário' : 'a modalidade'}">Alterar</button>`}</li>`).join('');
  }
  $('#doneSteps').addEventListener('click', e => {
    const b = e.target.closest('[data-edit]');
    if (!b) return;
    const k = b.dataset.edit;
    if (k === 'day') { renderDays(); const r = $(`input[value="${bk.day}"]`, dayStrip); if (r && !r.disabled) r.checked = true; show('day'); }
    if (k === 'time') { renderTimes(); show('time'); }
    if (k === 'modal') { renderModals(); show('modal'); }
    steps[k === 'day' ? 'day' : k === 'time' ? 'time' : 'modal'].querySelector('input:checked, input')?.focus();
  });

  dayStrip.addEventListener('change', e => {
    bk.day = Number(e.target.value);
    bk.time = null; bk.modal = null;
    renderTimes();
    show('time');
  });
  timeGrid.addEventListener('change', e => {
    bk.time = e.target.value;
    bk.modal = null;
    const opts = renderModals();
    const pick = opts.length === 1 ? opts[0] : null;
    if (pick) { bk.modal = pick; bk.autoModal = true; show('name'); }
    else { bk.autoModal = false; show('modal'); }
  });
  modalGrid.addEventListener('change', e => {
    bk.modal = e.target.value;
    bk.autoModal = false;
    show('name');
  });
  goalSel.addEventListener('change', () => { otherWrap.hidden = goalSel.value !== 'outro'; });

  $('#booker').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#bkError');
    const nameEl = $('#bkName');
    const nome = nameEl.value.trim().replace(/\s+/g, ' ');
    if (nome.length < 2) { nameEl.setAttribute('aria-invalid', 'true'); showError(err, 'Digite seu nome para a academia saber quem é.'); nameEl.focus(); return; }
    const di = dayInfo(bk.day);
    if (bk.day === null || !bk.time || !bk.modal) { showError(err, 'Escolha dia, horário e modalidade.'); return; }
    if (!availableSlots(di).includes(bk.time)) {
      showError(err, 'Esse horário já passou. Escolha outro.');
      renderTimes(); bk.time = null; show('time');
      return;
    }
    showError(err, '');
    const modalTxt = bk.modal === 'Aula de dança' ? 'dança' : 'musculação';
    const goal = goalSel.value === 'outro' ? (($('#bkOther').value || '').trim() || 'outro') : goalSel.value;
    let msg = `Olá, meu nome é ${nome}. Vim pelo site e gostaria de agendar uma aula experimental de ${modalTxt} no dia ${dayLabel(di)} às ${bk.time}.`;
    if (goal) msg += ` Meu objetivo: ${goal}.`;
    openExternal(`https://wa.me/${WHATS}?text=${encodeURIComponent(msg)}`);
  });

  // Cartões de modalidade: guardam a preferência (a dança só aparece nos horários dela).
  $$('[data-modal]').forEach(a => a.addEventListener('click', () => { bk.preferModal = a.dataset.modal; }));

  // Cartões "Emagrecer" e "Ganhar massa": pré-escolhem o objetivo.
  $$('[data-goal]').forEach(a => a.addEventListener('click', () => { goalSel.value = a.dataset.goal; otherWrap.hidden = true; }));

  renderDays();
  show('day');

  // Se a página ficar aberta de um dia para o outro, refaz os dias.
  let lastDay = spNow().d;
  setInterval(() => {
    const d = spNow().d;
    if (d !== lastDay) { lastDay = d; bk.day = null; bk.time = null; bk.modal = null; renderDays(); show('day'); }
  }, 60 * 1000);

  /* ---------------- Meta batida = story (canvas 1080x1920, ao vivo) ---------------- */
  const goalForm = $('#goalForm');
  const goalCanvas = $('#goalCanvas');
  const goalFields = $('#goalFields');
  const goalErr = $('#goalError');
  let goalPhoto = null, goalPhotoUrl = null, drawQueued = false, fontsReady = false;
  const logoImg = new Image();
  if (window.DRENA_LOGO) { logoImg.onload = () => queueGoalDraw(); logoImg.src = window.DRENA_LOGO; }

  const EXERCISES = [['Agachamento', 'no'], ['Supino', 'no'], ['Leg press', 'no'], ['Levantamento terra', 'no'], ['Puxada', 'na'], ['Remada', 'na'], ['Outro', '']];
  const numInput = (name, label, value, min, max, ph) =>
    `<label class="field"><span class="label">${label}</span><input type="number" name="${name}" inputmode="decimal" min="${min}" max="${max}" step="any" value="${value}" placeholder="${ph || ''}"></label>`;
  const GOAL_UI = {
    carga: `<div class="field-row two"><label class="field"><span class="label">Exercício</span><select name="ex">${EXERCISES.map(([e]) => `<option>${e}</option>`).join('')}</select></label>${numInput('n', 'Carga (kg)', 80, 1, 999, 'kg')}</div>
      <label class="field" data-other hidden><span class="label">Qual exercício?</span><input type="text" name="exOutro" maxlength="22" placeholder="Ex.: afundo"></label>`,
    semana: `<div class="field-row two">${numInput('n', 'Treinos feitos', 5, 1, 14)}${numInput('m', 'Meta da semana', 5, 1, 14)}</div>`,
    dias: numInput('n', 'Dias seguidos treinando', 30, 1, 999),
    meses: numInput('n', 'Meses de treino', 3, 1, 240),
    kg: `${numInput('n', 'Quantos kg a menos', 5, 0.5, 150, 'kg')}<p class="fine">Só aparece no story porque é você quem escolhe postar.</p>`,
    danca: numInput('n', 'Aulas de dança feitas', 8, 1, 999),
    outra: `<label class="field"><span class="label">Qual foi a meta?</span><input type="text" name="txt" maxlength="34" placeholder="Ex.: correr 5 km sem parar" value="Primeira barra fixa"></label>
      <div class="field-row two">${numInput('n', 'Número (opcional)', '', 0, 99999)}<label class="field"><span class="label">Unidade (opcional)</span><input type="text" name="un" maxlength="8" placeholder="km, reps…"></label></div>`
  };

  function renderGoalFields() {
    goalFields.innerHTML = GOAL_UI[goalForm.elements.tipo.value];
  }

  const fmtNum = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  function goalData() {
    const tipo = goalForm.elements.tipo.value;
    const get = n => { const el = goalFields.querySelector(`[name="${n}"]`); return el ? el.value.trim() : ''; };
    const num = n => { const v = parseFloat(get(n).replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : null; };
    const n = num('n');
    let big = '', unit = '', desc = '', error = '';
    const need = label => { error = `Preencha ${label} para montar o story.`; return '?'; };
    switch (tipo) {
      case 'carga': {
        const ex = get('ex');
        const art = (EXERCISES.find(e => e[0] === ex) || [])[1];
        const name = ex === 'Outro' ? get('exOutro') : ex;
        big = n ? fmtNum(n) : need('a carga'); unit = 'KG';
        desc = name ? `${art ? art + ' ' : ''}${name}` : 'carga nova';
        break;
      }
      case 'semana': {
        const m = num('m');
        big = n && m ? fmtNum(n) : need('os treinos da semana'); unit = m ? `DE ${fmtNum(m)}` : '';
        desc = 'treinos na semana';
        break;
      }
      case 'dias': big = n ? fmtNum(n) : need('os dias'); unit = n === 1 ? 'DIA' : 'DIAS'; desc = 'seguidos de treino'; break;
      case 'meses': big = n ? fmtNum(n) : need('os meses'); unit = n === 1 ? 'MÊS' : 'MESES'; desc = 'treinando na Drena'; break;
      case 'kg': big = n ? `-${fmtNum(n)}` : need('os quilos'); unit = 'KG'; desc = 'a menos na balança'; break;
      case 'danca': big = n ? fmtNum(n) : need('as aulas'); unit = n === 1 ? 'AULA' : 'AULAS'; desc = 'de dança concluídas'; break;
      case 'outra': big = n ? fmtNum(n) : ''; unit = get('un'); desc = get('txt') || 'minha meta'; break;
    }
    return { big, unit: unit.toUpperCase(), desc: desc.toUpperCase(), error };
  }

  const THEMES = {
    vermelho: { bg: '#e3121b', fg: '#ffffff', accent: '#0b0b0c', deco: '#c80f17', kicker: '#ffffff', sub: 'rgba(255,255,255,.88)', stampBg: '#0b0b0c', stampFg: '#ffffff', footBg: '#0b0b0c' },
    preto: { bg: '#0b0b0c', fg: '#f3f1ee', accent: '#e3121b', deco: '#e3121b', kicker: '#ff5a5f', sub: '#a5a5ad', stampBg: '#e3121b', stampFg: '#ffffff', footBg: '#e3121b' },
    claro: { bg: '#f4f3f0', fg: '#141416', accent: '#e3121b', deco: '#e3121b', kicker: '#b80d14', sub: '#4a4a51', stampBg: '#e3121b', stampFg: '#ffffff', footBg: '#0b0b0c' }
  };

  function wrapLines(ctx, text, maxW, maxLines, weight, size, min, family) {
    for (let s = size; s >= min; s -= 4) {
      ctx.font = `${weight} ${s}px ${family}`;
      const words = text.split(/\s+/);
      const lines = [];
      let cur = '';
      words.forEach(w => {
        const t = cur ? cur + ' ' + w : w;
        if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
      });
      if (cur) lines.push(cur);
      if (lines.length <= maxLines && lines.every(l => ctx.measureText(l).width <= maxW)) return { lines, size: s };
    }
    ctx.font = `${weight} ${min}px ${family}`;
    return { lines: [text], size: min };
  }

  function drawGoal() {
    drawQueued = false;
    const ctx = goalCanvas.getContext('2d');
    if (!ctx) return;
    const d = goalData();
    showError(goalErr, d.error);
    const th = THEMES[goalForm.elements.tema.value] || THEMES.vermelho;
    const W = 1080, H = 1920, X = 88, MAXW = W - 2 * X;
    const D = '"Big Shoulders", "Arial Narrow", sans-serif';
    const B = '"Archivo", system-ui, sans-serif';
    const photo = goalPhoto;
    const hasLS = 'letterSpacing' in ctx;
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (hasLS) ctx.letterSpacing = '0px';

    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);

    let top;
    if (photo) {
      // Foto em P&B cobrindo o topo, esmaecendo para a cor do tema.
      const PH = 1120;
      const r = Math.max(W / photo.naturalWidth, PH / photo.naturalHeight);
      const pw = photo.naturalWidth * r, ph = photo.naturalHeight * r;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, PH); ctx.clip();
      if ('filter' in ctx) ctx.filter = 'grayscale(1) contrast(1.12)';
      ctx.drawImage(photo, (W - pw) / 2, (PH - ph) / 2, pw, ph);
      ctx.filter = 'none';
      ctx.restore();
      let g = ctx.createLinearGradient(0, 0, 0, 380);
      g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 380);
      g = ctx.createLinearGradient(0, 700, 0, PH);
      g.addColorStop(0, hexA(th.bg, 0)); g.addColorStop(1, hexA(th.bg, 1));
      ctx.fillStyle = g; ctx.fillRect(0, 700, W, PH - 700 + 1);
      top = { stamp: 930, num: 1290, numMax: 290, desc: 96, descMax: 80 };
    } else {
      ctx.fillStyle = th.deco;
      ctx.beginPath(); ctx.arc(1010, 230, 330, 0, Math.PI * 2); ctx.fill();
      top = { stamp: 640, num: 1200, numMax: 460, desc: 116, descMax: 104 };
    }

    // Marca: logo + nome
    if (logoImg.complete && logoImg.naturalWidth) {
      ctx.save(); roundRect(ctx, X, 96, 112, 112, 22); ctx.clip();
      ctx.drawImage(logoImg, X, 96, 112, 112); ctx.restore();
    }
    const onPhoto = !!photo;
    ctx.fillStyle = onPhoto ? '#ffffff' : th.kicker;
    ctx.font = `600 26px ${B}`;
    if (hasLS) ctx.letterSpacing = '5px';
    ctx.fillText('ACADEMIA', X + 136, 140);
    if (hasLS) ctx.letterSpacing = '0px';
    ctx.fillStyle = onPhoto ? '#ffffff' : th.fg;
    ctx.font = `900 68px ${D}`;
    ctx.fillText('DRENA CORPUS', X + 134, 202);

    // Selo "META BATIDA"
    ctx.save();
    ctx.translate(X, top.stamp); ctx.rotate(-0.05);
    ctx.font = `800 74px ${D}`;
    const stTxt = 'META BATIDA';
    const stW = 60 + 26 + ctx.measureText(stTxt).width + 56;
    ctx.fillStyle = th.stampBg; roundRect(ctx, 0, 0, stW, 120, 60); ctx.fill();
    ctx.strokeStyle = th.stampFg; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(66, 60, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(52, 61); ctx.lineTo(62, 71); ctx.lineTo(81, 50); ctx.stroke();
    ctx.fillStyle = th.stampFg; ctx.fillText(stTxt, 112, 88);
    ctx.restore();

    // Número grande + unidade
    let y = top.num;
    if (d.big) {
      let S = top.numMax, uS, nW, uW;
      do {
        uS = Math.round(S * 0.34);
        ctx.font = `900 ${S}px ${D}`; nW = ctx.measureText(d.big).width;
        ctx.font = `800 ${uS}px ${D}`; uW = d.unit ? ctx.measureText(d.unit).width + 22 : 0;
        if (nW + uW <= MAXW) break;
        S -= 8;
      } while (S > 120);
      ctx.fillStyle = th.fg; ctx.font = `900 ${S}px ${D}`;
      ctx.fillText(d.big, X - 6, y);
      if (d.unit) { ctx.fillStyle = th.accent; ctx.font = `800 ${uS}px ${D}`; ctx.fillText(d.unit, X + nW + 16, y); }
      y += Math.round(top.desc * 1.4);
    } else {
      y = top.num - Math.round(top.numMax * 0.45);
      if (d.unit) d.desc = `${d.desc} ${d.unit}`;
    }

    // Descrição
    const big = !d.big;
    const wl = wrapLines(ctx, d.desc, MAXW, big ? 3 : 2, 900, big ? 170 : top.desc, 48, D);
    ctx.fillStyle = big ? th.fg : th.fg;
    wl.lines.forEach((l, i) => ctx.fillText(l, X, y + i * Math.round(wl.size * 0.98)));
    y += (wl.lines.length - 1) * Math.round(wl.size * 0.98) + 84;

    // Data + nome
    const n = spNow();
    const dateTxt = `${String(n.d).padStart(2, '0')} ${MONTHS[n.m - 1]} ${n.y}`;
    const name = ($('#goalName').value || '').trim();
    ctx.fillStyle = th.sub; ctx.font = `600 38px ${B}`;
    ctx.fillText(name ? `${dateTxt}  ·  ${name}` : dateTxt, X, Math.min(y, 1620));

    // Rodapé
    ctx.fillStyle = th.footBg; ctx.fillRect(0, 1690, W, 230);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, '@drenacorpuscalifornia', 900, 88, D, MAXW);
    ctx.fillText('@drenacorpuscalifornia', X, 1790);
    fitFont(ctx, `Treino na Academia Drena Corpus · ${SITE_URL}`, 500, 34, B, MAXW);
    ctx.fillText(`Treino na Academia Drena Corpus · ${SITE_URL}`, X, 1852);
    ctx.restore();
  }
  function hexA(hex, a) {
    const v = parseInt(hex.slice(1), 16);
    return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`;
  }
  function queueGoalDraw() {
    if (drawQueued || !fontsReady) return;
    drawQueued = true;
    requestAnimationFrame(drawGoal);
  }

  goalForm.addEventListener('change', e => {
    if (e.target.name === 'tipo') renderGoalFields();
    if (e.target.name === 'ex') {
      const other = goalFields.querySelector('[data-other]');
      other.hidden = e.target.value !== 'Outro';
      if (!other.hidden) $('input', other).focus();
    }
    queueGoalDraw();
  });
  goalForm.addEventListener('input', queueGoalDraw);
  goalForm.addEventListener('submit', e => e.preventDefault());

  $('#goalPhoto').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      if (goalPhotoUrl) URL.revokeObjectURL(goalPhotoUrl);
      goalPhoto = img; goalPhotoUrl = url;
      $('#photoLabel').textContent = 'Trocar foto';
      $('#photoClear').hidden = false;
      queueGoalDraw();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showError(goalErr, 'Não deu para abrir essa foto. Tente uma imagem JPG ou PNG.');
    };
    img.src = url;
  });
  $('#photoClear').addEventListener('click', () => {
    if (goalPhotoUrl) URL.revokeObjectURL(goalPhotoUrl);
    goalPhoto = null; goalPhotoUrl = null;
    $('#goalPhoto').value = '';
    $('#photoLabel').textContent = 'Escolher foto';
    $('#photoClear').hidden = true;
    queueGoalDraw();
  });

  function goalBlob() {
    return new Promise((resolve, reject) => {
      try { goalCanvas.toBlob(b => b ? resolve(b) : reject(new Error('vazio')), 'image/png'); }
      catch (er) { reject(er); }
    });
  }
  const GOAL_FILE = 'drena-corpus-meta-batida.png';
  async function goalExport(share) {
    drawGoal();
    if (goalData().error) { goalErr.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
    let blob;
    try { blob = await goalBlob(); }
    catch (er) { showError(goalErr, 'Não deu para gerar a imagem neste navegador. Tente pelo Chrome ou Safari.'); return; }
    const file = new File([blob], GOAL_FILE, { type: 'image/png' });
    if (share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Meta batida', text: '@drenacorpuscalifornia' }); return; }
      catch (er) { if (er && er.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = GOAL_FILE;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  $('#goalShare').addEventListener('click', () => goalExport(true));
  $('#goalDownload').addEventListener('click', () => goalExport(false));

  renderGoalFields();
  (document.fonts ? Promise.all([
    document.fonts.load('900 100px "Big Shoulders"'),
    document.fonts.load('800 74px "Big Shoulders"'),
    document.fonts.load('600 38px "Archivo"'),
    document.fonts.load('500 34px "Archivo"')
  ]).then(() => document.fonts.ready) : Promise.resolve()).catch(() => {}).then(() => {
    fontsReady = true;
    queueGoalDraw();
  });

  /* ---------------- Planos: chave Mensal/Anual + WhatsApp ---------------- */
  const planPeriod = () => (document.querySelector('input[name=periodo]:checked') || {}).value || 'mensal';
  document.querySelectorAll('input[name=periodo]').forEach(r => r.addEventListener('change', () => {
    const anual = planPeriod() === 'anual';
    document.querySelectorAll('.js-period').forEach(el => { el.textContent = anual ? 'No plano anual' : 'Pagamento mensal'; });
  }));
  document.querySelectorAll('.js-plan').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const msg = `Olá, vim pelo site e quero saber sobre o plano ${a.dataset.plan} (${planPeriod()}).`;
    openExternal(`https://wa.me/${WHATS}?text=${encodeURIComponent(msg)}`);
  }));
})();
