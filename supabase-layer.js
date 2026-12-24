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

  /* ---- sign-in page: the open door comes from the "every gift is a door" post ---- */
  const CSS = `
#sbGate{position:fixed;inset:0;z-index:99999;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);background:#fff;color:#141414;font:16px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif;color-scheme:light;overflow:auto;transition:opacity .45s ease}
#sbGate[hidden]{display:none}#sbGate.out{opacity:0}
#sbGate *{box-sizing:border-box}
#sbGate .art{background:#1F3BB3;color:#fff;position:relative;display:flex;flex-direction:column;justify-content:space-between;padding:36px 40px 0;overflow:hidden;min-height:0}
#sbGate .wm{width:112px;height:112px;margin:0;flex:none;background:#fff;-webkit-mask:url(f/stamp.png) center/contain no-repeat;mask:url(f/stamp.png) center/contain no-repeat}
#sbGate .art svg{display:block;width:min(440px,78%);height:auto;max-height:70vh;margin:0 auto}
#sbGate .leaf{transform-box:fill-box;transform-origin:left center;transform:scaleX(.96);transition:transform .75s cubic-bezier(.3,.9,.3,1)}
#sbGate .glow{opacity:.12;transition:opacity .75s ease}
#sbGate.near .leaf{transform:scaleX(.72)}#sbGate.near .glow{opacity:.45}
#sbGate.open .leaf{transform:scaleX(.16)}#sbGate.open .glow{opacity:1}
#sbGate .side{display:flex;flex-direction:column;justify-content:center;padding:40px max(40px,8vw);min-width:0}
#sbGate .in{width:100%;max-width:400px}
#sbGate h1{font:400 44px/1.08 Signifier,Georgia,serif;letter-spacing:-.01em;margin:0 0 10px;color:#1F3BB3}
#sbGate .lead{margin:0 0 26px;font-size:17px;color:#3d4046;overflow-wrap:anywhere}
#sbGate label{display:block;font-size:15px;font-weight:600;margin:0 0 6px}
#sbGate .f{margin-bottom:16px}
#sbGate input{width:100%;height:52px;padding:0 16px;border:1.5px solid #8b8f99;border-radius:14px;background:#fff;color:#141414;font:inherit;font-size:17px}
#sbGate input:focus{outline:3px solid rgba(31,59,179,.28);border-color:#1F3BB3}
#sbGate input[aria-invalid=true]{border-color:#b3261e}
#sbGate .pw{position:relative}#sbGate .pw input{padding-right:78px}
#sbGate .pw button{position:absolute;right:4px;top:4px;height:44px;padding:0 14px;border:0;background:none;color:#1F3BB3;font:600 15px/1 inherit;font-family:inherit;border-radius:10px;cursor:pointer}
#sbGate .go{width:100%;height:54px;border:0;border-radius:14px;background:#1F3BB3;color:#fff;font:inherit;font-size:17px;font-weight:600;cursor:pointer;margin-top:4px}
#sbGate .go:hover{background:#182f91}#sbGate .go:disabled{opacity:.7;cursor:default}
#sbGate button:focus-visible{outline:3px solid rgba(31,59,179,.45);outline-offset:2px}
#sbGate .lk{display:block;border:0;background:none;color:#1F3BB3;font:inherit;font-weight:600;min-height:44px;padding:0;margin-top:8px;cursor:pointer;text-align:left}
#sbGate .note{margin:0 0 14px;padding:11px 14px;border-radius:12px;background:#fdecea;color:#8c1d18;font-size:15px;line-height:1.4}#sbGate .note:empty{display:none}#sbGate .note.ok{background:#e9edfb;color:#1F3BB3}
#sbGate .foot{margin:18px 0 0;font-size:14px;color:#5f6368}
@media(max-width:820px){
#sbGate{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
#sbGate .art{padding:max(18px,env(safe-area-inset-top)) 24px 0;height:clamp(150px,29vh,250px);flex-direction:row;align-items:flex-end}
#sbGate .art .wm{align-self:flex-start;width:76px;height:76px}
#sbGate .art svg{width:auto;height:100%;max-height:none;margin:0 0 0 auto}
#sbGate .side{justify-content:flex-start;padding:24px 24px max(20px,env(safe-area-inset-bottom))}
#sbGate .in{max-width:440px;margin:0 auto}
#sbGate h1{font-size:34px;margin-bottom:6px}#sbGate .lead{font-size:16px;margin-bottom:16px}#sbGate .f{margin-bottom:12px}#sbGate .foot{margin-top:8px}}
@media(max-height:620px) and (max-width:820px){#sbGate .art{height:96px}#sbGate .art .wm{width:60px;height:60px}#sbGate .foot{display:none}}
@media(prefers-reduced-motion:reduce){#sbGate,#sbGate .leaf,#sbGate .glow{transition:none}}`;
  const DOOR = `<svg viewBox="0 0 330 400" aria-hidden="true"><path class="glow" d="M66 352 20 400H310L252 352Z" fill="#8f9edb"/><path d="M70 352V146a89 89 0 0 1 178 0V352Z" fill="#FFE2A0"/><path d="M58 352V146a101 101 0 0 1 202 0V352" fill="none" stroke="#fff" stroke-width="3"/><g class="leaf"><path d="M70 352V146a89 89 0 0 1 178 0V352Z" fill="#1F3BB3" stroke="#fff" stroke-width="2.5"/><path d="M96 326V150a63 63 0 0 1 126 0V326Z" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/><circle cx="231" cy="238" r="5" fill="#FFE2A0"/></g><path d="M12 352H318" stroke="#fff" stroke-width="3"/></svg>`;
  const store = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const okEmail = v => /^\S+@\S+\.\S+$/.test(v);
  const door = c => { const g = document.getElementById('sbGate'); if (g) { g.classList.remove('near', 'open'); if (c) g.classList.add(c); } };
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
    box.className = ''; box.hidden = false;
    const mark = el('div', { className: 'wm' }); mark.setAttribute('role', 'img'); mark.setAttribute('aria-label', 'Saint Manifest');
    const art = el('div', { className: 'art' }, mark);
    art.insertAdjacentHTML('beforeend', DOOR);
    const card = el('div', { className: 'in' });
    box.replaceChildren(art, el('div', { className: 'side' }, card));
    render(card);
    return box;
  }
  const head = (c, h, p) => c.append(el('h1', { textContent: h }), el('p', { className: 'lead', textContent: p }));
  const field = (id, label, attrs) => { const i = el('input', Object.assign({ id }, attrs)); return [el('div', { className: 'f' }, el('label', { htmlFor: id, textContent: label }), i), i]; };
  const noteBox = () => { const n = el('p', { className: 'note' }); n.setAttribute('role', 'alert'); return n; };
  const say = (n, t, ok) => { n.className = 'note' + (ok ? ' ok' : ''); n.textContent = t || ''; };

  function askEmail() {
    gate(c => {
      const last = store.get('sm-email'), who = last ? store.get('sm-who') : '';
      head(c, last ? 'Welcome back' + (who ? ', ' + who : '') + '.' : 'Come on in.', last ? 'Good to see you again.' : 'This is where Saint Manifest’s posts get planned, checked and approved.');
      const form = el('form', { noValidate: true });
      const [ef, i] = field('sbEmail', 'Email', { type: 'email', name: 'email', autocomplete: 'username', inputMode: 'email', autocapitalize: 'none', spellcheck: false, value: last });
      const pw = el('input', { id: 'sbPw', type: 'password', name: 'password', autocomplete: 'current-password' });
      const show = el('button', { type: 'button', textContent: 'Show', onclick: () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; show.textContent = on ? 'Hide' : 'Show'; show.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); pw.focus(); } });
      show.setAttribute('aria-label', 'Show password');
      const pf = el('div', { className: 'f' }, el('label', { htmlFor: 'sbPw', textContent: 'Password' }), el('div', { className: 'pw' }, pw, show));
      const note = noteBox(), go = el('button', { type: 'submit', className: 'go', textContent: 'Sign in' });
      const bad = (inp, t) => { say(note, t); inp.setAttribute('aria-invalid', 'true'); inp.focus(); door(); };
      [i, pw].forEach(x => x.addEventListener('input', () => { x.removeAttribute('aria-invalid'); say(note, ''); door(okEmail(i.value.trim()) && pw.value ? 'near' : ''); }));
      form.addEventListener('submit', async e => {
        e.preventDefault(); if (go.disabled) return;
        const email = i.value.trim();
        if (!okEmail(email)) return bad(i, email ? 'That email looks unfinished. It should look like name@example.com.' : 'Add your email first.');
        if (!pw.value) return bad(pw, 'Add your password too.');
        go.disabled = true; go.textContent = 'Opening the door…'; say(note, '');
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
      form.append(ef, pf, note, go, link); c.append(form, el('p', { className: 'foot', textContent: 'No account? Ask the studio owner to add you.' }));
      if (matchMedia('(hover:hover)').matches) (last ? pw : i).focus();
    });
  }
  function askCode(email) {
    gate(c => {
      door('near');
      head(c, 'Check your email.', 'We sent a link to ' + email + '. Open it on this device and you’re in.');
      const form = el('form', { noValidate: true });
      const [cf, i] = field('sbCode', 'Got a code instead? Type it here', { type: 'text', inputMode: 'numeric', autocomplete: 'one-time-code' });
      const note = noteBox(), go = el('button', { type: 'submit', className: 'go', textContent: 'Use this code' });
      form.addEventListener('submit', async e => {
        e.preventDefault(); const token = i.value.trim(); if (!token) { say(note, 'Type the code from the email first.'); i.focus(); return; }
        go.disabled = true; let error; try { ({ error } = await sb.auth.verifyOtp({ email, token, type: 'email' })); } catch (x) { error = x; }
        go.disabled = false; if (error) { say(note, 'That code didn’t work. It may be old or already used.'); i.focus(); }
      });
      form.append(cf, note, go, el('button', { type: 'button', className: 'lk', textContent: 'Back to password', onclick: () => askEmail() }));
      c.append(form, el('p', { className: 'foot', textContent: 'Nothing there after a few minutes? Look in spam.' }));
    });
  }
  function denied(email) {
    gate(c => {
      head(c, 'You’re not on the list yet.', (email || 'This email') + ' signed in fine, but it hasn’t been given access to this studio. Ask the studio owner to add it, then try again.');
      c.append(el('button', { type: 'button', className: 'go', textContent: 'Try again', onclick: () => location.reload() }), el('button', { type: 'button', className: 'lk', textContent: 'Use a different email', onclick: async () => { store.set('sm-email', ''); await sb.auth.signOut(); location.reload(); } }));
    });
  }

  function stuck() {
    gate(c => {
      head(c, 'We can’t reach the studio.', 'Check your internet and try again. Nothing you saved is lost.');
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
    if (g && !g.hidden) { door('open'); setTimeout(() => g.classList.add('out'), 650); setTimeout(() => { g.hidden = true; g.classList.remove('out'); }, 1100); }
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
