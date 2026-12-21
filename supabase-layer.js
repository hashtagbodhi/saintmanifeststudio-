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

  function gate(render) {
    let box = document.getElementById('sbGate');
    if (!box) {
      box = el('div', { id: 'sbGate', style: 'position:fixed;inset:0;z-index:99999;background:#fff;color:#1F3BB3;display:flex;align-items:center;justify-content:center;padding:24px;font:16px/1.5 Inter,system-ui,sans-serif' });
      document.body.append(box);
    }
    box.replaceChildren(); box.hidden = false;
    const card = el('div', { style: 'max-width:380px;width:100%' }); box.append(card); render(card);
    return box;
  }
  const btn = (t, f) => el('button', { type: 'button', textContent: t, onclick: f, style: 'width:100%;padding:14px;border:0;border-radius:12px;background:#1F3BB3;color:#fff;font:600 16px Inter,system-ui,sans-serif;cursor:pointer;margin-top:12px' });
  const inp = (ph, type) => el('input', { placeholder: ph, type: type || 'text', autocomplete: type === 'email' ? 'email' : 'one-time-code', style: 'width:100%;box-sizing:border-box;padding:14px;border:1.5px solid #1F3BB3;border-radius:12px;font:16px Inter,system-ui,sans-serif;color:#1F3BB3;background:#fff;margin-top:12px' });

  function askEmail(msg) {
    gate(c => {
      c.append(el('h1', { textContent: 'Saint Manifest studio', style: 'font:400 34px/1.1 Signifier,Georgia,serif;margin:0 0 8px' }));
      c.append(el('p', { textContent: msg || 'Sign in with your email and password.', style: 'margin:0' }));
      const i = inp('you@email.com', 'email'); c.append(i);
      const pw = inp('Password', 'password'); pw.autocomplete = 'current-password'; c.append(pw);
      const note = el('p', { style: 'margin:10px 0 0;min-height:22px;font-size:14px' });
      const go = async () => {
        const email = i.value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) { note.textContent = 'Enter a valid email.'; return; }
        if (!pw.value) { note.textContent = 'Enter your password.'; return; }
        note.textContent = 'Signing in…';
        const { error } = await sb.auth.signInWithPassword({ email, password: pw.value });
        if (error) note.textContent = /invalid/i.test(error.message) ? 'That email or password is not right.' : 'Could not sign in. ' + error.message;
      };
      pw.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      c.append(btn('Sign in', go));
      c.append(el('button', { type: 'button', textContent: 'Email me a sign-in link instead', style: 'background:none;border:0;color:#1F3BB3;text-decoration:underline;margin-top:14px;font:15px Inter,system-ui,sans-serif;cursor:pointer', onclick: async () => {
        const email = i.value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) { note.textContent = 'Enter a valid email first.'; return; }
        note.textContent = 'Sending…';
        const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
        if (error) { note.textContent = 'Could not send the link. ' + error.message; return; }
        askCode(email);
      } }));
      c.append(note);
    });
  }
  function askCode(email) {
    gate(c => {
      c.append(el('h1', { textContent: 'Check your email', style: 'font:400 34px/1.1 Signifier,Georgia,serif;margin:0 0 8px' }));
      c.append(el('p', { textContent: 'We sent a link to ' + email + '. Open it on this device. If the email shows a code, type it here.', style: 'margin:0' }));
      const i = inp('Code from the email'); c.append(i);
      const note = el('p', { style: 'margin:10px 0 0;min-height:22px;font-size:14px' });
      c.append(btn('Use code', async () => {
        const token = i.value.trim(); if (!token) return;
        const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
        if (error) note.textContent = 'That code did not work.';
      }));
      c.append(el('button', { type: 'button', textContent: 'Use a different email', onclick: () => askEmail(), style: 'background:none;border:0;color:#1F3BB3;text-decoration:underline;margin-top:14px;font:15px Inter,system-ui,sans-serif;cursor:pointer' }));
      c.append(note);
    });
  }
  function denied(email) {
    gate(c => {
      c.append(el('h1', { textContent: 'Not on the list yet', style: 'font:400 34px/1.1 Signifier,Georgia,serif;margin:0 0 8px' }));
      c.append(el('p', { textContent: (email || 'This email') + ' has not been given access. Ask the studio owner to add it, then reload.', style: 'margin:0' }));
      c.append(btn('Sign out', async () => { await sb.auth.signOut(); location.reload(); }));
    });
  }

  async function checkSession(session) {
    if (!session) { ROLE = null; askEmail(); return; }
    const { data, error } = await sb.from('members').select('role').limit(1).maybeSingle();
    if (error || !data) { ROLE = null; denied(session.user && session.user.email); return; }
    ROLE = data.role;
    const g = document.getElementById('sbGate'); if (g) g.hidden = true;
    resolveReady();
  }

  const boot = (async () => {
    await loadLib();
    sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data } = await sb.auth.getSession();
    await checkSession(data.session);
    sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' && !ROLE) checkSession(s); if (ev === 'SIGNED_OUT') location.reload(); });
  })().catch(e => { gate(c => c.append(el('p', { textContent: 'Could not start sign-in. ' + e.message }))); });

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
