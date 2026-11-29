/* Keurina — Réception IA (démo)
   Prise de réservation conversationnelle, 100 % navigateur.
   Mode « démo » (se joue tout seul) et mode « essai » (le visiteur répond). */
{
const root = document.getElementById('reception');
if (root) {
  const $ = (s, c = root) => c.querySelector(s);
  const log = $('.rc-log'), chips = $('.rc-chips'), form = $('.rc-form'), input = $('.rc-input');
  const btnDemo = $('[data-rc="demo"]'), btnTry = $('[data-rc="try"]'), btnVoice = $('[data-rc="voice"]'), btnReset = $('[data-rc="reset"]');
  const statusEl = $('.rc-status');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap;
  const PHONE = '+33 1 89 46 19 48';

  /* ---------- horaires (Paris) ---------- */
  const OPEN = { 1: [690, 870], 2: [690, 1110], 3: [690, 1110], 4: [690, 1110], 5: [690, 1110] }; // minutes
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const JOURS_L = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const hm = m => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
  function parisToday() {
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      const g = t => +p.find(x => x.type === t).value;
      return { date: new Date(g('year'), g('month') - 1, g('day')), min: g('hour') * 60 + g('minute') };
    } catch (e) { const n = new Date(); return { date: new Date(n.getFullYear(), n.getMonth(), n.getDate()), min: n.getHours() * 60 + n.getMinutes() }; }
  }
  function nextOpenDays(n = 5) {
    const { date, min } = parisToday(), out = [];
    for (let i = 0; out.length < n && i < 21; i++) {
      const d = new Date(date); d.setDate(d.getDate() + i);
      const o = OPEN[d.getDay()]; if (!o) continue;
      if (i === 0 && min > o[1] - 45) continue;
      out.push({ d, label: i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`, long: `${JOURS_L[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`, today: i === 0 });
    }
    return out;
  }
  function slots(day) {
    const o = OPEN[day.d.getDay()], { min } = parisToday(), out = [];
    for (let m = o[0]; m <= o[1] - 30; m += 30) { if (day.today && m < min + 30) continue; out.push(m); }
    return out;
  }

  /* ---------- voix (synthèse vocale du navigateur) ---------- */
  let voiceOn = false, frVoice = null;
  const synth = window.speechSynthesis;
  const pickVoice = () => { try { const v = synth.getVoices(); frVoice = v.find(x => /fr(-|_)FR/i.test(x.lang)) || v.find(x => /^fr/i.test(x.lang)) || null; } catch (e) {} };
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
  function speak(t) {
    if (!voiceOn || !synth) return;
    try { const u = new SpeechSynthesisUtterance(t.replace(/[•👋🌿✅]/g, '')); u.lang = 'fr-FR'; if (frVoice) u.voice = frVoice; u.rate = 1.03; synth.speak(u); } catch (e) {}
  }
  if (btnVoice) {
    if (!synth) btnVoice.hidden = true;
    btnVoice.addEventListener('click', () => {
      voiceOn = !voiceOn; btnVoice.setAttribute('aria-pressed', voiceOn);
      btnVoice.querySelector('span').textContent = voiceOn ? 'Voix activée' : 'Activer la voix';
      if (!voiceOn) try { synth.cancel(); } catch (e) {}
      else speak('Voix activée. Bonjour, ici la réception de Keurina.');
    });
  }

  /* ---------- rendu ---------- */
  const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function msg(who, text, cls = '') {
    const b = document.createElement('div'); b.className = `rc-msg rc-${who} ${cls}`; b.textContent = text;
    log.append(b);
    if (G && !reduce) G.fromTo(b, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: 'expo.out' });
    scroll(); return b;
  }
  async function bot(text, wait = 0) {
    const t = document.createElement('div'); t.className = 'rc-typing'; t.innerHTML = '<i></i><i></i><i></i>';
    log.append(t); scroll();
    await sleep(wait || Math.min(1200, 420 + text.length * 10));
    t.remove(); msg('bot', text); speak(text);
  }
  function setChips(list) {
    chips.replaceChildren();
    for (const c of list) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'rc-chip' + (c.alt ? ' rc-chip--alt' : '');
      b.textContent = c.label; b.addEventListener('click', () => answer(c.value ?? c.label, c.label));
      chips.append(b);
    }
    if (G && !reduce && list.length) G.fromTo(chips.children, { y: 8, opacity: 0 }, { y: 0, opacity: 1, stagger: .04, duration: .35, ease: 'expo.out' });
  }
  function setInput(on, ph = 'Écrivez votre réponse…', type = 'text') {
    form.hidden = !on; input.value = ''; input.placeholder = ph; input.type = type;
    if (on && mode === 'try') setTimeout(() => input.focus({ preventScroll: true }), 50);
  }
  function setStatus(t) { if (statusEl) statusEl.textContent = t; }

  /* ---------- scénario de réservation ---------- */
  let mode = 'idle', step = 0, R = {}, days = [], waiter = null, runId = 0;
  const STEPS = ['day', 'time', 'people', 'kind', 'name', 'phone', 'note', 'recap'];
  function answer(value, label) {
    if (!waiter) return;
    const w = waiter; waiter = null;
    msg('me', label ?? value); setChips([]); setInput(false);
    w(value);
  }
  const wait = () => new Promise(res => { waiter = res; });

  async function flow(id) {
    const alive = () => id === runId;
    R = {}; days = nextOpenDays();
    await bot('Bonjour et bienvenue chez Keurina 👋 Je suis la réception IA du restaurant. Je prends votre réservation en moins d\'une minute.');
    if (!alive()) return;
    // jour
    await bot('Pour quel jour souhaitez-vous venir ?');
    if (!alive()) return;
    setChips(days.map((d, i) => ({ label: d.label, value: i })));
    const di = await wait(); if (!alive()) return;
    R.day = days[+di];
    // heure
    const sl = slots(R.day);
    await bot(`Très bien, ${R.day.long}. À quelle heure ? Le déjeuner est servi dès 11h30${OPEN[R.day.d.getDay()][1] > 900 ? ', et le salon de thé vous accueille l\'après-midi' : ''}.`);
    if (!alive()) return;
    setChips(sl.map(m => ({ label: hm(m), value: m })));
    R.time = +(await wait()); if (!alive()) return;
    // personnes
    await bot('Pour combien de personnes ?');
    if (!alive()) return;
    setChips([1, 2, 3, 4, 5, 6].map(n => ({ label: n === 1 ? '1 personne' : `${n} personnes`, value: n })).concat([{ label: '7 ou plus', value: 7, alt: true }]));
    R.people = +(await wait()); if (!alive()) return;
    if (R.people >= 7) { await bot(`Pour un groupe de 7 personnes ou plus, je transmets votre demande à Medina, qui vous confirmera la disponibilité. Vous pouvez aussi penser à Glob'traiteur pour un événement.`); if (!alive()) return; }
    // type
    await bot(R.time >= 870 ? 'Ce sera plutôt pour le salon de thé ?' : 'Ce sera pour le déjeuner sur place ?');
    if (!alive()) return;
    setChips([{ label: 'Déjeuner sur place', value: 'Déjeuner sur place' }, { label: 'Salon de thé', value: 'Salon de thé' }, { label: 'À emporter', value: 'À emporter' }]);
    R.kind = await wait(); if (!alive()) return;
    // nom
    await bot('Parfait. À quel nom dois-je noter la réservation ?');
    if (!alive()) return;
    setInput(true, 'Votre nom');
    R.name = String(await wait()).trim().slice(0, 40); if (!alive()) return;
    // téléphone
    await bot(`Merci ${R.name} ! Un numéro de téléphone pour vous joindre si besoin ?`);
    if (!alive()) return;
    let ok = false;
    while (!ok) {
      setInput(true, '06 12 34 56 78', 'tel');
      const p = String(await wait()); if (!alive()) return;
      const digits = p.replace(/[^\d+]/g, '');
      ok = /^(\+33|0033|0)[1-9]\d{8}$/.test(digits);
      if (ok) R.phone = p.trim();
      else { await bot('Je n\'ai pas reconnu ce numéro. Pouvez-vous l\'écrire au format 06 12 34 56 78 ?'); if (!alive()) return; }
    }
    // remarque
    await bot('Une précision pour la cuisine ou l\'équipe ?');
    if (!alive()) return;
    setChips([{ label: 'Aucune' }, { label: 'Plat végétarien' }, { label: 'Allergie alimentaire' }, { label: 'Anniversaire' }, { label: 'Poussette / accessibilité' }]);
    R.note = await wait(); if (!alive()) return;
    if (/allerg/i.test(R.note)) { await bot('C\'est noté. Medina vous rappellera pour vérifier les ingrédients du plat du jour.'); if (!alive()) return; }
    // récap
    await bot('Voici le récapitulatif de votre demande :');
    if (!alive()) return;
    recap();
    setChips([{ label: 'Confirmer la réservation', value: 'ok' }, { label: 'Recommencer', value: 'again', alt: true }]);
    const c = await wait(); if (!alive()) return;
    if (c === 'again') return start(mode);
    const code = 'KRN-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    await bot(`C'est noté ✅ Votre demande ${code} est enregistrée. À ${hm(R.time)}, ${R.day.long}, Keurina vous attend au 13 rue Charron.`);
    if (!alive()) return;
    msg('bot', 'Démo : dans la version finale, la demande arrive instantanément chez Keurina et vous recevez une confirmation par SMS ou email.', 'rc-note');
    setStatus('Réservation de démonstration terminée');
    setChips([{ label: 'Rejouer la démo', value: 'demo' }, { label: 'Essayer moi-même', value: 'try', alt: true }]);
    const again = await wait(); if (!alive()) return;
    start(again === 'demo' ? 'demo' : 'try');
  }
  function recap() {
    const card = document.createElement('div'); card.className = 'rc-recap';
    const rows = [['Jour', R.day.long], ['Heure', hm(R.time)], ['Personnes', String(R.people)], ['Formule', R.kind], ['Nom', R.name], ['Téléphone', R.phone], ['Précision', R.note]];
    const dl = document.createElement('dl');
    for (const [k, v] of rows) { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; dl.append(dt, dd); }
    const h = document.createElement('b'); h.textContent = 'Keurina · 13 rue Charron';
    card.append(h, dl); log.append(card);
    if (G && !reduce) G.fromTo(card, { y: 20, opacity: 0, rotateX: -25, transformPerspective: 800 }, { y: 0, opacity: 1, rotateX: 0, duration: .7, ease: 'expo.out' });
    scroll();
  }

  /* ---------- pilote automatique (mode démo) ---------- */
  const DEMO = { day: 1, time: 1, people: 2, kind: 'Déjeuner sur place', name: 'Awa Diop', phone: '06 12 34 56 78', note: 'Plat végétarien' };
  async function autopilot(id) {
    while (id === runId && mode === 'demo') {
      await sleep(250);
      if (!waiter) continue;
      await sleep(900);
      if (id !== runId || mode !== 'demo' || !waiter) continue;
      const kids = [...chips.children];
      if (!form.hidden) {
        const val = input.type === 'tel' ? DEMO.phone : DEMO.name;
        input.value = '';
        for (const ch of val) { if (id !== runId) return; input.value += ch; await sleep(55); }
        await sleep(300); if (id !== runId) return;
        answer(input.value);
      } else if (kids.length) {
        const txt = kids.map(k => k.textContent);
        let i = 0;
        if (txt.some(t => /personne/.test(t))) i = DEMO.people - 1;
        else if (txt.some(t => /Déjeuner sur place/.test(t))) i = txt.indexOf(DEMO.kind);
        else if (txt.some(t => /Aucune/.test(t))) i = txt.indexOf(DEMO.note);
        else if (txt.some(t => /^\d+h\d\d$/.test(t))) i = Math.min(DEMO.time, kids.length - 1);
        else if (txt.some(t => /Confirmer/.test(t))) i = 0;
        else if (txt.some(t => /Rejouer/.test(t))) { setStatus('Démo terminée : à vous de jouer !'); return; }
        else i = Math.min(DEMO.day, kids.length - 1);
        const k = kids[Math.max(0, i)];
        k.classList.add('rc-chip--press'); await sleep(350);
        if (id === runId) k.click();
      }
    }
  }

  function start(m) {
    runId++; const id = runId; mode = m; waiter = null;
    try { synth && synth.cancel(); } catch (e) {}
    log.replaceChildren(); setChips([]); setInput(false);
    root.classList.toggle('is-demo', m === 'demo');
    setStatus(m === 'demo' ? 'Démo automatique en cours…' : 'À vous : répondez à la réception');
    flow(id);
    if (m === 'demo') autopilot(id);
  }

  input.addEventListener('focus', () => { if (mode === 'demo') { mode = 'try'; root.classList.remove('is-demo'); setStatus('À vous : répondez à la réception'); } });
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); if (!v || mode !== 'try') return; answer(v); });
  btnDemo.addEventListener('click', () => start('demo'));
  btnTry.addEventListener('click', () => start('try'));
  btnReset && btnReset.addEventListener('click', () => start(mode === 'idle' ? 'try' : mode));
  /* un clic sur une réponse pendant la démo fait passer en mode essai */
  chips.addEventListener('pointerdown', e => { if (mode === 'demo' && e.isTrusted) { mode = 'try'; root.classList.remove('is-demo'); setStatus('À vous : répondez à la réception'); } }, true);

  /* lancement automatique de la démo quand la section devient visible */
  let launched = false;
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !launched) { launched = true; start('demo'); } }), { threshold: .35 }).observe(root);
}
}
