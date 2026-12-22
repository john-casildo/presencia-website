// Live app screens: real, tappable copies of Presencia's screens inside the phone frames.
// Markup: <div class="phone" data-live="asistencia|actividades|resumen|historial|miembros"><img ...></div>
// Without JavaScript the screenshot in each frame stays.
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (list, fn) { [].forEach.call(list, fn); };
  var ICON = {
    back: 'M19 12H5M12 19l-7-7 7-7', check: 'M20 6 9 17l-5-5', next: 'm9 18 6-6-6-6', edit: 'M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2 2 22l5.800-1.800z',
    group: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.870M16 3.130a4 4 0 0 1 0 7.750',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16m10 2-4.300-4.300', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14'
  };
  function icon(name) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="' + ICON[name] + '"/></svg>'; }
  function initials(name) { return name.split(' ').map(function (w) { return w[0]; }).slice(0, 2).join(''); }

  // One meeting shared by the three steps: what you mark in step 1 is what step 3 sends.
  var NAMES = ['Daniela Rojas', 'Andrés Quesada', 'Lucía Herrera', 'Mateo Jiménez', 'Sofía Navarro', 'Gabriel Méndez', 'Valentina Campos', 'Tomás Alfaro'];
  var WORD = { P: 'presente', A: 'ausente', J: 'justificado' }, NEXT = { P: 'A', A: 'J', J: 'P' };
  var meeting, views = [];
  function fresh() {
    return { marks: ['P', 'A', 'P', 'J', 'P', 'A', 'P', 'P'], sent: 0, acts: [
      { name: 'Recolección de ofrendas', level: 'Unión', sym: '₡', step: 1000, n: 5000 },
      { name: 'Repartir literatura', level: 'Unión', unit: 'libros', step: 1, n: 17 },
      { name: 'Peticiones de oración', level: 'Pastor', unit: 'personas', step: 1, n: null },
      { name: 'Visitas a enfermos', level: 'Mi GP', unit: 'visitas', step: 1, n: null }] };
  }
  meeting = fresh();
  function count(k) { return meeting.marks.filter(function (m) { return m === k; }).length; }
  function changed() { views.forEach(function (v) { v(); }); }
  function money(a) { return a.n === null ? '—' : a.sym ? a.sym + String(a.n).replace(/\B(?=(\d{3})+$)/, ' ') : String(a.n); }
  function put(el, text) { text = String(text); if (el.textContent === text) return; el.textContent = text; if (!calm && el.animate) el.animate([{ opacity: .2, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); }

  var BAR = '<div class="bar" aria-hidden="true"><b>9:41</b><i></i></div>';
  function head(step, sub) {
    return BAR + '<div class="hd"><span class="sq" aria-hidden="true">' + icon('back') + '</span><div><b>Registrar reunión</b><small>Paso ' + step + ' de 3 · ' + sub + '</small></div></div>' +
      '<div class="stp" aria-hidden="true">' + ['Asistencia', 'Actividades', 'Resumen'].map(function (t, i) { return '<span class="' + (i + 1 < step ? 'ok' : i + 1 === step ? 'on' : '') + '"><i>' + (i + 1 < step ? icon('check') : i + 1) + '</i>' + t + '</span>'; }).join('') + '</div>';
  }

  var SCREENS = {
    asistencia: function (ui, api) {
      ui.innerHTML = head(1, 'Fecha y asistencia') +
        '<div class="card date"><div><small class="mono">Fecha de reunión</small><b>Mar 6 oct 2026</b></div><span class="sq" aria-hidden="true">' + icon('edit') + '</span></div>' +
        '<div class="cap"><span class="mono">Miembros</span><em></em><button type="button" class="all">Todos presentes</button></div>' +
        '<div class="card list">' + NAMES.map(function (n, i) { return '<button type="button" class="row" data-i="' + i + '"><span class="av">' + initials(n) + '</span><span>' + n + '</span><i class="box"></i></button>'; }).join('') + '</div>' +
        '<button type="button" class="go">Continuar</button>';
      var rows = ui.querySelectorAll('.row'), pill = ui.querySelector('.cap em');
      ui.addEventListener('click', function (e) {
        var row = e.target.closest('.row');
        if (row) { var i = +row.dataset.i; meeting.marks[i] = NEXT[meeting.marks[i]]; meeting.sent = 0; changed(); }
        else if (e.target.closest('.all')) { meeting.marks = meeting.marks.map(function () { return 'P'; }); meeting.sent = 0; changed(); }
        else if (e.target.closest('.go')) api.step(1);
      });
      views.push(function () {
        each(rows, function (r, i) { var m = meeting.marks[i], b = r.lastChild; if (b.dataset.m !== m) { b.dataset.m = m; b.innerHTML = m === 'P' ? icon('check') : m; } r.setAttribute('aria-label', NAMES[i] + ': ' + WORD[m]); });
        put(pill, count('P') + '/8');
      });
      return ['[data-i="1"]', '[data-i="1"]', '[data-i="5"]', '[data-i="5"]', '[data-i="3"]'];
    },

    actividades: function (ui, api) {
      var level = '';
      ui.innerHTML = head(2, 'Actividades') + '<div class="prog"><span class="mono">Progreso</span><b></b><i><s></s></i></div><div class="acts">' +
        meeting.acts.map(function (a, i) {
          var chip = a.level === level ? '' : '<span class="lvl" data-l="' + a.level + '">' + a.level + '</span>'; level = a.level;
          return chip + '<div class="card act"><div><b>' + a.name + '</b><small>' + (a.unit || 'colones') + '</small></div><div class="ctr"><button type="button" data-i="' + i + '" data-d="-1" aria-label="Menos: ' + a.name + '">' + icon('minus') + '</button><output></output><button type="button" data-i="' + i + '" data-d="1" aria-label="Más: ' + a.name + '">' + icon('plus') + '</button></div></div>';
        }).join('') + '</div><button type="button" class="go">Continuar</button>';
      var outs = ui.querySelectorAll('output'), label = ui.querySelector('.prog b'), fill = ui.querySelector('.prog s');
      ui.addEventListener('click', function (e) {
        var b = e.target.closest('[data-d]');
        if (b) { var a = meeting.acts[+b.dataset.i]; a.n = Math.max(0, Math.min(a.step * 99, (a.n || 0) + a.step * b.dataset.d)); meeting.sent = 0; changed(); }
        else if (e.target.closest('.go')) api.step(2);
      });
      views.push(function () {
        var done = meeting.acts.filter(function (a) { return a.n !== null; }).length;
        meeting.acts.forEach(function (a, i) { put(outs[i], money(a)); });
        put(label, done + ' de 4 registradas'); fill.style.transform = 'scaleX(' + done / 4 + ')';
      });
      return ['[data-i="2"][data-d="1"]', '[data-i="2"][data-d="1"]', '[data-i="2"][data-d="1"]', '[data-i="3"][data-d="1"]', '[data-i="0"][data-d="1"]'];
    },

    resumen: function (ui, api) {
      ui.innerHTML = head(3, 'Resumen') + '<div class="card sum"><div class="ln"><b class="big">Esperanza</b>' + icon('group') + '</div><div class="ln"><span class="mono">Fecha</span><span>Mar 6 oct 2026</span></div>' +
        '<div class="tri"><span data-m="P"><b></b>Presentes</span><span data-m="A"><b></b>Ausentes</span><span data-m="J"><b></b>Justif.</span></div>' +
        '<div class="ln"><span class="mono">Asistencia</span><b class="pct"></b></div><i class="rail2"><s></s></i>' +
        meeting.acts.map(function (a) { return '<div class="ln act2"><span>' + a.name + '</span><b></b></div>'; }).join('') + '</div>' +
        '<button type="button" class="go send">Enviar al pastor</button>' +
        '<div class="done"><span class="seal">' + icon('check') + '</span><b>¡Listo!</b><small>Reunión enviada al pastor</small><div class="tri"><span data-m="P"><b></b>Presentes</span><span data-m="A"><b></b>Ausentes</span><span data-m="J"><b></b>Justif.</span></div><button type="button" class="soft again">Volver al inicio</button></div>';
      var send = ui.querySelector('.send'), done = ui.querySelector('.done'), again = ui.querySelector('.again'), timer;
      ui.addEventListener('click', function (e) {
        if (e.target.closest('.send') && !meeting.sent) {
          meeting.sent = 1; changed(); clearTimeout(timer);
          timer = setTimeout(function () { if (meeting.sent !== 1) return; var had = document.activeElement === send; meeting.sent = 2; changed(); if (had) again.focus({ preventScroll: true }); }, calm ? 0 : 750);
        } else if (e.target.closest('.again')) { meeting = fresh(); changed(); api.step(0); }
      });
      views.push(function () {
        each(ui.querySelectorAll('.tri span'), function (s) { put(s.firstChild, count(s.dataset.m)); });
        var here = count('P') / 8; put(ui.querySelector('.pct'), Math.floor(here * 100) + '%'); ui.querySelector('.rail2 s').style.transform = 'scaleX(' + here + ')';
        each(ui.querySelectorAll('.act2 b'), function (b, i) { put(b, meeting.acts[i].n === null ? '0' : money(meeting.acts[i])); });
        send.textContent = meeting.sent === 1 ? 'Enviando…' : 'Enviar al pastor'; send.classList.toggle('busy', meeting.sent === 1);
        ui.classList.toggle('sent', meeting.sent === 2); done.inert = meeting.sent !== 2; send.inert = meeting.sent === 2;
      });
      return ['.send', null, null, '.again'];
    },

    historial: function (ui) {
      var DATA = { gp: [[['Mar', 20, 'Oct', 'PPPPAPPP'], ['Mar', 13, 'Oct', 'PAPPPPJP'], ['Mar', 6, 'Oct', 'PAPJPAPP']], [['Mar', 29, 'Sep', 'PPPPPPPP'], ['Mar', 22, 'Sep', 'PPAPPJPP'], ['Mar', 15, 'Sep', 'APPPPAPP']], [['Mar', 30, 'Jun', 'PPJPPPPA'], ['Mar', 23, 'Jun', 'PPPPPAPP'], ['Mar', 16, 'Jun', 'APPAPPJP']]],
        sab: [[['Sáb', 17, 'Oct', 'PPPPPPAP'], ['Sáb', 10, 'Oct', 'PPAPPPPP'], ['Sáb', 3, 'Oct', 'PJPPPAPP']], [['Sáb', 26, 'Sep', 'PPPPAPPP'], ['Sáb', 19, 'Sep', 'PPPPPPPP'], ['Sáb', 12, 'Sep', 'APPJPPPP']], [['Sáb', 27, 'Jun', 'PPPAPPPP'], ['Sáb', 20, 'Jun', 'PAPPPPAP'], ['Sáb', 13, 'Jun', 'PPPPPJPP']]] };
      var MONTH = { Oct: 'octubre', Sep: 'septiembre', Jun: 'junio' }, DAY = { Mar: 'Martes', 'Sáb': 'Sábado' }, kind = 'gp', tri = 0, last;
      var num = function (m, k) { return m[3].split(k).length - 1; }, pct = function (m) { return Math.floor(num(m, 'P') / 8 * 100); };
      ui.innerHTML = '<div class="pg">' + BAR + '<div class="ttl"><b>Historial</b><small>Esperanza</small></div>' +
        '<div class="seg"><button type="button" data-k="gp">Reunión de GP</button><button type="button" data-k="sab">Culto de sábado</button></div>' +
        '<div class="tris">' + [['4to Trim.', 'Oct-Dic'], ['3er Trim.', 'Jul-Sep'], ['2do Trim.', 'Abr-Jun']].map(function (t, i) { return '<button type="button" data-t="' + i + '"><b>' + t[0] + '</b>' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="stats"><span><b class="avg"></b>Promedio</span><span><b>3</b>Reuniones</span><span><b>3</b>Enviadas</span></div><div class="meets"></div></div><div class="pg sub" inert></div>';
      var list = ui.querySelector('.meets'), sub = ui.querySelector('.sub'), page = ui.firstChild;
      function draw() {
        each(ui.querySelectorAll('[data-k]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === kind)); });
        each(ui.querySelectorAll('[data-t]'), function (b) { b.setAttribute('aria-pressed', String(+b.dataset.t === tri)); });
        var ms = DATA[kind][tri]; put(ui.querySelector('.avg'), Math.floor(ms.reduce(function (s, m) { return s + num(m, 'P') / 8 * 100; }, 0) / 3) + '%');
        list.innerHTML = ms.map(function (m, i) { return '<button type="button" class="card meet" data-m="' + i + '" style="--n:' + i + '"><span class="day">' + m[0] + '<b>' + m[1] + '</b>' + m[2] + '</span><span class="inf"><b>' + DAY[m[0]] + ', ' + m[1] + ' de ' + MONTH[m[2]] + '</b><span class="tag">Enviada</span><span class="dots"><i data-m="P"></i>' + num(m, 'P') + 'P <i data-m="A"></i>' + num(m, 'A') + 'A <i data-m="J"></i>' + num(m, 'J') + 'J <strong>' + pct(m) + '%</strong></span><i class="rail2"><s style="transform:scaleX(' + pct(m) / 100 + ')"></s></i></span>' + icon('next') + '</button>'; }).join('');
      }
      function show(open) { ui.classList.toggle('open', open); page.inert = open; sub.inert = !open; }
      ui.addEventListener('click', function (e) {
        var b = e.target.closest('button'), byKey = e.detail === 0 && e.isTrusted; if (!b) return;
        if (b.dataset.k) { kind = b.dataset.k; draw(); } else if (b.dataset.t) { tri = +b.dataset.t; draw(); }
        else if (b.classList.contains('meet')) {
          last = b; var m = DATA[kind][tri][+b.dataset.m];
          sub.innerHTML = BAR + '<div class="hd left"><button type="button" class="sq bk" aria-label="Volver al historial">' + icon('back') + '</button><b class="ser">' + DAY[m[0]] + ' ' + m[1] + ' de ' + MONTH[m[2]] + '</b></div><div class="stats four"><span data-m="P"><b>' + num(m, 'P') + '</b>Presentes</span><span data-m="J"><b>' + num(m, 'J') + '</b>Justif.</span><span data-m="A"><b>' + num(m, 'A') + '</b>Ausentes</span><span><b>' + pct(m) + '%</b>Asist.</span></div><b class="h">Asistencia</b><div class="ppl">' +
            NAMES.map(function (n, i) { return '<div class="card row" style="--n:' + i + '"><span class="av">' + initials(n) + '</span><span>' + n + '</span><i class="let" data-m="' + m[3][i] + '" role="img" aria-label="' + WORD[m[3][i]] + '">' + m[3][i] + '</i></div>'; }).join('') + '</div>';
          show(true); if (byKey) sub.querySelector('.bk').focus({ preventScroll: true });
        } else if (b.classList.contains('bk')) { show(false); if (byKey && last) last.focus({ preventScroll: true }); }
      });
      draw();
      return ['[data-t="1"]', '.meet[data-m="1"]', null, '.bk', '[data-k="sab"]', '[data-t="0"]', '[data-k="gp"]'];
    },

    miembros: function (ui) {
      var people = NAMES.slice(0, 7).map(function (n, i) { return { n: n, since: ['enero', 'marzo', 'mayo', 'junio', 'agosto', 'febrero', 'abril'][i] + ' de 2026', invited: 0 }; }), last, now;
      ui.innerHTML = '<div class="pg">' + BAR + '<div class="hd left"><b class="ser">Miembros</b><button type="button" class="add">' + icon('plus') + 'Agregar</button></div>' +
        '<label class="find">' + icon('search') + '<input type="text" placeholder="Buscar miembro…" aria-label="Buscar miembro" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label><div class="cap mid"><span class="mono">Activos</span><em class="blue"></em></div><div class="ppl"></div></div><div class="pg sub" inert></div>';
      var box = ui.querySelector('.ppl'), pill = ui.querySelector('em'), input = ui.querySelector('input'), add = ui.querySelector('.add'), sub = ui.querySelector('.sub'), page = ui.firstChild;
      var plain = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
      function draw(news) {
        var q = plain(input.value.trim()), hits = people.filter(function (p) { return plain(p.n).indexOf(q) > -1; });
        put(pill, hits.length); box.innerHTML = hits.length ? hits.map(function (p) { return '<button type="button" class="card row' + (p === news ? ' new' : '') + '" data-p="' + people.indexOf(p) + '"><span class="av">' + initials(p.n) + '</span><span>' + p.n + '</span><i class="on"></i>' + icon('next') + '</button>'; }).join('') : '<p class="none">No encontramos a nadie con ese nombre.</p>';
      }
      function access() {
        sub.querySelector('.acc').innerHTML = '<small class="mono">Acceso a la app</small><p>' + (now.invited === 2 ? 'Invitación enviada.' : 'Sin cuenta. Invítalo a la app: conserva su historial de asistencia.') + '</p>';
        var b = sub.querySelector('.inv'); b.textContent = ['Invitar a la app', 'Enviando…', 'Invitación enviada'][now.invited]; b.classList.toggle('yes', now.invited === 2); b.setAttribute('aria-disabled', String(now.invited > 0));
      }
      function show(open) { ui.classList.toggle('open', open); page.inert = open; sub.inert = !open; }
      input.addEventListener('input', function () { draw(); });
      ui.addEventListener('click', function (e) {
        var b = e.target.closest('button'), byKey = e.detail === 0 && e.isTrusted; if (!b) return;
        if (b === add) { if (people.length < 8) { var p = { n: NAMES[7], since: 'octubre de 2026', invited: 0 }; people.unshift(p); input.value = ''; draw(p); add.setAttribute('aria-disabled', 'true'); } }
        else if (b.dataset.p) {
          now = people[+b.dataset.p]; last = b.dataset.p;
          sub.innerHTML = BAR + '<div class="hd left"><button type="button" class="sq bk" aria-label="Volver a miembros">' + icon('back') + '</button><b class="ser">Detalle miembro</b></div><div class="card who"><span class="ini">' + initials(now.n) + '</span><b>' + now.n + '</b><small>Miembro desde ' + now.since + '</small><span class="tag">Activo</span></div><div class="card acs"><div class="acc" aria-live="polite"></div><button type="button" class="soft inv"></button></div>' +
            '<div class="card hist"><small class="mono">Últimas reuniones</small><div>' + 'PPAPPPJP'.split('').map(function (k, i) { return '<i class="let" data-m="' + k + '" role="img" aria-label="' + WORD[k] + '" style="--n:' + i + '">' + k + '</i>'; }).join('') + '</div></div>';
          access(); show(true); if (byKey) sub.querySelector('.bk').focus({ preventScroll: true });
        } else if (b.classList.contains('inv') && !now.invited) { var who = now; who.invited = 1; access(); setTimeout(function () { who.invited = 2; if (now === who && sub.querySelector('.inv')) access(); }, calm ? 0 : 800); }
        else if (b.classList.contains('bk')) { show(false); var back = box.querySelector('[data-p="' + last + '"]'); if (byKey && back) back.focus({ preventScroll: true }); }
      });
      draw();
      return ['.add', '.ppl [data-p="3"]', '.inv', null, '.bk', { type: 'so' }, null, { type: '' }];
    }
  };

  // A soft fingertip shows what can be tapped, until the visitor takes over.
  // Only one demo plays at a time on the whole page: it starts once the scroll has settled, on the phone nearest the
  // middle, and stops at once (pending taps included) when its screen changes or leaves.
  var demos = [], active = null, settle;
  function pick() { clearTimeout(settle); settle = setTimeout(choose, 450); }
  function ready(d) { return d.visible && !d.over && !d.pane.inert; }
  function choose() {
    if (document.hidden || (active && ready(active))) return; if (active) active.stop();
    var best = null, near = Infinity; demos.forEach(function (d) { if (!ready(d)) return; var b = d.phone.getBoundingClientRect(), far = Math.abs(b.top + b.height / 2 - innerHeight / 2); if (far < near) { near = far; best = d; } });
    if (best) best.start();
  }
  function check() { if (active && !ready(active)) active.stop(); if (!active) pick(); }
  addEventListener('scroll', function () { if (!active) pick(); }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden && active) active.stop(); check(); });

  function demo(phone, screen, pane, plan) {
    if (calm || !('IntersectionObserver' in window)) return;
    var tip = document.createElement('i'), step = 0, rounds = 0, timers = [], mine = false, pressed = null; tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true'); screen.append(tip);
    var me = { phone: phone, pane: pane, visible: false, over: false,
      start: function () { active = me; later(next, 650); },
      stop: function () { timers.forEach(clearTimeout); timers = []; tip.classList.remove('show', 'hit'); if (pressed) pressed.classList.remove('press'); pressed = null; if (active === me) active = null; } };
    function later(fn, ms) { timers = [setTimeout(fn, ms)]; }
    function quit(e) { if (mine || (e && e.type === 'focusin' && !e.target.matches(':focus-visible'))) return; me.over = true; me.stop(); setTimeout(function () { tip.remove(); }, 400); io.disconnect(); ['pointerdown', 'keydown', 'focusin'].forEach(function (n) { phone.removeEventListener(n, quit); }); pick(); }
    function next() {
      if (rounds > 1) { me.over = true; me.stop(); pick(); return; }
      var act = plan[step]; step++; if (step >= plan.length) { step = 0; rounds++; }
      var wait = step === 0 ? 3600 : 1500;
      if (act === null) { tip.classList.remove('show'); later(next, 1300); return; }
      if (act.type !== undefined) { var inp = pane.querySelector('input'); inp.value = act.type; mine = true; inp.dispatchEvent(new Event('input', { bubbles: true })); mine = false; later(next, wait); return; }
      var el = pane.querySelector(act); if (!el || el.closest('[inert]')) { later(next, 500); return; }
      var target = el.querySelector('.box') || el, x = 0, y = 0, n = target; while (n && n !== pane) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      var s = screen.clientWidth / 360; tip.style.translate = (x + target.offsetWidth / 2) * s + 'px ' + (y + target.offsetHeight / 2) * s + 'px'; /* translate, not transform: the tap's `scale` would shrink a transform's distance too */ tip.classList.add('show');
      later(function () { tip.classList.remove('hit'); void tip.offsetWidth; tip.classList.add('hit'); pressed = el; el.classList.add('press');
        later(function () { el.classList.remove('press'); pressed = null; mine = true; el.click(); mine = false; later(next, wait - 170); }, 170); }, 720);
    }
    var io = new IntersectionObserver(function (es) { me.visible = es[es.length - 1].isIntersecting; check(); }, { threshold: .55 });
    ['pointerdown', 'keydown', 'focusin'].forEach(function (n) { phone.addEventListener(n, quit); }); io.observe(phone); demos.push(me);
    return function () { return mine; };
  }

  // The phone leans toward the pointer and swings in when it first appears.
  function tilt(phone) {
    if (calm) return;
    if (matchMedia('(hover: hover)').matches) {
      phone.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = phone.parentNode.getBoundingClientRect(), b = phone.getBoundingClientRect(); phone.classList.add('near'); phone.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 13 + 'deg'); phone.style.setProperty('--rx', (.5 - (e.clientY - b.top) / b.height) * 8 + 'deg'); });
      phone.addEventListener('pointerleave', function () { phone.classList.remove('near'); phone.style.setProperty('--ry', '0deg'); phone.style.setProperty('--rx', '0deg'); });
    }
    // Wait until a good part of the phone's place is on screen, and until the browser has painted it, so the entrance is seen
    phone.classList.add('away'); new IntersectionObserver(function (es, o) { if (!es.some(function (x) { return x.isIntersecting; })) return; o.disconnect(); requestAnimationFrame(function () { requestAnimationFrame(function () { phone.classList.remove('away'); }); }); }, { rootMargin: '0px 0px -30% 0px' }).observe(phone.parentNode.matches('.mini') ? phone.parentNode : phone);
  }

  each(document.querySelectorAll('[data-live]'), function (phone) {
    var names = phone.dataset.live.split(' '), screen = document.createElement('div'), taps = [];
    screen.className = 'appscreen'; var alt = phone.querySelector('img[alt]:not([alt=""])');
    phone.setAttribute('role', 'group'); phone.setAttribute('aria-label', 'Demostración interactiva. ' + (alt ? alt.alt : 'Registro de una reunión'));
    var panes = names.map(function (name, i) {
      var ui = document.createElement('div'); ui.className = 'ui ' + name + (i ? '' : ' now'); if (i) ui.inert = true; screen.append(ui);
      var plan = SCREENS[name](ui, { step: function (n) { if (!taps[i] || !taps[i]()) window.dispatchEvent(new CustomEvent('phone-step', { detail: n })); } });
      return { ui: ui, plan: plan };
    });
    phone.replaceChildren(screen);
    var chip = document.createElement('span'); chip.className = 'try'; chip.setAttribute('aria-hidden', 'true'); chip.textContent = 'Pruébalo, es interactivo'; phone.append(chip);
    phone.addEventListener('pointerdown', function gone() { chip.classList.add('off'); phone.removeEventListener('pointerdown', gone); });
    var fit = function () { if (screen.clientWidth) screen.style.setProperty('--s', screen.clientWidth / 360); }; new ResizeObserver(fit).observe(screen);
    panes.forEach(function (p, i) { taps[i] = demo(phone, screen, p.ui, p.plan); }); tilt(phone);
    phone.goTo = function (n) {
      panes.forEach(function (p, j) { p.ui.classList.toggle('now', j === n); p.ui.classList.toggle('past', j < n); p.ui.inert = j !== n; });
      if (!calm && screen.dataset.n !== undefined && +screen.dataset.n !== n) phone.animate([{ rotate: 'y 0deg' }, { rotate: 'y ' + (n > +screen.dataset.n ? -16 : 16) + 'deg', offset: .35 }, { rotate: 'y 0deg' }], { duration: 850, easing: 'cubic-bezier(.3,.7,.2,1)' });
      screen.dataset.n = n;
      check();
    };
  });
  changed();
})();
