/* Keurina — assistant de chat (page Contact)
   100 % côté navigateur : aucune clé, aucun serveur, fonctionne sur tout hébergement statique. */
{
const root = document.getElementById('kchat');
if (root) {
  const $ = (s, c = root) => c.querySelector(s);
  const panel = $('.kc-panel'), log = $('.kc-log'), form = $('.kc-form'), input = $('.kc-input'),
        fab = $('.kc-fab'), closeBtn = $('.kc-close'), teaser = $('.kc-teaser'), quick = $('.kc-quick');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap;
  const PHONE = '+33 1 89 46 19 48', TEL = 'tel:+33189461948';
  const MAPS = 'https://www.google.com/maps/search/?api=1&query=13+rue+Charron+93300+Aubervilliers';
  const IG = 'https://www.instagram.com/keurina.food/';

  /* ---------- horaires (heure de Paris) ---------- */
  const HOURS = { 1: [[11 * 60 + 30, 14 * 60 + 30]], 2: [[690, 1110]], 3: [[690, 1110]], 4: [[690, 1110]], 5: [[690, 1110]] };
  const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const fmt = m => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
  function parisNow() {
    try {
      const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      const get = t => p.find(x => x.type === t)?.value || '';
      const wd = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'].indexOf(get('weekday').toLowerCase());
      return { d: wd < 0 ? new Date().getDay() : wd, m: (+get('hour')) * 60 + (+get('minute')) };
    } catch (e) { const n = new Date(); return { d: n.getDay(), m: n.getHours() * 60 + n.getMinutes() }; }
  }
  function status() {
    const { d, m } = parisNow(), slots = HOURS[d] || [];
    const open = slots.find(([a, b]) => m >= a && m < b);
    if (open) return `Bonne nouvelle : Keurina est ouvert en ce moment, jusqu'à ${fmt(open[1])}.`;
    const later = slots.find(([a]) => m < a);
    if (later) return `Keurina ouvre aujourd'hui à ${fmt(later[0])}.`;
    for (let i = 1; i <= 7; i++) { const nd = (d + i) % 7; if (HOURS[nd]) return `Keurina est fermé pour le moment. Réouverture ${i === 1 ? 'demain' : DAYS[nd]} à ${fmt(HOURS[nd][0][0])}.`; }
    return '';
  }

  /* ---------- base de connaissances ---------- */
  const goForm = subj => () => {
    close();
    const r = document.querySelector(`input[name="sujet"][value="${subj}"]`); if (r) r.checked = true;
    const f = document.getElementById('contactForm');
    if (f) { f.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => document.getElementById('f-nom')?.focus({ preventScroll: true }), 700); }
  };
  const A = {
    call: { label: `Appeler le ${PHONE}`, href: TEL },
    maps: { label: 'Ouvrir l\'itinéraire', href: MAPS, ext: true },
    ig: { label: 'Voir le menu du jour sur Instagram', href: IG, ext: true },
    carte: { label: 'Voir la carte', href: 'services.html#carte' },
    formResa: { label: 'Écrire pour réserver', run: goForm('reservation') },
    recep: { label: 'Réserver avec la réception IA', run: () => { close(); const r = document.getElementById('reception'); if (r) { r.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => r.querySelector('[data-rc="try"]')?.click(), 700); } } },
    formTraiteur: { label: 'Demander un devis Glob\'traiteur', run: goForm('traiteur') },
    formQ: { label: 'Poser ma question par écrit', run: goForm('question') },
  };
  const INTENTS = [
    { id: 'hello', k: ['bonjour', 'salut', 'hello', 'bonsoir', 'coucou', 'hey'], r: () => ['Bonjour et bienvenue chez Keurina ! Je peux vous renseigner sur les horaires, l\'adresse, la carte, les réservations ou Glob\'traiteur. Que souhaitez-vous savoir ?'] },
    { id: 'hours', k: ['horaire', 'heure', 'ouvert', 'ouvre', 'ferme', 'fermeture', 'quand', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'aujourd', 'maintenant', 'midi', 'soir'],
      r: () => ['Nos horaires :\n• Lundi : 11h30 – 14h30\n• Du mardi au vendredi : 11h30 – 18h30\n• Samedi et dimanche : fermé (sauf événements annoncés sur Instagram)', status()], a: ['call'] },
    { id: 'address', k: ['adresse', 'ou etes', 'ou se trouve', 'situe', 'venir', 'acces', 'itineraire', 'trouver', 'aubervilliers', 'charron', 'metro', 'bus', 'parking', 'plan'],
      r: () => ['Keurina se trouve au 13 rue Charron, 93300 Aubervilliers.'], a: ['maps'] },
    { id: 'resa', k: ['reserv', 'table', 'place', 'groupe', 'personnes', 'privatis'],
      r: () => ['Pour réserver une table, la réception IA prend votre demande en une minute. Vous pouvez aussi appeler le restaurant ou nous écrire.'], a: ['recep', 'call', 'formResa'] },
    { id: 'menu', k: ['carte', 'menu', 'plat', 'manger', 'dejeuner', 'cuisine', 'recette', 'jour', 'prix', 'tarif', 'combien', 'cher'],
      r: () => ['Chaque midi, Medina prépare des plats du jour frais et faits maison, inspirés des cuisines du monde : poulet grillé et bananes plantain, semoule aux aubergines rôties, dal de lentilles, falafels…', 'La carte change selon le marché : le menu du jour et les prix sont annoncés sur place et sur Instagram.'], a: ['carte', 'ig'] },
    { id: 'veggie', k: ['vegetarien', 'vege', 'vegan', 'vegetal', 'sans viande', 'legume'],
      r: () => ['Oui ! La carte propose des plats végétariens, par exemple la semoule aux aubergines rôties et pois chiches, le dal de lentilles corail ou les falafels.'], a: ['carte'] },
    { id: 'tea', k: ['the', 'salon', 'gouter', 'boisson', 'bissap', 'matcha', 'citronnade', 'cafe', 'gateau', 'dessert', 'cake', 'patisserie', 'sucre', 'biscuit', 'cinnamon'],
      r: () => ['L\'après-midi, Keurina devient salon de thé : bissap, citronnades, matcha, thés d\'exception et mélanges maison, avec des tartes et des cakes très équilibrés en sucres.', 'Les biscuits de Keurina arrivent bientôt à emporter.'] },
    { id: 'takeaway', k: ['emporter', 'a emporter', 'take away', 'livraison', 'livrer', 'commande'],
      r: () => ['Oui, le plat du jour et les douceurs du salon de thé sont disponibles à emporter. Appelez pour vérifier les disponibilités du jour.'], a: ['call'] },
    { id: 'traiteur', k: ['traiteur', 'glob', 'evenement', 'buffet', 'fete', 'anniversaire', 'mariage', 'entreprise', 'seminaire', 'cocktail', 'devis'],
      r: () => ['Avec Glob\'traiteur, Keurina apporte sa cuisine du monde à vos repas d\'équipe, fêtes et événements.', 'Indiquez-nous la date, le nombre de personnes et le type d\'événement, on vous prépare une proposition.'], a: ['formTraiteur', 'call'] },
    { id: 'pay', k: ['payer', 'paiement', 'carte bancaire', 'cb', 'espece', 'ticket', 'swile', 'cheque'],
      r: () => ['Le paiement par carte bancaire est accepté. Pour les titres-restaurant, le plus sûr est de demander directement au restaurant.'], a: ['call'] },
    { id: 'allergy', k: ['allerg', 'gluten', 'lactose', 'arachide', 'intoleran', 'halal', 'porc'],
      r: () => ['Pour toute question sur les ingrédients, les allergies ou les régimes alimentaires, merci d\'appeler directement le restaurant : Medina vous répondra précisément selon le plat du jour.'], a: ['call'] },
    { id: 'founder', k: ['medina', 'fondatrice', 'cheffe', 'chef', 'qui', 'histoire', 'proprietaire'],
      r: () => ['Keurina a été fondé par Medina Niang Barbet, née à Dakar, ancienne universitaire et finaliste du Championnat du monde des cuisines du monde In Seine-Saint-Denis.'], a: [{ label: 'Lire son portrait', href: 'apropos.html#portrait' }] },
    { id: 'events', k: ['echec', 'atelier', 'soiree', 'animation', 'concert', 'senegalais'],
      r: () => ['Keurina accueille régulièrement des moments conviviaux : soirées à thème, ateliers… Les dates sont annoncées sur Instagram.'], a: ['ig'] },
    { id: 'contact', k: ['telephone', 'appeler', 'numero', 'joindre', 'contacter', 'email', 'mail', 'ecrire', 'instagram'],
      r: () => [`Vous pouvez joindre Keurina au ${PHONE}, sur Instagram @keurina.food, ou via le formulaire de cette page.`], a: ['call', 'formQ'] },
    { id: 'wifi', k: ['wifi', 'prise', 'travailler', 'ordinateur'], r: () => ['Pour ce genre de détail pratique, le mieux est de demander sur place ou par téléphone.'], a: ['call'] },
    { id: 'thanks', k: ['merci', 'super', 'parfait', 'genial', 'top', 'cool'], r: () => ['Avec plaisir ! À très bientôt chez Keurina. 🌿'] },
    { id: 'bye', k: ['au revoir', 'bye', 'a bientot', 'bonne journee', 'bonne soiree'], r: () => ['À bientôt au 13 rue Charron !'] },
  ];
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  function match(text) {
    const t = ' ' + norm(text) + ' ';
    let best = null, score = 0;
    for (const it of INTENTS) {
      let s = 0;
      for (const k of it.k) if (t.includes(' ' + k)) s += k.length > 4 ? 2 : 1;
      if (s > score) { score = s; best = it; }
    }
    return score > 0 ? best : null;
  }

  /* ---------- rendu ---------- */
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function bubble(who, text) {
    const b = document.createElement('div');
    b.className = 'kc-msg kc-' + who;
    b.textContent = text;
    log.append(b);
    if (G && !reduce) G.from(b, { y: 14, opacity: 0, scale: .96, duration: .45, ease: 'expo.out', transformOrigin: who === 'bot' ? '0% 100%' : '100% 100%' });
    scroll();
    return b;
  }
  function actions(list) {
    if (!list || !list.length) return;
    const row = document.createElement('div'); row.className = 'kc-actions';
    for (const x of list) {
      const a = typeof x === 'string' ? A[x] : x; if (!a) continue;
      let el;
      if (a.href) { el = document.createElement('a'); el.href = a.href; if (a.ext) { el.target = '_blank'; el.rel = 'noopener'; } }
      else { el = document.createElement('button'); el.type = 'button'; el.addEventListener('click', a.run); }
      el.className = 'kc-act'; el.textContent = a.label; row.append(el);
    }
    log.append(row);
    if (G && !reduce) G.from(row.children, { y: 10, opacity: 0, stagger: .06, duration: .4, ease: 'expo.out' });
    scroll();
  }
  let busy = false;
  function botSay(lines, acts) {
    busy = true;
    const typing = document.createElement('div'); typing.className = 'kc-typing'; typing.setAttribute('aria-label', 'L\'assistant écrit');
    typing.innerHTML = '<i></i><i></i><i></i>';
    let i = 0;
    const next = () => {
      if (i >= lines.length) { typing.remove(); actions(acts); busy = false; return; }
      const line = lines[i++]; if (!line) return next();
      log.append(typing); scroll();
      setTimeout(() => { typing.remove(); bubble('bot', line); next(); }, reduce ? 0 : Math.min(1100, 380 + line.length * 9));
    };
    next();
  }
  function answer(text) {
    const it = match(text);
    if (it) return botSay(it.r(), it.a);
    botSay(['Je ne suis pas sûr d\'avoir bien compris. Je peux vous aider pour les horaires, l\'adresse, la carte, les réservations, le salon de thé ou Glob\'traiteur.', `Pour toute autre question, Medina vous répond au ${PHONE}.`], ['call', 'formQ']);
  }
  function ask(text) {
    text = text.trim(); if (!text || busy) return;
    bubble('me', text); input.value = '';
    answer(text);
  }

  /* ---------- ouverture / fermeture ---------- */
  let opened = false, greeted = false, lastFocus = null;
  function open() {
    if (opened) return; opened = true; lastFocus = document.activeElement;
    root.classList.add('is-open'); fab.setAttribute('aria-expanded', 'true'); panel.hidden = false;
    teaser.hidden = true;
    document.body.classList.add('kc-lock');
    if (G && !reduce) G.fromTo(panel, { y: 30, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: .6, ease: 'expo.out' });
    if (!greeted) { greeted = true; botSay(['Bonjour 👋 Je suis l\'assistant de Keurina.', 'Posez-moi votre question, ou choisissez un sujet ci-dessous.', status()]); }
    setTimeout(() => input.focus({ preventScroll: true }), 250);
  }
  function close() {
    if (!opened) return; opened = false;
    fab.setAttribute('aria-expanded', 'false'); document.body.classList.remove('kc-lock');
    const done = () => { panel.hidden = true; root.classList.remove('is-open'); };
    if (G && !reduce) G.to(panel, { y: 20, opacity: 0, scale: .96, duration: .3, ease: 'power2.in', onComplete: done }); else done();
    (lastFocus || fab).focus?.({ preventScroll: true });
  }
  fab.addEventListener('click', () => opened ? close() : open());
  closeBtn.addEventListener('click', close);
  teaser.addEventListener('click', e => { if (e.target.closest('.kc-teaser-x')) { teaser.hidden = true; return; } open(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && opened) close(); });
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
  quick.addEventListener('click', e => { const b = e.target.closest('button[data-q]'); if (b) { if (!opened) open(); ask(b.dataset.q); } });
  document.querySelectorAll('[data-open-chat]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); open(); }));

  /* bulle d'invitation après quelques secondes */
  const recep = document.getElementById('reception');
  const recepVisible = () => { if (!recep) return false; const r = recep.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  if (recep) addEventListener('scroll', () => { if (!teaser.hidden && recepVisible()) teaser.hidden = true; }, { passive: true });
  const showTeaser = () => {
    if (opened) return;
    if (recepVisible()) return setTimeout(showTeaser, 3000);
    teaser.hidden = false;
    if (G && !reduce) G.fromTo(teaser, { y: 16, opacity: 0, scale: .9 }, { y: 0, opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.8)', clearProps: 'transform' });
  };
  setTimeout(showTeaser, 4500);
  if (G && !reduce) G.fromTo(fab, { scale: 0, rotate: -90 }, { scale: 1, rotate: 0, duration: .9, ease: 'back.out(1.7)', delay: 1.2, clearProps: 'transform' });
}
}
