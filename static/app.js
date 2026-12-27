// إعدادات Tailwind (الألوان والخطوط)
if (window.tailwind) {
  tailwind.config = {
      darkMode: "class",
      theme: {
        extend: {
          "colors": {
            "tertiary-container": "#a55a00",
            "surface-container-lowest": "#ffffff",
            "tertiary-fixed-dim": "#ffb77b",
            "surface": "#f9f9ff",
            "on-tertiary-container": "#ffede2",
            "on-primary-fixed": "#120068",
            "surface-container-highest": "#d9e2fc",
            "on-tertiary-fixed-variant": "#6d3a00",
            "surface-container-high": "#e1e8ff",
            "surface-container": "#e9edff",
            "on-secondary-fixed-variant": "#38485d",
            "tertiary-fixed": "#ffdcc2",
            "on-primary": "#ffffff",
            "background": "#f9f9ff",
            "on-tertiary-fixed": "#2e1500",
            "on-error": "#ffffff",
            "on-primary-fixed-variant": "#3b2fb3",
            "on-error-container": "#93000a",
            "on-secondary": "#ffffff",
            "outline": "#777585",
            "inverse-on-surface": "#edf0ff",
            "on-surface": "#121b2e",
            "surface-bright": "#f9f9ff",
            "on-tertiary": "#ffffff",
            "tertiary": "#824600",
            "secondary": "#505f76",
            "primary-fixed-dim": "#c4c0ff",
            "primary-fixed": "#e3dfff",
            "surface-container-low": "#f1f3ff",
            "outline-variant": "#c8c4d6",
            "secondary-fixed": "#d3e4fe",
            "on-primary-container": "#f2eeff",
            "surface-tint": "#544bcb",
            "error": "#ba1a1a",
            "inverse-primary": "#c4c0ff",
            "on-secondary-fixed": "#0b1c30",
            "primary-container": "#635bdb",
            "on-background": "#121b2e",
            "on-secondary-container": "#54647a",
            "secondary-fixed-dim": "#b7c8e1",
            "on-surface-variant": "#474554",
            "primary": "#4a40c1",
            "error-container": "#ffdad6",
            "surface-variant": "#d9e2fc",
            "secondary-container": "#d0e1fb",
            "inverse-surface": "#273044",
            "surface-dim": "#d1daf4"
          },
          "borderRadius": {
            "DEFAULT": "0.25rem",
            "lg": "0.5rem",
            "xl": "0.75rem",
            "full": "9999px"
          },
          "spacing": {
            "gutter": "1.5rem",
            "space-lg": "1.5rem",
            "margin": "1.5rem",
            "space-xs": "0.25rem",
            "space-xl": "2rem",
            "space-sm": "0.5rem",
            "space-md": "1rem"
          },
          "fontFamily": {
            "body-md": ["Inter"],
            "headline-lg": ["Inter"],
            "label-md": ["Inter"],
            "body-lg": ["Inter"],
            "title-lg": ["Inter"],
            "title-md": ["Inter"],
            "headline-md": ["Inter"],
            "body-sm": ["Inter"],
            "headline-sm": ["Inter"],
            "label-sm": ["Inter"],
            "label-lg": ["Inter"],
            "headline-lg-mobile": ["Inter"]
          },
          "fontSize": {
            "body-md": ["14px", { "lineHeight": "20px", "fontWeight": "400" }],
            "headline-lg": ["32px", { "lineHeight": "40px", "letterSpacing": "-0.02em", "fontWeight": "700" }],
            "label-md": ["12px", { "lineHeight": "16px", "letterSpacing": "0.01em", "fontWeight": "500" }],
            "body-lg": ["16px", { "lineHeight": "24px", "fontWeight": "400" }],
            "title-lg": ["18px", { "lineHeight": "26px", "letterSpacing": "-0.01em", "fontWeight": "600" }],
            "title-md": ["16px", { "lineHeight": "24px", "fontWeight": "600" }],
            "headline-md": ["24px", { "lineHeight": "32px", "letterSpacing": "-0.015em", "fontWeight": "600" }],
            "body-sm": ["13px", { "lineHeight": "18px", "fontWeight": "400" }],
            "headline-sm": ["20px", { "lineHeight": "28px", "letterSpacing": "-0.01em", "fontWeight": "600" }],
            "label-sm": ["11px", { "lineHeight": "14px", "letterSpacing": "0.03em", "fontWeight": "600" }],
            "label-lg": ["14px", { "lineHeight": "20px", "fontWeight": "500" }],
            "headline-lg-mobile": ["24px", { "lineHeight": "32px", "letterSpacing": "-0.02em", "fontWeight": "700" }]
          }
        }
      }
    }
}

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const api = (url, opts) => fetch(url, opts).then(async (r) => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Request failed. Check the server.');
    return data;
  });
  const LABEL = {
    safe: ['Safe', 'verified_user', '#047857', '#d1fae5'],
    phishing: ['Phishing', 'warning', '#ffffff', '#ba1a1a'],
    analyzing: ['Analyzing...', 'progress_activity', '#474554', '#e9edff'],
    error: ['Failed', 'error', '#93000a', '#ffdad6'],
  };

  // ---------- Inbox ----------
  function initInbox() {
    const list = $('#emailList');
    const search = $('#emailSearch'), category = $('#categoryFilter'), empty = $('#emptyState');
    let status = 'all';

    const badge = (s) => {
      const style = { safe: 'gap-1 bg-emerald-600/10 text-emerald-700', phishing: 'gap-1 bg-error text-on-error shadow-sm' }[s]
        || 'gap-1.5 bg-surface-container text-on-surface-variant border border-outline-variant';
      const [text, icon] = LABEL[s] || LABEL.error;
      return `<span class="inline-flex items-center ${style} px-2.5 py-1 rounded-full text-label-sm font-label-sm">
        <span class="material-symbols-outlined text-[14px] ${s === 'analyzing' ? 'animate-spin' : ''}">${icon}</span>${text}</span>`;
    };

    const pill = (c) => {
      if (!c) return '';
      const style = { Forum: 'bg-secondary-container text-on-secondary-fixed-variant', Updates: 'bg-primary-fixed/50 text-primary',
        Promotions: 'bg-tertiary-fixed text-on-tertiary-fixed-variant', 'Social Media': 'bg-primary-fixed text-on-primary-fixed-variant',
        'Verify Code': 'bg-secondary-fixed text-on-secondary-fixed' }[c]
        || 'bg-surface-container text-on-surface-variant border border-outline-variant/60';
      return `<span class="inline-flex items-center px-2.5 py-1 rounded-md text-label-sm font-label-sm ${style}">${esc(c)}</span>`;
    };

    const matches = (e) =>
      (status === 'all' || e.status === status) &&
      (category.value === 'all' || e.category === category.value) &&
      `${e.sender} ${e.subject} ${e.body}`.toLowerCase().includes(search.value.trim().toLowerCase());

    const row = (e) => `
        <a data-id="${esc(e.id)}" href="/email/${esc(e.id)}" class="email-row group grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 px-5 py-4 transition-colors cursor-pointer items-center ${e.status === 'phishing' ? 'bg-error-container/20 hover:bg-error-container/30 border-l-4 border-l-error' : 'hover:bg-surface'}">
          <div class="md:col-span-3 flex items-center gap-3 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0 ${e.status === 'phishing' ? 'bg-error' : 'bg-primary-container'}"></span>
            <div class="min-w-0">
              <p class="text-title-md font-title-md text-on-surface font-semibold truncate">${esc(e.sender.split('@')[0])}</p>
              <p class="text-body-sm font-body-sm text-on-surface-variant truncate">${esc(e.sender)}</p>
            </div>
          </div>
          <div class="md:col-span-5 min-w-0">
            <p class="text-title-md font-title-md text-on-surface font-semibold truncate">${esc(e.subject)}</p>
            <p class="text-body-sm font-body-sm text-on-surface-variant truncate">${esc(e.body)}</p>
          </div>
          <div class="md:col-span-2 flex items-center">${pill(e.category)}</div>
          <div class="md:col-span-2 flex items-center justify-between md:justify-end gap-3">
            ${badge(e.status)}<span class="text-label-md font-label-md text-on-surface-variant whitespace-nowrap">${esc(e.date.split(', ').pop())}</span>
          </div>
        </a>`;

    // العدادات ورسالة القايمة الفاضية
    const summary = () => {
      const none = !list.firstElementChild;
      empty.classList.toggle('hidden', !none);
      empty.classList.toggle('flex', none);

      const count = (s) => emails.filter((e) => e.status === s).length;
      $$('.filter-tab').forEach((t) => {
        const f = t.dataset.filter;
        $('span', t).textContent = `(${f === 'all' ? emails.length : count(f)})`;
      });
      $$('main span').forEach((s) => {
        const text = s.textContent.trim();
        if (/^\d+ Safe$/.test(text)) s.textContent = `${count('safe')} Safe`;
        if (/^\d+ Phishing Blocked$/.test(text)) s.textContent = `${count('phishing')} Phishing Blocked`;
      });
    };

    // رسم القايمة كلها: أول مرة ولما الفلتر يتغير بس
    const render = () => {
      list.innerHTML = emails.filter(matches).map(row).join('');
      summary();
    };

    const rowOf = (id) => list.querySelector(`[data-id="${CSS.escape(id)}"]`);

    // تعديل سطر الإيميل اللي اتغير بس
    const apply = (email) => {
      rowOf(email.id)?.remove();
      if (matches(email)) {
        const next = emails.slice(emails.indexOf(email) + 1).map((e) => rowOf(e.id)).find(Boolean);
        if (next) next.insertAdjacentHTML('beforebegin', row(email));
        else list.insertAdjacentHTML('beforeend', row(email));
      }
      summary();
    };

    const active = ['bg-surface-container-lowest', 'text-primary', 'font-semibold', 'shadow-sm'];
    $$('.filter-tab').forEach((t) => t.addEventListener('click', () => {
      status = t.dataset.filter;
      $$('.filter-tab').forEach((o) => {
        active.forEach((c) => o.classList.toggle(c, o === t));
        o.classList.toggle('text-on-surface-variant', o !== t);
      });
      render();
    }));
    search.addEventListener('input', render);
    category.addEventListener('change', render);
    render();
    return { refresh: render, update: apply };
    }

  // ---------- Compose ----------
  function initCompose() {
    const form = $('#composeForm');
    const toInput = $('#toInput'), box = $('#recipientContainer'), DRAFT = 'phishguard-draft';
    let timer;
    const toast = (message) => {
      $('#toastMessage').textContent = message;
      $('#toast').classList.replace('hidden', 'flex');
      clearTimeout(timer);
      timer = setTimeout(() => $('#toast').classList.replace('flex', 'hidden'), 3000);
    };
    const recipients = () => $$('.recipient-chip > span:first-child', box).map((s) => s.textContent);
    const addChip = (value) => {
      const email = value.trim().replace(/,$/, '');
      if (!email) return true;
      if (!/^[^\s@,]+@[^\s@,]+$/.test(email)) { toast('Enter a valid email address.'); return false; }
      if (!recipients().includes(email)) {
        toInput.insertAdjacentHTML('beforebegin', `<span class="recipient-chip inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant font-label-md text-label-md"><span>${esc(email)}</span><button type="button" class="remove-chip hover:text-error focus:outline-none" aria-label="Remove recipient"><span class="material-symbols-outlined" style="font-size: 16px;">close</span></button></span>`);
      }
      toInput.value = '';
      return true;
    };
    const clearChips = () => $$('.recipient-chip', box).forEach((c) => c.remove());

    toInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addChip(toInput.value); }
    });
    toInput.addEventListener('change', () => { if (toInput.value.includes('@')) addChip(toInput.value); });
    box.addEventListener('click', (e) => e.target.closest('.remove-chip')?.closest('.recipient-chip').remove());
    $$('.format-btn').forEach((b) => b.addEventListener('click', () => {
      b.classList.toggle('bg-primary-fixed/60');
      b.classList.toggle('text-primary');
    }));

    // المسودة بتتحفظ في المتصفح
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT));
      if (d) {
        d.to.forEach(addChip);
        $('#subjectInput').value = d.subject;
        $('#messageBody').value = d.body;
      }
    } catch (err) { console.error(err); }
    $('#saveDraftBtn').addEventListener('click', () => {
      localStorage.setItem(DRAFT, JSON.stringify({ to: recipients(), subject: $('#subjectInput').value, body: $('#messageBody').value }));
      toast('Draft saved.');
    });
    $('#cancelBtn').addEventListener('click', () => {
      form.reset();
      clearChips();
      localStorage.removeItem(DRAFT);
      toast('Composition discarded.');
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!addChip(toInput.value)) return;
      const button = $('#sendEmailBtn');
      button.disabled = true;
      try {
        await api('/api/emails', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: recipients(), from: $('#fromField').value, subject: $('#subjectInput').value, body: $('#messageBody').value }),
        });
        localStorage.removeItem(DRAFT);
        go('/');
      } catch (err) {
        toast(err.message);
        button.disabled = false;
      }
    });
    }

  // ---------- عرض رسالة HTML زي Gmail، بأمان ----------
  // مفيش سكربتات ولا روابط شغالة، والصور الخارجية مقفولة لحد ما المستخدم يطلبها (بتتستخدم في التتبع)
  function mailFrame(html, images) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    $$('script, iframe, frame, object, embed, base, link, meta[http-equiv]', doc).forEach((el) => el.remove());
    $$('a, area', doc).forEach((a) => ['href', 'xlink:href', 'target', 'ping'].forEach((n) => a.removeAttribute(n)));
    const csp = doc.createElement('meta');
    csp.httpEquiv = 'Content-Security-Policy';
    csp.content = `default-src 'none'; style-src 'unsafe-inline'; img-src data:${images ? ' https: http:' : ''}; form-action 'none'`;
    doc.head.prepend(csp);
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin'); // من غير allow-scripts: بس علشان نحسب الطول
    frame.referrerPolicy = 'no-referrer';
    frame.title = 'Email content';
    frame.style.cssText = 'width:100%;height:500px;border:0;background:#fff';
    frame.addEventListener('load', () => { frame.style.height = `${frame.contentDocument.documentElement.scrollHeight + 20}px`; });
    frame.srcdoc = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
    return frame;
  }

  // ---------- Details ----------
  function initDetails() {
    const rerun = $('#rerun-btn');
    const id = location.pathname.split('/').pop();
    const info = $('section[aria-label="Email Information"]');
    const banner = $('section[aria-label="Phishing Alert"]');
    const [safetyCard, categoryCard] = $$('aside[aria-label="AI Analysis Panel"] > div');

    let images = false;
    const show = (e) => {
      const meta = $$('.grid > div', info);
      const [, , color, bg] = LABEL[e.status] || LABEL.error;
      const busy = e.status === 'analyzing';
      $('h3', info).textContent = e.subject;
      $('h2 ~ span, div > span.text-label-md', info).textContent = `Message ID: #${e.id}`;
      const [name, address] = $$(':scope > div > span', meta[0]);
      name.textContent = e.sender.split('@')[0];
      address.textContent = `<${e.sender}>`;
      meta[1].lastElementChild.textContent = e.to.join(', ');
      meta[2].lastElementChild.textContent = e.date;
      meta[3].lastElementChild.textContent = 'Not checked';
      meta[3].lastElementChild.className = 'text-on-surface-variant font-medium';
      const body = info.lastElementChild;
      body.textContent = e.body;
      body.style.whiteSpace = 'pre-wrap';
      body.style.overflowWrap = 'anywhere';
      if (e.html) {
        body.textContent = '';
        body.style.whiteSpace = 'normal';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mb-3 px-3 py-1.5 rounded-lg border border-outline-variant text-label-md';
        button.textContent = images ? 'إخفاء الصور' : 'عرض الصور';
        button.onclick = () => { images = !images; show(e); };
        body.append(button, mailFrame(e.html, images));
        // النص اللي الموديل قراه
        body.insertAdjacentHTML('beforeend', `<details class="mt-4"><summary class="cursor-pointer text-on-surface-variant">النص اللي الموديل قراه</summary><p dir="auto" style="white-space:pre-wrap">${esc(e.body)}</p></details>`);
      }
      // روابط الرسالة: للقراءة بس، مش بتتفتح
      if (e.links?.length) body.insertAdjacentHTML('beforeend', `<details style="white-space:normal" class="mt-4"><summary class="cursor-pointer text-on-surface-variant">Links (${e.links.length})</summary>${e.links.map((u) => `<p class="text-body-sm break-all mt-1">${esc(u)}</p>`).join('')}</details>`);
      // كارت الرابط المشبوه من التصميم الأصلي
      const link = e.status === 'phishing' && (e.links?.[0] || e.body.match(/https?:\/\/\S+/)?.[0]);
      if (link) body.insertAdjacentHTML('beforeend', `<div style="white-space:normal" class="my-2 p-4 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div class="flex flex-col gap-0.5"><span class="text-label-sm font-label-sm text-error">Suspicious External Link (Disabled)</span><span class="text-body-sm font-body-sm text-on-surface-variant break-all">${esc(link)}</span></div><span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-error-container text-on-error-container text-label-md font-label-md shrink-0"><span class="material-symbols-outlined text-[16px]">link_off</span><span>Link Blocked</span></span></div>`);
      banner.style.display = e.status === 'phishing' ? '' : 'none';

      const result = $('.text-headline-md', safetyCard);
      result.textContent = (LABEL[e.status] || LABEL.error)[0].toUpperCase();
      // الأحمر للـ phishing بس
      const red = e.status === 'phishing';
      const box = result.parentElement.parentElement;
      result.style.color = red ? '' : color;
      result.previousElementSibling.style.color = red ? '' : color;
      box.style.background = red ? '' : bg;
      box.style.borderColor = red ? '' : 'transparent';
      const circle = box.lastElementChild;
      circle.style.background = bg;
      circle.style.color = color;
      circle.firstElementChild.textContent = (LABEL[e.status] || LABEL.error)[1];
      $('.text-title-md', categoryCard).textContent = e.category || '...';

      [[safetyCard, e.safety_model], [categoryCard, e.category_model]].forEach(([card, model]) => {
        card.lastElementChild.lastElementChild.textContent = model;
        card.firstElementChild.lastElementChild.lastElementChild.textContent = busy ? 'Running' : e.status === 'error' ? 'Failed' : 'Completed';
      });
      $('#analysis-status-text').textContent = busy ? 'Processing' : e.status === 'error' ? 'Failed' : 'Completed';
      $('#execution-time-text').textContent = e.time_ms == null ? '-' : `${e.time_ms} ms`;
      rerun.disabled = busy;
      rerun.classList.toggle('opacity-75', busy);
      $('#rerun-icon').classList.toggle('animate-spin', busy);
      $('#rerun-label').textContent = busy ? 'Running Analysis...' : 'Run Analysis Again';
      [safetyCard, categoryCard].forEach((card) => {
        card.firstElementChild.lastElementChild.firstElementChild.textContent = busy ? 'hourglass_top' : e.status === 'error' ? 'error' : 'check_circle';
      });
    };

    rerun.addEventListener('click', async () => {
      rerun.disabled = true;
      try { await api(`/api/emails/${id}/analyze`, { method: 'POST' }); }
      catch (err) { console.error(err); rerun.disabled = false; }
    });
    const refresh = () => {
      const email = emails.find((e) => e.id === id);
      if (email) show(email);
      else if (loaded) {
        $('h3', info).textContent = 'Email not found. Go back to the inbox.';
        info.lastElementChild.textContent = '';
      }
    };
    refresh();
    return { refresh, update: (e) => { if (e.id === id) show(e); } };
  }

  // ---------- Dashboard: الأقسام وآخر الرسايل من البيانات الحقيقية ----------
  const CATEGORIES = ['Forum', 'Promotions', 'Social Media', 'Updates', 'Verify Code', 'Unknown'];
  function initDashboard() {
    const title = $$('h2').find((h) => h.textContent.trim() === 'Email Category Distribution');
    const bars = title.parentElement.parentElement.nextElementSibling;
    const rows = $('#view tbody');
    const show = () => {
      const done = emails.filter((e) => e.category);
      bars.innerHTML = CATEGORIES.map((c) => {
        const n = done.filter((e) => e.category === c).length;
        const p = done.length ? Math.round((n / done.length) * 100) : 0;
        return `<div class="space-y-1.5"><div class="flex justify-between text-label-lg"><span class="text-on-surface">${c}</span><span class="text-on-surface-variant">${p}% (${n})</span></div><div class="w-full h-2.5 rounded-full bg-surface-container overflow-hidden"><div class="h-full bg-primary-container rounded-full" style="width:${p}%"></div></div></div>`;
      }).join('');
      rows.innerHTML = emails.slice(0, 5).map((e) => `<tr><td class="py-3.5 px-6 whitespace-nowrap">${esc(e.sender)}</td><td class="py-3.5 px-4 truncate max-w-[220px]">${esc(e.subject)}</td><td class="py-3.5 px-4">${(LABEL[e.status] || LABEL.error)[0]}</td><td class="py-3.5 px-4 whitespace-nowrap">${esc(e.category || '...')}</td><td class="py-3.5 px-6 text-right whitespace-nowrap">${esc(e.date.split(', ').pop())}</td></tr>`).join('');
    };
    show();
    return { refresh: show, update: show };
  }

  // ---------- البيانات: اتصال واحد لكل التطبيق ----------
  let emails = [], loaded = false, view = {};

  const counts = () => {
    $('[data-count="all"]').textContent = emails.length;
    $('[data-count="phishing"]').textContent = emails.filter((e) => e.status === 'phishing').length;
  };
  const upsert = (email) => {
    const i = emails.findIndex((e) => e.id === email.id);
    if (i < 0) emails.unshift(email); else emails[i] = email;
  };
  const onEmail = (email) => { upsert(email); counts(); view.update?.(email); };

  const source = new EventSource('/api/stream');
  let pending = [];
  source.onopen = async () => {
    pending = [];
    try {
      emails = await api('/api/emails');
      pending.forEach(upsert);
      loaded = true;
      counts();
      view.refresh?.();
    } catch (err) { console.error(err); }
    pending = null;
  };
  source.onmessage = (m) => {
    const email = JSON.parse(m.data);
    if (pending) pending.push(email); else onEmail(email);
  };

  // ---------- التنقل بين الصفحات ----------
  const ROUTES = {
    '/': ['inbox', 'Inbox', initInbox],
    '/compose': ['compose', 'Compose', initCompose],
    '/dashboard': ['dashboard', 'Dashboard', initDashboard],
    '/sent': ['sent', 'Sent Emails'],
    '/models': ['models', 'AI Models'],
    '/settings': ['settings', 'Settings'],
  };
  const ACTIVE = ['text-primary', 'font-semibold', 'bg-primary-fixed/40'];
  const IDLE = ['text-on-surface-variant', 'hover:bg-surface-container-low', 'hover:text-on-surface'];
  const sidebar = $('#sidebar');
  const closeMenu = () => {
    sidebar.classList.add('hidden');
    sidebar.classList.remove('flex');
  };
  let latest = 0;

  async function render() {
    const path = location.pathname;
    const route = path.startsWith('/email/') ? ['details', 'Email Details', initDetails] : ROUTES[path];
    const ticket = ++latest;
    let html = '<main class="p-6"><h1 class="text-headline-md font-headline-md">Coming soon</h1></main>';
    if (route) {
      try {
        const res = await fetch(`/static/pages/${route[0]}.html`);
        if (!res.ok) throw new Error(res.status);
        html = await res.text();
      } catch (err) {
        console.error(err);
        html = '<main class="p-6">Could not load this page.</main>';
      }
    }
    if (ticket !== latest) return; // المستخدم ضغط على صفحة تانية قبل ما دي تخلص

    view = {};
    $('#view').innerHTML = html;
    document.body.dataset.page = route ? route[0] : '';
    document.title = `PhishGuard AI — ${route ? route[1] : 'Coming soon'}`;
    $$('nav a', sidebar).forEach((a) => {
      const on = a.getAttribute('href') === path;
      ACTIVE.forEach((c) => a.classList.toggle(c, on));
      IDLE.forEach((c) => a.classList.toggle(c, !on));
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    closeMenu();
    window.scrollTo(0, 0);
    view = route?.[2]?.() || {};
  }

  function go(path) {
    history.pushState(null, '', path);
    render();
  }

  document.addEventListener('click', (e) => {
    // زرار القائمة في الموبايل
    if (e.target.closest('header button[aria-label^="Open"], #mobile-menu-btn')) {
      const open = sidebar.classList.contains('hidden');
      sidebar.classList.toggle('hidden', !open);
      sidebar.classList.toggle('flex', open);
      e.target.closest('header').classList.toggle('pl-64', open);
      return;
    }
    const link = e.target.closest('a[href^="/"]');
    if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || link.target) return;
    e.preventDefault();
    go(link.getAttribute('href'));
  });
  window.addEventListener('popstate', render);
  render();
})();
