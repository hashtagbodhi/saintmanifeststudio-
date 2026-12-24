/* Supabase layer. Used only when the page is NOT opened inside claude.ai.
   It gives the app the same `claude.use('db' | 'user' | 'downloads')` surface it already uses.
   The key below is the public (publishable) key. It is safe in a web page: row-level security in
   the database decides who can read and write. Never put the service key here. */
(function () {
  if (window.claude && window.claude.use) return;
  const URL_ = 'https://fmbjsuufzdtknpavaozb.supabase.co';
  const KEY = 'sb_publishable_Arts7djGu8VCeaN9OKEY_Q_V2viNTje';
  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
  let sb = null, ROLE = null, resolveReady;
  const ready = new Promise(r => { resolveReady = r; });

  const loadLib = () => new Promise((res, rej) => {
    if (window.supabase) return res();
    const s = document.createElement('script'); s.src = LIB; s.onload = res; s.onerror = () => rej(new Error('Could not load the sign-in library'));
    document.head.appendChild(s);
  });
  const el = (t, a, ...k) => { const e = document.createElement(t); Object.entries(a || {}).forEach(([n, v]) => n === 'style' ? e.style.cssText = v : e[n] = v); k.forEach(c => e.append(c)); return e; };

  /* ---- sign-in page: the letter. The form is written on a blue letter in the envelope from the "Open when" posts.
     It slides out on arrival, lifts as you fill it in, shakes on a mistake, and is sealed and stamped once you are in. ---- */
  const CSS = `
#sbGate{--w:min(580px,45vw);--lp:44px;position:fixed;inset:0;z-index:99999;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(100%,auto);background:#fff url(f/paper.jpg) center/cover;color:#141414;font:16px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif;color-scheme:light;overflow:hidden auto;transition:opacity .4s ease}
#sbGate[hidden]{display:none}#sbGate.out{opacity:0}
#sbGate *{box-sizing:border-box}
#sbGate .art{display:flex;flex-direction:column;justify-content:space-between;gap:32px;padding:clamp(32px,8vh,72px) 0 clamp(40px,10vh,96px) max(40px,6vw);min-width:0}
#sbGate .wm{width:104px;height:104px;flex:none;background:#1F3BB3;-webkit-mask:url(f/stamp.png) center/contain no-repeat;mask:url(f/stamp.png) center/contain no-repeat}
#sbGate h1{font:400 clamp(44px,5.4vw,80px)/1.04 Signifier,Georgia,serif;letter-spacing:-.025em;margin:0;color:#1F3BB3;overflow-wrap:anywhere;text-wrap:balance}
#sbGate h1.big{font-size:clamp(60px,8.2vw,120px);white-space:nowrap}
#sbGate .lead{margin:20px 0 0;max-width:430px;font-size:19px;color:#3A3F55;overflow-wrap:anywhere;text-wrap:pretty}
#sbGate .side{display:flex;flex-direction:column;align-items:center;min-width:0;overflow:hidden;overflow:clip}
#sbGate .side::before{content:"";flex:1 1 40px;min-height:28px}
#sbGate .side::after{content:"";flex:1 1 calc(var(--w)*.4 + 40px)}
#sbGate .scene{position:relative;flex:none;width:var(--w)}
#sbGate .back,#sbGate .flap{position:absolute;left:0;width:100%;height:auto;display:block}
#sbGate .back{bottom:0;transform-origin:50% 78%}
#sbGate .pocket{position:absolute;left:1.6%;right:1.3%;top:calc(100% - var(--w)*.325);height:calc(var(--w)*.3);background:linear-gradient(#ABA695,#C2BDAD)}
#sbGate .slot{position:relative;width:79%;margin:0 auto;clip-path:inset(-80px -80px 0 -80px)}
#sbGate .letter{background:#1F3BB3;color:#fff;padding:var(--lp) var(--lp) calc(var(--w)*.25);box-shadow:0 14px 34px rgba(20,32,79,.24);transform:translateY(0);transition:transform .5s cubic-bezier(.3,1.5,.5,1)}
#sbGate .env{position:absolute;left:0;top:calc(100% - var(--w)*.34);width:100%;height:calc(var(--w)*.728);background:url(f/envelope.webp) 0 0/100% 100% no-repeat;filter:drop-shadow(0 -3px 5px rgba(8,16,60,.22)) drop-shadow(0 18px 22px rgba(20,32,79,.14));pointer-events:none}
#sbGate .env i{position:absolute;left:44.5%;top:52%;width:8%;aspect-ratio:1;background:url(f/mark.svg) center/contain no-repeat;transition:opacity .2s}
#sbGate .flap{top:calc(100% - var(--w)*.335);transform:scaleY(0);transform-origin:50% 0;filter:drop-shadow(0 3px 4px rgba(8,16,60,.25));pointer-events:none}
#sbGate .seal{position:absolute;left:38%;top:calc(100% - var(--w)*.02);width:23%;aspect-ratio:1;background:#1F3BB3;-webkit-mask:url(f/stamp.png) center/contain no-repeat;mask:url(f/stamp.png) center/contain no-repeat;opacity:0;pointer-events:none}
#sbGate label{display:block;font-size:15px;font-weight:600;margin:0 0 6px}
#sbGate .f{margin-bottom:16px}
#sbGate .pw{position:relative}
#sbGate input{width:100%;height:52px;padding:0 48px 0 16px;border:1.5px solid rgba(255,255,255,.62);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;caret-color:#fff;font:inherit;font-size:17px;transition:background .2s,border-color .2s,box-shadow .2s}
#sbGate input:hover{background:rgba(255,255,255,.13)}
#sbGate input:focus{outline:0;border-color:#fff;background:rgba(255,255,255,.15);box-shadow:0 0 0 3px rgba(255,255,255,.3)}
#sbGate input[aria-invalid=true]{border-color:#FFD27A;box-shadow:0 0 0 3px rgba(255,210,122,.3)}
#sbGate input:-webkit-autofill{-webkit-text-fill-color:#fff;-webkit-box-shadow:0 0 0 60px #3450BD inset;caret-color:#fff}
#sbGate .pw input{padding-right:78px}
#sbGate .pw button{position:absolute;right:4px;top:4px;min-width:60px;height:44px;padding:0 12px;border:0;background:none;color:#fff;font:inherit;font-size:15px;font-weight:600;border-radius:9px;cursor:pointer;transition:background .2s}
#sbGate .pw button:hover{background:rgba(255,255,255,.14)}
#sbGate .tick{position:absolute;right:14px;top:14px;width:24px;height:24px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:22;stroke-dashoffset:22;opacity:0;transition:stroke-dashoffset .35s ease .05s,opacity .1s;pointer-events:none}
#sbGate .tick.on{stroke-dashoffset:0;opacity:1}
#sbGate .caps{margin:6px 0 0;font-size:14px}#sbGate .caps[hidden]{display:none}
#sbGate .go{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:54px;border:0;border-radius:12px;background:#fff;color:#1F3BB3;font:inherit;font-size:17px;font-weight:600;cursor:pointer;margin-top:4px;transition:transform .16s ease,background .2s,box-shadow .2s}
#sbGate .go::after{content:"";width:9px;height:9px;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(45deg);transition:transform .25s cubic-bezier(.3,1.5,.5,1)}
#sbGate .go:hover{background:#EEF1FC;box-shadow:0 6px 16px rgba(8,16,60,.28)}#sbGate .go:hover::after{transform:translateX(5px) rotate(45deg)}
#sbGate .go:active{transform:scale(.975)}
#sbGate .go:disabled{cursor:default;background:#DCE2F8;box-shadow:none}
#sbGate .go:disabled::after{width:16px;height:16px;border-radius:50%;border:2px solid rgba(31,59,179,.3);border-top-color:#1F3BB3;transform:none;animation:sbSpin .8s linear infinite}
#sbGate button:focus-visible{outline:3px solid rgba(255,255,255,.75);outline-offset:3px}
#sbGate .lk{display:block;border:0;background:none;color:#fff;font:inherit;font-size:15px;min-height:44px;padding:0;margin-top:8px;cursor:pointer;text-align:left}
#sbGate .lk u{white-space:nowrap;font-weight:600;text-underline-offset:3px;text-decoration-thickness:1px}#sbGate .lk:hover u{text-decoration-thickness:2px}
#sbGate .note{margin:0 0 14px;padding:10px 14px;border-radius:10px;background:#fff;color:#8c1d18;font-size:15px;line-height:1.4}#sbGate .note:empty{display:none}#sbGate .note.ok{color:#1F3BB3}
#sbGate .foot{margin:2px 0 0;font-size:14px;color:#fff;text-wrap:balance}
#sbGate.half .letter{transform:translateY(-6px)}#sbGate.near .letter{transform:translateY(-14px)}
#sbGate.in .letter{animation:sbRise .95s cubic-bezier(.2,.9,.25,1) both}
#sbGate.in .hd{animation:sbFade .6s ease .15s both}#sbGate.in .wm{animation:sbStamp .4s cubic-bezier(.3,1.4,.5,1) both}
#sbGate.no .slot{animation:sbShake .42s ease}
#sbGate.open .letter{transform:translateY(102%);transition:transform .5s cubic-bezier(.6,0,.7,.4)}
#sbGate.open .back{transform:scaleY(0);transition:transform .16s ease-in .46s}
#sbGate.open .flap{transform:scaleY(1);transition:transform .24s ease-out .62s}
#sbGate.open .env i{opacity:0;transition-delay:.55s}
#sbGate.open .seal{opacity:1;animation:sbSeal .3s cubic-bezier(.3,1.3,.5,1) .9s both}
@keyframes sbRise{from{transform:translateY(82%)}}
@keyframes sbFade{from{opacity:0;transform:translateY(14px)}}
@keyframes sbStamp{from{opacity:0;transform:scale(1.35) rotate(-7deg)}}
@keyframes sbSeal{from{opacity:0;transform:scale(1.7) rotate(6deg)}to{opacity:1;transform:rotate(-7deg)}}
@keyframes sbShake{20%{transform:translateX(-8px)}40%{transform:translateX(7px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes sbSpin{to{transform:rotate(1turn)}}
@media(max-width:900px){
#sbGate{--w:min(480px,100vw - 16px);--lp:24px;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(min-content,1fr)}
#sbGate .art{justify-content:flex-start;gap:14px;padding:max(20px,env(safe-area-inset-top)) 24px 0;width:100%;max-width:480px;margin:0 auto}
#sbGate .wm{width:64px;height:64px}
#sbGate h1{font-size:36px}#sbGate h1.big{font-size:clamp(48px,15vw,60px)}#sbGate .lead{font-size:16px;margin-top:8px}
#sbGate .side::before{flex:0 0 20px;min-height:20px}#sbGate .side::after{flex:1 1 0}
#sbGate .slot{width:90%}#sbGate .letter{padding-top:22px;padding-bottom:calc(var(--w)*.31)}#sbGate .f{margin-bottom:12px}#sbGate .lk{margin-top:4px}}
@media(prefers-reduced-motion:reduce){#sbGate *,#sbGate.in *{animation-duration:.01s!important;animation-delay:0s!important;transition-duration:.01s!important;transition-delay:0s!important}#sbGate .go:disabled::after{animation:none!important}}`;
  const BACK = '<svg class="back" viewBox="0 0 100 80" aria-hidden="true"><path d="M1.5 47 47 11.5Q50 9.300 53 11.5L98.800 48V56H1.500Z" fill="#C9C5B6"/></svg>';
  const FLAP = '<svg class="flap" viewBox="0 0 100 52" aria-hidden="true"><path d="M1.200 0H98.800V1.500L53 44.500Q50 47 47 44.500L1.200 .8Z" fill="#DDD9CC"/></svg>';
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const store = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const okEmail = v => /^\S+@\S+\.\S+$/.test(v);
  const door = c => { const g = document.getElementById('sbGate'); if (g) { g.classList.remove('half', 'near', 'open', 'in'); if (c) g.classList.add(c); } };
  /* say what happened and what to do next, never the raw error */
  function human(m, email) {
    m = String(m || '');
    if (/invalid login|invalid_credentials|invalid.*credential/i.test(m)) return 'That email and password don’t match. Check for a typo, or tap Show to see what you typed.';
    if (/rate limit|too many|security purposes/i.test(m)) return 'Too many tries in a short time. Wait a few minutes, then try again. Your password still works.';
    if (/not confirmed/i.test(m)) return 'This email has not been confirmed yet. Ask the studio owner to confirm it.';
    if (/signups not allowed|not found/i.test(m)) return 'We don’t know ' + (email || 'that email') + ' yet. Ask the studio owner to add you.';
    if (/fetch|network|load/i.test(m) || navigator.onLine === false) return 'We can’t reach the studio. Check your internet, then try again.';
    return 'Something went wrong on our side. Try again in a moment.';
  }

  function gate(render) {
    if (!document.getElementById('sbCss')) document.head.append(el('style', { id: 'sbCss', textContent: CSS }));
    let box = document.getElementById('sbGate');
    if (!box) { box = el('div', { id: 'sbGate' }); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Sign in to the Saint Manifest studio'); document.body.append(box); }
    box.className = 'in'; box.hidden = false;
    const mark = el('div', { className: 'wm' }); mark.setAttribute('role', 'img'); mark.setAttribute('aria-label', 'Saint Manifest');
    const hd = el('div', { className: 'hd' }), card = el('div', { className: 'letter' }), scene = el('div', { className: 'scene' });
    scene.insertAdjacentHTML('beforeend', BACK); scene.append(el('div', { className: 'pocket' }));
    scene.append(el('div', { className: 'slot' }, card), el('div', { className: 'env' }, el('i')));
    scene.insertAdjacentHTML('beforeend', FLAP); scene.append(el('div', { className: 'seal' }));
    card.addEventListener('animationend', e => { if (e.target === card) box.classList.remove('in'); });
    box.replaceChildren(el('div', { className: 'art' }, mark, hd), el('div', { className: 'side' }, scene));
    box.scrollTop = 0; render(card, hd);
    return box;
  }
  /* a small shake, restarted each time */
  const shake = () => { const g = document.getElementById('sbGate'); if (!g) return; g.classList.remove('no', 'in'); void g.offsetWidth; g.classList.add('no'); setTimeout(() => g.classList.remove('no'), 450); };
  const head = (hd, h, p) => hd.append(el('h1', { textContent: h, className: h.length < 14 ? 'big' : '' }), el('p', { className: 'lead', textContent: p }));
  const field = (id, label, attrs) => { const i = el('input', Object.assign({ id }, attrs)); return [el('div', { className: 'f' }, el('label', { htmlFor: id, textContent: label }), i), i]; };
  const noteBox = () => { const n = el('p', { className: 'note' }); n.setAttribute('role', 'alert'); return n; };
  const say = (n, t, ok) => { n.className = 'note' + (ok ? ' ok' : ''); n.textContent = t || ''; };

  function askEmail() {
    gate((c, hd) => {
      const last = store.get('sm-email'), who = last ? store.get('sm-who') : '';
      head(hd, last ? 'Welcome\u00a0back' + (who ? ', ' + who : '') + '.' : 'Come on in.', last ? 'Good to see you again.' : 'This is where Saint Manifest’s posts get planned, checked and approved.');
      const form = el('form', { noValidate: true });
      const [ef, i] = field('sbEmail', 'Email', { type: 'email', name: 'email', autocomplete: 'username', inputMode: 'email', autocapitalize: 'none', spellcheck: false, value: last });
      const pw = el('input', { id: 'sbPw', type: 'password', name: 'password', autocomplete: 'current-password' });
      const show = el('button', { type: 'button', textContent: 'Show', onclick: () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; show.textContent = on ? 'Hide' : 'Show'; show.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); pw.focus(); } });
      show.setAttribute('aria-label', 'Show password');
      const pf = el('div', { className: 'f' }, el('label', { htmlFor: 'sbPw', textContent: 'Password' }), el('div', { className: 'pw' }, pw, show));
      const note = noteBox(), go = el('button', { type: 'submit', className: 'go', textContent: 'Sign in' });
      const tick = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); tick.setAttribute('class', 'tick'); tick.setAttribute('viewBox', '0 0 24 24'); tick.setAttribute('aria-hidden', 'true'); tick.innerHTML = '<path d="M5 12.5l4.700 4.700L19 7.500"/>';
      const ew = el('div', { className: 'pw' }); i.replaceWith(ew); ew.append(i, tick); i.style.paddingRight = '48px';
      const lift = () => { const ok = okEmail(i.value.trim()); tick.classList.toggle('on', ok); door(ok && pw.value ? 'near' : ok || pw.value ? 'half' : ''); };
      const bad = (inp, t) => { say(note, t); inp.setAttribute('aria-invalid', 'true'); inp.focus(); door(); shake(); };
      [i, pw].forEach(x => x.addEventListener('input', () => { x.removeAttribute('aria-invalid'); say(note, ''); lift(); }));
      const caps = el('p', { className: 'caps', textContent: 'Caps Lock is on.', hidden: true }); caps.setAttribute('role', 'status');
      ['keydown', 'keyup'].forEach(k => pw.addEventListener(k, e => { if (e.getModifierState) caps.hidden = !e.getModifierState('CapsLock'); }));
      pw.addEventListener('blur', () => { caps.hidden = true; });
      form.addEventListener('submit', async e => {
        e.preventDefault(); if (go.disabled) return;
        const email = i.value.trim();
        if (!okEmail(email)) return bad(i, email ? 'That email looks unfinished. It should look like name@example.com.' : 'Add your email first.');
        if (!pw.value) return bad(pw, 'Add your password too.');
        go.disabled = true; go.textContent = 'Signing you in…'; say(note, '');
        let error; try { ({ error } = await sb.auth.signInWithPassword({ email, password: pw.value })); } catch (x) { error = x; }
        if (error) { go.disabled = false; go.textContent = 'Sign in'; bad(pw, human(error.message, email)); return; }
        store.set('sm-email', email);
      });
      const link = el('button', { type: 'button', className: 'lk', textContent: 'Forgot your password? Get a sign-in link', onclick: async () => {
        const email = i.value.trim(); if (!okEmail(email)) return bad(i, 'Add your email above and we’ll send the link there.');
        link.disabled = true; say(note, 'Sending your link…', true);
        let error; try { ({ error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } })); } catch (x) { error = x; }
        link.disabled = false;
        if (error) { say(note, /rate limit/i.test(error.message || '') ? 'We’ve sent as many emails as we can for now. Try again in an hour, or ask the studio owner to reset your password.' : human(error.message, email)); return; }
        store.set('sm-email', email); askCode(email);
      } });
      pf.append(caps); link.replaceChildren('Forgot your password? ', el('u', { textContent: 'Get a sign-in link' })); if (last) tick.classList.add('on');
      form.append(ef, pf, note, go, link); c.append(form, el('p', { className: 'foot', textContent: 'No account? Ask the studio owner to add you.' }));
      if (matchMedia('(hover:hover)').matches) (last ? pw : i).focus({ preventScroll: true });
    });
  }
  function askCode(email) {
    gate((c, hd) => {
      head(hd, 'Check your email.', 'We sent a link to ' + email + '. Open it on this device and you’re in.');
      const form = el('form', { noValidate: true });
      const [cf, i] = field('sbCode', 'Got a code instead? Type it here', { type: 'text', inputMode: 'numeric', autocomplete: 'one-time-code' });
      const note = noteBox(), go = el('button', { type: 'submit', className: 'go', textContent: 'Use this code' });
      form.addEventListener('submit', async e => {
        e.preventDefault(); const token = i.value.trim(); if (!token) { say(note, 'Type the code from the email first.'); i.focus(); return; }
        go.disabled = true; let error; try { ({ error } = await sb.auth.verifyOtp({ email, token, type: 'email' })); } catch (x) { error = x; }
        go.disabled = false; if (error) { say(note, 'That code didn’t work. It may be old or already used.'); i.focus(); shake(); }
      });
      form.append(cf, note, go, el('button', { type: 'button', className: 'lk', innerHTML: '<u>Back to password</u>', onclick: () => askEmail() }));
      c.append(form, el('p', { className: 'foot', textContent: 'Nothing there after a few minutes? Look in spam.' }));
    });
  }
  function denied(email) {
    gate((c, hd) => {
      head(hd, 'You’re not on the list yet.', (email || 'This email') + ' signed in fine, but it hasn’t been given access to this studio. Ask the studio owner to add it, then try again.');
      c.append(el('button', { type: 'button', className: 'go', textContent: 'Try again', onclick: () => location.reload() }), el('button', { type: 'button', className: 'lk', innerHTML: '<u>Use a different email</u>', onclick: async () => { store.set('sm-email', ''); await sb.auth.signOut(); location.reload(); } }));
    });
  }

  function stuck() {
    gate((c, hd) => {
      head(hd, 'We can’t reach the studio.', 'Check your internet and try again. Nothing you saved is lost.');
      c.append(el('button', { type: 'button', className: 'go', textContent: 'Try again', onclick: () => location.reload() }));
    });
  }

  async function checkSession(session) {
    if (!session) { ROLE = null; askEmail(); return; }
    const { data, error } = await sb.from('members').select('role').limit(1).maybeSingle();
    if (error) { ROLE = null; stuck(); return; }
    if (!data) { ROLE = null; denied(session.user && session.user.email); return; }
    ROLE = data.role;
    const g = document.getElementById('sbGate');
    if (g && !g.hidden) { const d = calm() ? 250 : 1450; if (document.activeElement) document.activeElement.blur(); door('open'); setTimeout(() => g.classList.add('out'), d); setTimeout(() => { g.hidden = true; g.classList.remove('out'); }, d + 420); }
    resolveReady();
  }

  const boot = (async () => {
    await loadLib();
    sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data } = await sb.auth.getSession();
    await checkSession(data.session);
    sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' && !ROLE) checkSession(s); if (ev === 'SIGNED_OUT') location.reload(); });
  })().catch(() => stuck());

  const mk = e => { const x = new Error(e.message || 'error'); x.code = e.code === '42501' || /row-level/i.test(e.message || '') ? 'permission-denied' : (e.code || 'error'); return x; };
  const debounce = (f, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(f, ms); }; };

  const coll = c => {
    const listen = n => ({
      onSnapshot(ok, err) {
        if (/^crm/.test(c) && ROLE !== 'admin') { setTimeout(() => err && err(Object.assign(new Error('admin only'), { code: 'permission-denied' })), 0); return () => {}; }
        const snap = async () => {
          const { data, error } = await sb.from('docs').select('id,data').eq('coll', c).limit(n || 1000);
          if (error) { err && err(mk(error)); return; }
          ok({ docs: data.map(r => ({ id: r.id, data: () => r.data })) });
        };
        snap();
        const ch = sb.channel('docs:' + c + ':' + Math.random().toString(36).slice(2))
          .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter: 'coll=eq.' + c }, debounce(snap, 150))
          .subscribe();
        const poll = setInterval(snap, 60000); // safety net if realtime drops
        return () => { clearInterval(poll); sb.removeChannel(ch); };
      }
    });
    return {
      limit: n => listen(n),
      onSnapshot: (ok, err) => listen(1000).onSnapshot(ok, err),
      doc: id => ({
        async set(d) { const { error } = await sb.from('docs').upsert({ coll: c, id: String(id), data: d, updated_at: new Date().toISOString() }); if (error) throw mk(error); },
        async update(d) {
          const { data, error } = await sb.rpc('docs_merge', { p_coll: c, p_id: String(id), p_patch: d });
          if (error) throw mk(error);
          if (!data) { const e = new Error('no such document'); e.code = 'invalid_argument'; throw e; }
        },
        async delete() { const { error } = await sb.from('docs').delete().eq('coll', c).eq('id', String(id)); if (error) throw mk(error); }
      })
    };
  };

  const dbShim = { collection: coll };
  const userShim = { isOwner: async () => ROLE === 'admin', canEdit: async () => !!ROLE, can: async () => !!ROLE, id: () => 'supabase' };
  const dlShim = {
    save: async ({ filename, data }) => {
      const b = data instanceof Blob ? data : new Blob([data]);
      const a = el('a', { href: URL.createObjectURL(b), download: filename });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  };
  window.__sb = { ready: () => ready, role: () => ROLE, client: () => sb, boot };
  window.claude = {
    use: async name => {
      if (name === 'downloads') return dlShim;
      if (name === 'db') { await ready; return dbShim; }
      if (name === 'user') { await ready; return userShim; }
      return null; // connectors (Spotify, Shopify, Omnisend) only exist inside claude.ai
    }
  };
})();
