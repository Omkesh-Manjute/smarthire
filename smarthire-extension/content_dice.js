// SmartHire Sourcing Copilot - Dice Content Script
(function() {
  window.smartHirePortal = 'Dice';
  console.log('[SmartHire Copilot] Dice scraper v5.1.4 initialized on:', window.location.href);

  const utils = window.SmartHireUtils || {
    cleanText: (t) => (t || '').replace(/\s+/g, ' ').trim(),
    extractEmails: (text) => {
      if (!text) return [];
      const match = text.match(/[a-zA-Z0-9._%+-]+@(mail\.dice\.com|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi) || [];
      const filtered = match.filter(e => {
        const lower = e.toLowerCase();
        return !lower.startsWith('support@') && !lower.startsWith('info@') && !lower.startsWith('donotreply@') && !lower.startsWith('privacy@');
      });
      return Array.from(new Set(filtered.map(e => e.toLowerCase())));
    },
    extractPhones: (text) => {
      if (!text) return [];
      const match = text.match(/(?:\+?1[-.\s]?)?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g) || [];
      return Array.from(new Set(match));
    },
    extractExperience: (text) => {
      if (!text) return '';
      const m = text.match(/(\d+\+?\s*(?:years?|yrs?)(?:\s*(?:of)?\s*experience)?)/i);
      return m ? m[1] : '';
    },
    setNativeValue: (el, val) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      if (setter) setter.call(el, val);
      else el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  // Strict DOM text extractor: skips <script>/<style>/<noscript>/<svg>/extension overlays/site chrome
  // and preserves block-level newlines so adjacent labels never glue together.
  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'PATH', 'IFRAME',
    'OBJECT', 'EMBED', 'VIDEO', 'AUDIO', 'CANVAS', 'HEAD', 'META', 'LINK'
  ]);
  const BLOCK_TAGS = new Set([
    'DIV', 'P', 'LI', 'UL', 'OL', 'TR', 'TD', 'TH', 'TABLE', 'TBODY', 'THEAD',
    'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SECTION', 'ARTICLE', 'MAIN', 'HEADER',
    'FOOTER', 'BR', 'HR', 'LABEL', 'DT', 'DD', 'DL', 'PRE', 'BLOCKQUOTE', 'FORM'
  ]);

  function isJsJunkText(str) {
    if (!str) return false;
    const s = String(str);
    return (
      /\(function\s*\(/i.test(s) ||
      /function\s*\([a-z,\s]*\)\s*\{/i.test(s) ||
      /requestAnimationFrame|performance\.now|\$RT=|__next_f|__NEXT_DATA__|googletagmanager|dataLayer|new Date\(\)\.getTime\(\)/i.test(s) ||
      /=>\s*\{/.test(s) ||
      /^\s*[{}\[\];]+/.test(s)
    );
  }

  function isExcludedAsideEl(el) {
    if (!el || (el.tagName || '').toUpperCase() !== 'ASIDE') return false;
    const cls = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    const id = (el.id || '').toLowerCase();
    const aria = (el.getAttribute ? (el.getAttribute('aria-label') || '') : '').toLowerCase();
    if (/messaging|chat|cookie|banner|nav|menu|sidebar-nav|copilot|smarthire/.test(`${id} ${cls} ${aria}`)) return true;
    const txt = (el.textContent || el.innerText || '').slice(0, 1500).toLowerCase();
    if (/contact|email|phone|work authorization|highlights|years of experience|willing to relocate|resume|download resume|invite to apply|message/.test(txt)) {
      return false;
    }
    return true;
  }

  // Detect Dice's floating Messaging inbox (UL.divide-y.divide-stroke-subtle with react-aria preview buttons)
  // without ever touching react-pdf / candidate resume textLayer nodes
  function isDiceMessagingInboxEl(el) {
    if (!el || el.nodeType !== 1) return false;
    const cls = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    const id = (el.id || '').toLowerCase();
    const aria = (el.getAttribute ? (el.getAttribute('aria-label') || '') : '').toLowerCase();
    if (cls.includes('react-pdf') || cls.includes('textlayer')) return false;
    if (id.includes('messaging') || cls.includes('messaging') || aria.includes('messaging')) return true;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'UL' && cls.includes('divide-y')) {
      const sample = (el.textContent || el.innerText || '').slice(0, 1500);
      if (/\b(?:hi|hello|dear)\s+[A-Z][a-z]+[,.!]|i noticed that you applied|i recently applied|account manager at|shared the job description|coolsofttech\.com/i.test(sample)) {
        return true;
      }
    }
    if (tag === 'BUTTON' && el.closest && el.closest('ul[class*="divide-y"]')) {
      const t = (el.textContent || el.innerText || '').slice(0, 400);
      if (/^(?:hi|hello|dear)\s+[A-Z][a-z]+[,.!]|i noticed that you applied|i recently applied|account manager at|shared the job description|coolsofttech\.com/i.test(t.trim())) {
        return true;
      }
    }
    return false;
  }

  function isExcludedChromeEl(el, allowDialog = false) {
    if (!el || el.nodeType !== 1) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (SKIP_TAGS.has(tag)) return true;
    const id = (el.id || '').toLowerCase();
    if (
      id === 'smarthire-copilot-drawer' ||
      id === 'smarthire-copilot-trigger' ||
      id === 'smarthire-dossier-overlay' ||
      id === 'smarthire-composer-overlay' ||
      id === 'smarthire-bulk-overlay' ||
      id.includes('messaging')
    ) return true;
    if (tag === 'HEADER' || tag === 'NAV' || tag === 'FOOTER') return true;
    if (tag === 'ASIDE' && isExcludedAsideEl(el)) return true;
    if (!allowDialog && el.getAttribute && el.getAttribute('role') === 'dialog') return true;
    const cls = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    const aria = el.getAttribute ? (el.getAttribute('aria-label') || '').toLowerCase() : '';
    if (cls.includes('messaging') || aria.includes('messaging')) return true;
    if (isDiceMessagingInboxEl(el)) return true;
    return false;
  }

  function isInsideExcludedChrome(el, allowDialog = false) {
    let cur = el;
    let depth = 0;
    while (cur && cur.nodeType === 1 && depth < 40) {
      if (isExcludedChromeEl(cur, allowDialog)) return true;
      cur = cur.parentElement || (cur.getRootNode ? cur.getRootNode().host : null);
      depth += 1;
    }
    return false;
  }

  function isElementHidden(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true') return true;
    try {
      const style = window.getComputedStyle ? window.getComputedStyle(el) : null;
      if (style && (style.display === 'none' || style.visibility === 'hidden')) return true;
    } catch (_) {}
    return false;
  }

  function getLiveInnerText(el) {
    if (!el || el.nodeType !== 1) return '';
    const tag = (el.tagName || '').toUpperCase();
    if (SKIP_TAGS.has(tag)) return '';
    if (isDiceMessagingInboxEl(el)) return '';
    let hasExcludedDescendant = false;
    try {
      hasExcludedDescendant = !!(el.querySelector && el.querySelector('ul[class*="divide-y"], [class*="messaging" i], [id*="messaging" i]'));
    } catch (_) {}
    let out = '';
    try {
      if (hasExcludedDescendant) {
        out = getCleanVisibleText(el, { forceWalk: true });
      } else if (el.isConnected && typeof el.innerText === 'string' && el.innerText.trim()) {
        out = el.innerText;
      } else {
        out = getCleanVisibleText(el, { forceWalk: true });
      }
    } catch (_) {
      out = getCleanVisibleText(el, { forceWalk: true });
    }
    // Traverse open shadow roots cleanly (skipping SCRIPT/STYLE and keeping block newlines)
    try {
      const all = el.querySelectorAll ? el.querySelectorAll('*') : [];
      for (let i = 0; i < all.length; i++) {
        const node = all[i];
        if (node.shadowRoot && !isExcludedChromeEl(node)) {
          const st = getCleanVisibleText(node.shadowRoot, { forceWalk: true });
          if (st && st.length > 20 && !out.includes(st.slice(0, 40))) {
            out += '\n' + st;
          }
        }
      }
    } catch (_) {}
    return out;
  }

  // Collect text + form values + mailto/tel + clipboard attrs from a modal/dialog/container
  function getModalDeepText(modal) {
    if (!modal || isDiceMessagingInboxEl(modal)) return '';
    const parts = [];
    const live = getLiveInnerText(modal);
    if (live) parts.push(live);
    try {
      modal.querySelectorAll('input, textarea').forEach(inp => {
        if (isInsideExcludedChrome(inp, true)) return;
        if (inp.value) parts.push(String(inp.value));
      });
      modal.querySelectorAll('a[href^="mailto:"], a[href^="tel:"]').forEach(a => {
        if (isInsideExcludedChrome(a, true)) return;
        if (a.href) parts.push(a.href);
      });
      modal.querySelectorAll('[data-clipboard-text], [title], [aria-label]').forEach(el => {
        if (isInsideExcludedChrome(el, true)) return;
        const c = el.getAttribute('data-clipboard-text') || '';
        const t = el.getAttribute('title') || '';
        const a = el.getAttribute('aria-label') || '';
        if (c.includes('@') || /\d{3}.*\d{4}/.test(c)) parts.push(c);
        if (t.includes('@') || /\d{3}.*\d{4}/.test(t)) parts.push(t);
        if (a.includes('@') || /\d{3}.*\d{4}/.test(a)) parts.push(a);
      });
    } catch (_) {}
    return parts.join('\n');
  }

  // Strict DOM text extractor fallback (used only when node is detached)
  function getCleanVisibleText(root, options = {}) {
    if (!root) return '';
    if (!options.allowChrome && root.nodeType === 1 && isDiceMessagingInboxEl(root)) return '';
    if (root.isConnected && !options.forceWalk && !options.allowChrome && typeof root.innerText === 'string' && root.innerText.trim()) {
      return root.innerText
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n[ \t]+/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }
    const allowChrome = !!options.allowChrome;
    const allowDialog = !!options.allowDialog;
    const chunks = [];

    function walk(node) {
      if (!node) return;
      if (node.nodeType === 11) {
        const fragChildren = node.childNodes || [];
        for (let i = 0; i < fragChildren.length; i++) {
          walk(fragChildren[i]);
        }
        return;
      }
      if (node.nodeType === 3) {
        const val = (node.nodeValue || '').replace(/\s+/g, ' ');
        if (val.trim()) chunks.push(val);
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = (node.tagName || '').toUpperCase();
      if (SKIP_TAGS.has(tag)) return;
      if (!allowChrome && node !== root && isExcludedChromeEl(node, allowDialog)) return;
      if (isElementHidden(node)) return;

      if (tag === 'BR') {
        chunks.push('\n');
        return;
      }
      const isBlock = BLOCK_TAGS.has(tag);
      if (isBlock) chunks.push('\n');
      const children = node.childNodes;
      for (let i = 0; i < children.length; i++) {
        walk(children[i]);
      }
      if (node.shadowRoot) {
        for (let i = 0; i < node.shadowRoot.childNodes.length; i++) {
          walk(node.shadowRoot.childNodes[i]);
        }
      }
      if (isBlock) chunks.push('\n');
    }

    walk(root);
    return chunks.join('')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function normalizePhoneDigits(raw) {
    if (!raw) return '';
    let d = String(raw).replace(/\D/g, '');
    if (d.length === 11 && d.startsWith('1')) d = d.slice(1);
    return d.length === 10 ? d : '';
  }

  function formatUsPhone(raw) {
    const d = normalizePhoneDigits(raw);
    if (!d) return '';
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  }

  const US_PHONE_RE_SRC = '(?<!\\d)(?:\\+?1[-.\\s\\u2010-\\u2015\\u00a0]?)?\\(?([2-9]\\d{2})\\)?[-.\\s\\u2010-\\u2015/\\u00a0]?(\\d{3})[-.\\s\\u2010-\\u2015/\\u00a0]?(\\d{4})(?!\\d)';
  const TOLL_FREE_AREA_CODES = new Set(['800', '888', '877', '866', '855', '844', '833']);

  function getExcludedChromePhoneDigits() {
    const excluded = new Set();
    const sel = 'header, nav, footer, aside, #smarthire-copilot-drawer, #smarthire-dossier-overlay, #smarthire-composer-overlay, #smarthire-bulk-overlay, [class*="messaging" i], [id*="messaging" i], ul[class*="divide-y"]';
    document.querySelectorAll(sel).forEach((el) => {
      // Never blacklist candidate Contact/Profile <aside> phone numbers
      if ((el.tagName || '').toUpperCase() === 'ASIDE' && !isExcludedAsideEl(el)) return;
      if ((el.tagName || '').toUpperCase() === 'UL' && !isDiceMessagingInboxEl(el)) return;
      const txt = (el.isConnected && typeof el.innerText === 'string' && el.innerText.trim())
        ? el.innerText
        : getCleanVisibleText(el, { allowChrome: true, allowDialog: true });
      const re = new RegExp(US_PHONE_RE_SRC, 'g');
      let m;
      while ((m = re.exec(txt)) !== null) {
        if (/^1\d{10}$/.test(m[0])) continue;
        excluded.add(`${m[1]}${m[2]}${m[3]}`);
      }
    });
    return excluded;
  }

  function extractAllValidPhones(text, excludedDigits) {
    if (!text) return [];
    const out = [];
    const re = new RegExp(US_PHONE_RE_SRC, 'g');
    let m;
    while ((m = re.exec(text)) !== null) {
      if (/^1\d{10}$/.test(m[0])) continue;
      if (TOLL_FREE_AREA_CODES.has(m[1])) continue;
      const digits = `${m[1]}${m[2]}${m[3]}`;
      if (digits.slice(3, 7) === '5550') continue;
      if (m[2] === '555' && m[3].startsWith('01')) continue;
      if (excludedDigits && excludedDigits.has(digits)) continue;
      const formatted = `(${m[1]}) ${m[2]}-${m[3]}`;
      if (!out.includes(formatted)) out.push(formatted);
    }
    return out;
  }

  function pickFirstValidPhone(text, excludedDigits) {
    return extractAllValidPhones(text, excludedDigits)[0] || '';
  }

  function queryAllDeep(sel) {
    if (window.SmartHireUtils && typeof window.SmartHireUtils.queryDeepAll === 'function') {
      return window.SmartHireUtils.queryDeepAll(sel);
    }
    return Array.from(document.querySelectorAll(sel));
  }

  function getVisibleDialogs() {
    return queryAllDeep('[role="dialog"], [class*="modal" i], [class*="dialog" i], [aria-label*="Email" i], [aria-label*="Phone" i]').filter(el => {
      if (isInsideExcludedChrome(el, true)) return false;
      if (isElementHidden(el)) return false;
      return true;
    });
  }

  async function closeVisibleDiceModals() {
    const dialogs = getVisibleDialogs();
    dialogs.forEach((modal) => {
      const btns = Array.from(modal.querySelectorAll('button')).filter(btn => {
        const t = (btn.innerText || btn.textContent || '').trim().toLowerCase();
        const aria = (btn.getAttribute('aria-label') || '').toLowerCase();
        return t === 'cancel' || t === 'close' || t === 'done' || aria.includes('close');
      });
      if (btns.length > 0) btns[0].click();
    });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    await sleep(160);
  }

  function findCandidateContactSection() {
    const headings = Array.from(document.querySelectorAll('h2, h3, h4, strong, div, span')).filter(el => {
      if (isInsideExcludedChrome(el)) return false;
      const t = (el.textContent || '').trim().toLowerCase();
      return t === 'contact' || t === 'contact information' || t === 'contact details';
    });
    for (const h of headings) {
      const container = (h.closest ? h.closest('section, article, aside, [class*="card" i]') : null) || h.parentElement?.parentElement || h.parentElement;
      if (container && !isInsideExcludedChrome(container)) return container;
    }
    return null;
  }

  function findInlineResumeTab() {
    return Array.from(document.querySelectorAll('[role="tab"], button')).find(el => {
      if (isInsideExcludedChrome(el) || isElementHidden(el)) return false;
      if (el.getAttribute && el.getAttribute('aria-selected') === 'true') return false;
      const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (/download|print|upload|replace|edit|delete|attach|cover/.test(t)) return false;
      return t === 'resume' || t === 'full resume' || t === 'view resume' || t === 'original resume';
    }) || null;
  }

  // Tier A: Pure uploaded resume text inside react-pdf (.react-pdf__Page__textContent.textLayer), resume viewer, or same-origin iframe
  window.extractDicePdfResumeText = function() {
    const parts = [];
    const seen = new Set();
    const pushPart = (val) => {
      const s = String(val || '').trim();
      if (!s || seen.has(s)) return;
      seen.add(s);
      parts.push(s);
    };

    const pageLayers = Array.from(document.querySelectorAll(
      '.react-pdf__Page__textContent.textLayer, .react-pdf__Page__textContent, .textLayer'
    )).filter(el => !isInsideExcludedChrome(el, true));
    if (pageLayers.length > 0) {
      pageLayers.forEach(layer => {
        const txt = (layer.isConnected && typeof layer.innerText === 'string' && layer.innerText.trim())
          ? layer.innerText
          : getCleanVisibleText(layer, { forceWalk: true });
        pushPart(txt || layer.textContent || '');
      });
    } else {
      const viewers = Array.from(document.querySelectorAll(
        '.react-pdf__Document, dhi-candidate-resume-viewer, [data-cy*="resume-viewer"], [class*="resume-viewer" i], .pdf-viewer, #resume-viewer'
      )).filter(el => !isInsideExcludedChrome(el, true));
      viewers.forEach(v => pushPart(getModalDeepText(v)));
    }

    try {
      document.querySelectorAll('iframe').forEach((ifr) => {
        if (isInsideExcludedChrome(ifr, true)) return;
        const src = (ifr.getAttribute('src') || '').toLowerCase();
        if (src.includes('captcha') || src.includes('recaptcha') || src.includes('hcaptcha') || src.includes('doubleclick')) return;
        try {
          const doc = ifr.contentDocument || ifr.contentWindow?.document;
          const itxt = doc?.body ? (doc.body.innerText || '').trim() : '';
          if (itxt.length > 20) pushPart(itxt);
        } catch (_) {}
      });
    } catch (_) {}

    return parts.join('\n\n');
  };

  // Tier B: Raw unstripped contact text from PDF first, then Messaging-free <main> / Contact card
  window.extractRawDiceContactText = function() {
    const parts = [];
    const seen = new Set();
    const pushPart = (val) => {
      const s = String(val || '').trim();
      if (!s || seen.has(s)) return;
      seen.add(s);
      parts.push(s);
    };

    const pdfText = window.extractDicePdfResumeText();
    if (pdfText) pushPart(pdfText);

    const contactSec = findCandidateContactSection();
    if (contactSec && !isInsideExcludedChrome(contactSec)) pushPart(getModalDeepText(contactSec));

    const mainEl = document.querySelector('main, [role="main"]');
    if (mainEl && !isInsideExcludedChrome(mainEl)) {
      pushPart(getCleanVisibleText(mainEl, { forceWalk: true }));
    } else if (document.body) {
      Array.from(document.body.children || []).forEach(child => {
        if (isExcludedChromeEl(child)) return;
        pushPart(getCleanVisibleText(child, { forceWalk: true }));
      });
    }

    return parts.join('\n\n');
  };

  // Resume-only text sanitizer for Dice: strips Next.js script artifacts, portal navigation, buttons, and card noise
  window.cleanDiceResumeText = function(rawText) {
    if (!rawText) return '';
    let text = String(rawText);

    text = text
      .replace(/\(function\s*\([^)]*\)\s*\{[\s\S]*?\}\s*\)\s*\([^)]*\)\s*;?/gi, ' ')
      .replace(/requestAnimationFrame\s*\(\s*function\s*\([^)]*\)\s*\{[^}]*\}\s*\)\s*;?/gi, ' ')
      .replace(/requestAnimationFrame\s*\([^\n;]*\)\s*;?/gi, ' ')
      .replace(/\$RT\s*=\s*performance\.now\(\)\s*;?/gi, ' ')
      .replace(/self\.__next_f\.push\([^\n]*\)/gi, ' ')
      .replace(/__NEXT_DATA__[^\n]*/gi, ' ')
      .replace(/Dice\s+Talent\s+Search/gi, '')
      .replace(/Quick\s+message/gi, '')
      .replace(/\b(?:View\s+Profile|Contact\s+Candidate|Save\s+Candidate|Send\s+Email|Send\s+Message)\b/gi, '')
      .replace(/\b(?:Add\s+to\s+Project|Download\s+Resume|Print\s+Resume|Skills\s+Matching)\b/gi, '')
      .replace(/Back\s+To\s+(?:search\s+results|TalentSearch|candidates?)/gi, ' ')
      .replace(/Invite\s+to\s+Apply/gi, ' ')
      .replace(/Unbiased\s+sourcing\s+(?:on|off)/gi, ' ')
      .replace(/Contact\s*Message\s*Email\s*Phone\s*Number/gi, ' ')
      .replace(/Message\s+Email|Phone\s+Number|Candidate\s+Activity|Employer\s+Activity|Profile\s+Source/gi, ' ')
      .replace(/Dice\s+Profile\s+Last\s+Updated|Resume\s+Last\s+Updated|Last\s+Active|Last\s+Viewed/gi, ' ')
      .replace(/Likely\s+to\s+Switch|Most\s+Likely|Unlikely|View\s+all\s+skills|Report\s+profile/gi, ' ')
      .replace(/\bKeyword\s*:\s*(?:["'(]|[^\n\r]*\b(?:AND|OR|NOT)\b)[^\n\r]*/gi, ' ')
      .replace(/Remaining\s+Views\s*:\s*\d+(?:\s*\/\s*\d+)?/gi, ' ')
      .replace(/Criteria\s+\d+\s+Set as Defaults\s+Clear/gi, ' ')
      .replace(/Apply\s+Filters|Save\s+this\s+search|Enhance\s+with\s+AI/gi, ' ')
      .replace(/Hi\s+[A-Z][a-z]+[.,!]?\s+(?:Hope\s+you\s+are\s+doing\s+well[.,!]?\s*)?I\s+recently\s+applied[^\n\r]*/gi, ' ')
      .replace(/I\s+recently\s+applied\s+for\s+(?:a|the)\s+[^\n\r]*/gi, ' ')
      .replace(/\b(?:Dice\s+Profile\s+Last\s+Updated|Resume\s+Last\s+Updated|Last\s+active|Last\s+Viewed|Last\s+Updated|Updated|Active)\s*:?\s*(?:\d+\s+(?:min|minute|hour|day|week|month|year)s?\s+ago|today|yesterday|over\s+\d+\s+[a-z]+\s+ago|less\s+than\s+\d+\s+[a-z]+\s+ago|\d{1,2}\/\d{1,2}\/\d{2,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s*\d{4})?)/gi, '')
      .replace(/\b(US)(Likely|Unlikely|Most)/g, '$1')
      .replace(/\b(Citizen)(Contact|Message|Email)/g, '$1')
      .replace(/([a-z])(Highlights|Preferred Title|Desired Work Type|Work Authorization|Years of experience|Willing to Relocate)/g, '$1\n$2')
      .replace(/(Highlights|Preferred Title|Desired Work Type|Work Authorization|Years of experience|Willing to Relocate)([A-Z])/g, '$1: $2');

    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const cleanLines = lines.filter(line => {
      const lower = line.toLowerCase();
      if (lower.length < 3) return false;
      if (isJsJunkText(line)) return false;
      if (lower.includes('requestanimationframe') || lower.includes('$rt=') || lower.includes('__next_f') || lower.includes('performance.now') || lower.includes('googletagmanager') || lower.includes('datalayer')) return false;
      if (/^(?:back|contact|send|add|export|view|save|actions|next|previous|print|share|download|close|cancel|submit|edit|delete|more|filter|sort|search|login|sign in)$/i.test(lower)) return false;
      if (/^(?:invite to apply|message|email|phone number|candidate activity|employer activity|profile source|work preferences|highlights|likely to switch|most likely|unlikely|view all skills|dice profile)$/i.test(lower)) return false;
      if (/^keyword\s*:\s*(?:["'(]|[^\n\r]*\b(?:AND|OR|NOT)\b)/i.test(lower)) return false;
      if (/^messaging\s*\d*$/i.test(lower)) return false;
      if (/remaining\s+views|apply\s+filters|set as defaults|i recently applied for|i noticed that you applied|commas are restricted|^add\s*tag\b|^add\s*note\b/i.test(lower)) return false;
      return true;
    });

    return cleanLines.join('\n');
  };

  function isDiceRelayEmail(email) {
    return /@([a-z0-9-]+\.)*dice\.com$/i.test(String(email || '').trim());
  }

  function getDiceEmailPriority(email) {
    const e = String(email || '').trim().toLowerCase();
    if (!e || isDiceRelayEmail(e)) return 1;
    if (/@(gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|icloud|me|mac|aol|protonmail|proton|zoho|gmx|mail|rediffmail|comcast|verizon|att|sbcglobal|cox|charter)\.(com|net|org|in|me|io|co\.[a-z]{2}|com\.[a-z]{2})$/i.test(e)) {
      return 3;
    }
    return 2;
  }

  // Strict email matcher that ranks personal -> direct -> Dice relay fallback while blocking recruiter/system mailboxes
  function extractValidDiceCandidateEmails(text) {
    if (!text) return [];
    const re = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const found = [];
    let m;
    while ((m = re.exec(String(text))) !== null) {
      const e = m[0].trim().toLowerCase();
      if (/\.(png|jpg|jpeg|svg|gif|webp|js|css)$/.test(e)) continue;
      if (e.includes('coolsofttech') || e.includes('coolsoft') || e.includes('smarthireus')) continue;
      if (/^(?:support|info|sales|careers|jobs|privacy|help|donotreply|noreply|no-reply|service|admin|feedback|billing|security)@/.test(e)) continue;
      if (e.endsWith('@dice.com')) continue;
      if (e.includes('sentry.io') || e.includes('w3.org') || e.includes('example.com') || e.includes('cloudflare.com')) continue;
      if (!found.includes(e)) found.push(e);
    }
    return found.sort((a, b) => getDiceEmailPriority(b) - getDiceEmailPriority(a));
  }

  // Automated Email Extraction: Collect non-click sources first (full resume -> mailto -> Contact section)
  // preferring personal/direct email over Dice relay (*.dice.com), then Email button reveal only if nothing is exposed
  window.extractDiceCandidateEmailAsync = async function(candidateText = '') {
    const pickBestEmail = (sources) => {
      const uniq = [];
      for (const src of sources) {
        for (const e of extractValidDiceCandidateEmails(src)) {
          if (!uniq.includes(e)) uniq.push(e);
        }
      }
      uniq.sort((a, b) => getDiceEmailPriority(b) - getDiceEmailPriority(a));
      return uniq[0] || '';
    };

    const nonClickSources = [];
    if (candidateText) nonClickSources.push(candidateText);
    const rawContactText = typeof window.extractRawDiceContactText === 'function' ? window.extractRawDiceContactText() : '';
    if (rawContactText) nonClickSources.push(rawContactText);

    // 1. Direct mailto link anywhere outside excluded chrome (piercing open shadow roots when available)
    const rawMailtoLinks = (window.SmartHireUtils && typeof window.SmartHireUtils.queryDeepAll === 'function')
      ? window.SmartHireUtils.queryDeepAll('a[href^="mailto:"]')
      : Array.from(document.querySelectorAll('a[href^="mailto:"]'));
    const mailtoLinks = rawMailtoLinks.filter(el => !isInsideExcludedChrome(el, true));
    for (const mailto of mailtoLinks) {
      const raw = (mailto.href || '').replace(/^mailto:/i, '').split('?')[0].trim().toLowerCase();
      if (raw) nonClickSources.push(raw);
    }

    // 2. Contact section text check (inline email if already revealed, including inside candidate <aside>)
    const contactSection = findCandidateContactSection();
    if (contactSection) {
      nonClickSources.push(getModalDeepText(contactSection));
    }

    const bestNonClick = pickBestEmail(nonClickSources);
    if (bestNonClick && !isDiceRelayEmail(bestNonClick)) {
      console.log('[SmartHire Dice Email] Captured direct candidate email:', bestNonClick);
      return bestNonClick;
    }
    if (bestNonClick) {
      console.log('[SmartHire Dice Email] Only Dice relay email available on profile:', bestNonClick);
      return bestNonClick;
    }

    // 3. Snapshot all visible emails BEFORE clicking Email button (for clean DOM diff detection)
    const baselineEmails = new Set(extractValidDiceCandidateEmails(document.body ? document.body.innerText : ''));

    // Find candidate Email button (allow inside Contact/<aside>, block extension/header/nav/footer/messaging/alerts)
    const isEmailActionText = (s) => /^(?:email|e-mail|email candidate|view email|show email|reveal email|contact email|get email|copy email|view email address|show email address|see email)$/i.test(s);
    const emailButtons = queryAllDeep('button, a, [role="button"]').filter(el => {
      if (isInsideExcludedChrome(el, true)) return false;
      if (isElementHidden(el)) return false;
      const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const aria = (el.getAttribute('aria-label') || '').toLowerCase();
      const title = (el.getAttribute('title') || '').toLowerCase();
      const dcy = (el.getAttribute('data-cy') || '').toLowerCase();
      const isNoise = /alert|notification|sign|preference|verify|settings|share|invite/.test(`${t} ${aria} ${title}`);
      if (isNoise) return false;
      return (
        isEmailActionText(t) ||
        aria === 'email' || aria.includes('email candidate') || aria.includes('show email') || aria.includes('view email') || aria.includes('copy email') ||
        title === 'email' || title.includes('email candidate') || title.includes('show email') || title.includes('view email') ||
        dcy === 'email-candidate-button' || dcy === 'contact-email-button' || dcy.includes('email-btn') || dcy.includes('email-button')
      );
    });

    if (emailButtons.length > 0) {
      for (let bIdx = 0; bIdx < Math.min(emailButtons.length, 2); bIdx++) {
        const emailBtn = emailButtons[bIdx];
        try {
          emailBtn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          emailBtn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
          emailBtn.click();

          const pollStart = Date.now();
          let capturedEmail = '';
          while (Date.now() - pollStart < 4500) {
            await sleep(160);
            const roundCandidates = [];

            // A) Check all visible dialogs/modals/drawers/popovers/tooltips
            const popContainers = getVisibleDialogs();
            for (const modal of popContainers) {
              const txt = getModalDeepText(modal);
              if (txt) roundCandidates.push(txt);
            }

            // B) Check ANY newly added mailto: links
            const newMailtos = Array.from(document.querySelectorAll('a[href^="mailto:"]')).filter(a => !isInsideExcludedChrome(a, true));
            for (const a of newMailtos) {
              const raw = (a.href || '').replace(/^mailto:/i, '').split('?')[0].trim().toLowerCase();
              if (raw && !baselineEmails.has(raw)) roundCandidates.push(raw);
            }

            // C) Check ANY newly added input/textarea email values anywhere on the page
            const inputs = Array.from(document.querySelectorAll('input[value*="@"], input[type="email"], textarea')).filter(
              inp => !isInsideExcludedChrome(inp, true)
            );
            for (const inp of inputs) {
              if (inp.value) {
                for (const found of extractValidDiceCandidateEmails(inp.value)) {
                  if (!baselineEmails.has(found)) roundCandidates.push(found);
                }
              }
            }

            // D) Inline DOM diff check: any brand-new valid email that appeared after clicking Email
            const currentEmails = extractValidDiceCandidateEmails(document.body ? document.body.innerText : '');
            for (const e of currentEmails) {
              if (!baselineEmails.has(e)) roundCandidates.push(e);
            }

            const bestRound = pickBestEmail(roundCandidates);
            if (bestRound) {
              capturedEmail = bestRound;
              break;
            }
          }

          await closeVisibleDiceModals();

          if (capturedEmail) {
            console.log('[SmartHire Dice Email] Auto-captured after clicking Email button:', capturedEmail);
            return capturedEmail;
          }
        } catch (e) {
          console.warn('[SmartHire Dice Email] Button click error:', e);
          await closeVisibleDiceModals();
        }
      }
    }

    console.log('[SmartHire Dice Email Debug] No email exposed', {
      emailButtonsMatched: emailButtons.length,
      baselineEmailsCount: baselineEmails.size,
      url: window.location.href
    });
    return '';
  };

  // Automated Phone Extraction: tel link -> Contact section -> raw/resume text -> Phone Number button (modal + inline DOM diff)
  window.extractDiceCandidatePhoneAsync = async function(candidateText = '', excludedDigits = null) {
    const excluded = excludedDigits || getExcludedChromePhoneDigits();

    // 1. Direct tel: link inside candidate content (including shadow DOM and candidate <aside>)
    const rawTelLinks = (window.SmartHireUtils && typeof window.SmartHireUtils.queryDeepAll === 'function')
      ? window.SmartHireUtils.queryDeepAll('a[href^="tel:"]')
      : Array.from(document.querySelectorAll('a[href^="tel:"]'));
    const telLinks = rawTelLinks.filter(el => !isInsideExcludedChrome(el, true));
    for (const tel of telLinks) {
      const formatted = pickFirstValidPhone(tel.href.replace(/^tel:/i, ''), excluded);
      if (formatted) return formatted;
    }

    // 2. Contact section (inline phone if already visible, including candidate <aside>)
    const contactSection = findCandidateContactSection();
    if (contactSection) {
      const inlinePhone = pickFirstValidPhone(getModalDeepText(contactSection), excluded);
      if (inlinePhone) return inlinePhone;
    }

    // 3. Raw unstripped contact text + resume text (header/top first)
    const rawContactText = typeof window.extractRawDiceContactText === 'function' ? window.extractRawDiceContactText() : '';
    const textsToScan = [candidateText, rawContactText].filter(Boolean);
    for (const txt of textsToScan) {
      const fromHeader = pickFirstValidPhone(txt.slice(0, 3000), excluded);
      if (fromHeader) return fromHeader;
      const fromAll = pickFirstValidPhone(txt, excluded);
      if (fromAll) return fromAll;
    }

    // 4. Snapshot existing phones BEFORE clicking Phone Number button (for clean DOM diff detection)
    const baselinePhones = new Set(
      extractAllValidPhones(document.body ? document.body.innerText : '', excluded).map(normalizePhoneDigits).filter(Boolean)
    );

    // Click candidate [Phone Number] / [Show Phone] button if present (allows candidate <aside> and open shadow roots!)
    const isPhoneActionText = (s) => /^(?:phone|phone number|view phone|show phone|reveal phone|get phone|copy phone|view phone number|show phone number|see phone|call|call candidate|contact number)$/i.test(s);
    const phoneButtons = queryAllDeep('button, a, [role="button"]').filter(el => {
      if (isInsideExcludedChrome(el, true)) return false;
      if (isElementHidden(el)) return false;
      const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const aria = (el.getAttribute('aria-label') || '').toLowerCase();
      const title = (el.getAttribute('title') || '').toLowerCase();
      const dcy = (el.getAttribute('data-cy') || '').toLowerCase();
      const isNoise = /alert|notification|sign|preference|verify|settings|share|invite|add phone|edit phone|delete phone/.test(`${t} ${aria} ${title}`);
      if (isNoise) return false;
      return (
        isPhoneActionText(t) ||
        aria.includes('show phone') || aria.includes('view phone') || aria.includes('phone number') || aria.includes('copy phone') ||
        title.includes('show phone') || title.includes('view phone') || title.includes('phone number') ||
        dcy.includes('phone')
      );
    });

    if (phoneButtons.length > 0) {
      for (let bIdx = 0; bIdx < Math.min(phoneButtons.length, 2); bIdx++) {
        const btn = phoneButtons[bIdx];
        try {
          btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          btn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
          btn.click();
          const pollStart = Date.now();
          let captured = '';
          while (Date.now() - pollStart < 4500) {
            await sleep(160);

            // A) Check visible dialogs/modals/drawers/popovers/tooltips
            const dialogs = getVisibleDialogs();
            for (const modal of dialogs) {
              const p = pickFirstValidPhone(getModalDeepText(modal), excluded);
              if (p) {
                captured = p;
                break;
              }
            }
            if (captured) break;

            // B) Check any newly added tel: links
            const newTelLinks = Array.from(document.querySelectorAll('a[href^="tel:"]')).filter(el => !isInsideExcludedChrome(el, true));
            for (const tel of newTelLinks) {
              const p = pickFirstValidPhone(tel.href.replace(/^tel:/i, ''), excluded);
              if (p && !baselinePhones.has(normalizePhoneDigits(p))) {
                captured = p;
                break;
              }
            }
            if (captured) break;

            // C) Check updated Contact section
            const updatedContact = findCandidateContactSection() || contactSection;
            if (updatedContact) {
              const p = pickFirstValidPhone(getModalDeepText(updatedContact), excluded);
              if (p) {
                captured = p;
                break;
              }
            }

            // D) Check newly added input/textarea values
            const inputs = Array.from(document.querySelectorAll('input, textarea')).filter(inp => !isInsideExcludedChrome(inp, true));
            for (const inp of inputs) {
              if (!inp.value) continue;
              const p = pickFirstValidPhone(inp.value, excluded);
              if (p && !baselinePhones.has(normalizePhoneDigits(p))) {
                captured = p;
                break;
              }
            }
            if (captured) break;

            // E) Inline DOM diff: any brand-new valid phone that appeared after clicking Phone button
            const currentPhones = extractAllValidPhones(document.body ? document.body.innerText : '', excluded);
            const newlyAppeared = currentPhones.find(p => !baselinePhones.has(normalizePhoneDigits(p)));
            if (newlyAppeared) {
              captured = newlyAppeared;
              break;
            }
          }
          await closeVisibleDiceModals();
          if (captured) {
            console.log('[SmartHire Copilot] Auto-captured Dice candidate phone:', captured);
            return captured;
          }
        } catch (e) {
          console.warn('[SmartHire Copilot] Error auto-capturing Dice candidate phone:', e);
          await closeVisibleDiceModals();
        }
      }
    }

    return '';
  };

  // Extract skills directly from Dice's Skills heading section + skill badges (handles Tailwind layouts)
  async function extractDiceProfileSkills() {
    const skills = [];
    const pushSkill = (raw) => {
      if (!raw) return;
      let s = String(raw).replace(/\s+/g, ' ').trim();
      // Strip trailing Dice experience metadata e.g. "Microsoft Excel 5 yrs 2026"
      s = s.replace(/\s+\d+\s*(?:yrs?|years?)(?:\s+\d{4})?.*$/i, '').trim();
      s = s.replace(/\s+\d{4}$/, '').trim();
      const lower = s.toLowerCase();
      if (
        !s || s.length < 2 || s.length > 42 ||
        lower.includes('view all') ||
        lower === 'skills' ||
        lower.includes('last updated') ||
        lower.includes('last active') ||
        lower.includes('dice profile') ||
        lower.includes('profile source') ||
        lower.includes('likely to switch') ||
        lower.includes('unbiased sourcing') ||
        lower.includes('invite to apply') ||
        lower.includes('back to talent') ||
        /^\d+\s*(?:yrs?|years?)$/i.test(s) ||
        /^\d{4}$/.test(s) ||
        /requestanimationframe|\$rt=/i.test(s)
      ) return;
      if (!skills.some(existing => existing.toLowerCase() === lower)) {
        skills.push(s);
      }
    };

    const searchRoot = document.querySelector('main') || document.body;

    // 1. Expand "View all skills" briefly if available inside Skills section
    const viewAllBtn = Array.from(searchRoot.querySelectorAll('button, a')).find(el => {
      if (el.closest('#smarthire-copilot-drawer, header, nav, footer, aside')) return false;
      return /^view all skills$/i.test((el.innerText || el.textContent || '').trim());
    });
    if (viewAllBtn) {
      try {
        viewAllBtn.click();
        await sleep(250);
      } catch (_) {}
    }

    // 2. Find Skills heading container and read skill lines using live innerText
    const headings = Array.from(searchRoot.querySelectorAll('h2, h3, h4, h5')).filter(el => {
      if (el.closest('#smarthire-copilot-drawer, header, nav, footer, aside')) return false;
      return /^skills$/i.test((el.innerText || el.textContent || '').trim());
    });
    for (const h of headings) {
      const section = h.closest('section, article, [class*="card" i]') || h.parentElement?.parentElement || h.parentElement;
      if (!section || isExcludedChromeEl(section)) continue;
      const lines = getLiveInnerText(section).split('\n').map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        if (/^skills$/i.test(line)) continue;
        if (/\d+\s*(?:yrs?|years?)/i.test(line) && line.length > 42) continue;
        pushSkill(line);
      }
    }

    // 3. Fallback: data-cy / class selectors using live innerText
    if (skills.length < 3) {
      searchRoot.querySelectorAll('[data-cy*="skill"], [class*="skill" i], [class*="badge" i], [class*="chip" i], [class*="tag" i]').forEach(el => {
        if (el.closest('#smarthire-copilot-drawer, #smarthire-dossier-overlay, header, nav, footer, aside')) return;
        const txt = getLiveInnerText(el);
        txt.split('\n').forEach(line => pushSkill(line));
      });
    }

    return skills.slice(0, 25);
  }

  // Extract stable UUID from Dice profile URL when present
  function extractDiceProfileKey(url) {
    if (!url) return '';
    try {
      const parsed = new URL(url, window.location.origin);
      const m = parsed.pathname.match(/\/(?:profile|candidates)\/([^/?#]+)/i);
      if (m && m[1]) return m[1].trim();
      return parsed.pathname.replace(/\/+$/, '');
    } catch (_) {
      const m = String(url).match(/\/(?:profile|candidates)\/([^/?#]+)/i);
      return m && m[1] ? m[1].trim() : '';
    }
  }

  // Detect login, CAPTCHA, or anti-bot gates (never bypass; halt and notify user)
  function detectDiceGateOrBlock() {
    const pathLower = (window.location.pathname || '').toLowerCase();
    if (pathLower.includes('/login') || pathLower.includes('/signin') || pathLower.includes('/auth')) {
      return 'Dice login session required. Please sign in to Dice and retry.';
    }
    const titleLower = (document.title || '').toLowerCase();
    const bodyText = ((document.body && document.body.innerText) || '').slice(0, 2000).toLowerCase();
    const hasCaptchaIframe = !!document.querySelector(
      'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="turnstile"], iframe[src*="captcha"], .cf-challenge'
    );
    if (
      hasCaptchaIframe ||
      titleLower.includes('just a moment') ||
      titleLower.includes('attention required') ||
      bodyText.includes('verify you are human') ||
      bodyText.includes('checking your browser') ||
      bodyText.includes('unusual traffic')
    ) {
      return 'Dice security verification/CAPTCHA detected. Complete it manually in Chrome and retry.';
    }
    return '';
  }

  // Wait for Dice SPA profile page AND react-pdf .textLayer to hydrate before scraping
  async function waitForDiceProfileReady(timeoutMs = 20000) {
    const start = Date.now();
    let nameSeenAt = 0;
    let pdfLenPrev = 0;
    let pdfStableAt = 0;

    while (Date.now() - start < timeoutMs) {
      const blockReason = detectDiceGateOrBlock();
      if (blockReason) {
        return { ready: false, blocked: true, reason: blockReason };
      }

      const nameEl = document.querySelector('h1, [data-cy="candidate-name"], [class*="profile-header"] h1, [class*="profile-header"] h2, h2[class*="name"]');
      let rawName = nameEl ? utils.cleanText(nameEl.innerText || nameEl.textContent) : '';
      if (rawName.includes('\n')) rawName = rawName.split('\n')[0].trim();
      const nameLower = rawName.toLowerCase();
      const hasValidName = rawName.length >= 2 &&
        !nameLower.includes('talentsearch') &&
        !nameLower.includes('talent search') &&
        !nameLower.includes('loading') &&
        !nameLower.includes('search results') &&
        nameLower !== 'dice';

      if (hasValidName) {
        if (!nameSeenAt) nameSeenAt = Date.now();
        const elapsed = Date.now() - nameSeenAt;
        const hasPdfViewer = !!document.querySelector('.react-pdf__Document, .react-pdf__Page, canvas.react-pdf__Page__canvas, dhi-candidate-resume-viewer, [class*="resume-viewer" i]');
        const pdfText = typeof window.extractDicePdfResumeText === 'function' ? window.extractDicePdfResumeText() : '';
        const pdfLen = pdfText.trim().length;

        if (pdfLen >= 150) {
          if (pdfLen !== pdfLenPrev) {
            pdfLenPrev = pdfLen;
            pdfStableAt = Date.now();
          } else if (Date.now() - pdfStableAt >= 500) {
            return { ready: true, blocked: false, reason: '' };
          }
          if (elapsed >= 8000) {
            return { ready: true, blocked: false, reason: '' };
          }
        } else if (hasPdfViewer) {
          // PDF viewer mounted — wait for react-pdf .textLayer to finish rendering (up to 12s after name)
          if (elapsed >= 12000) {
            return { ready: true, blocked: false, reason: '' };
          }
        } else {
          const bodyTxt = document.body ? (document.body.innerText || '') : '';
          const bodyLen = bodyTxt.trim().length;
          const hasCoreLabels = /highlights|skills|experience|work authorization|education|summary|responsibilities/i.test(bodyTxt);
          if (bodyLen > 600 && hasCoreLabels && elapsed >= 3200) {
            return { ready: true, blocked: false, reason: '' };
          }
          if (elapsed >= 6000) {
            return { ready: true, blocked: false, reason: '' };
          }
        }
      }

      await sleep(250);
    }

    const finalBlock = detectDiceGateOrBlock();
    if (finalBlock) {
      return { ready: false, blocked: true, reason: finalBlock };
    }
    return { ready: false, blocked: false, reason: 'Timed out waiting for Dice profile page to load.' };
  }

  // Dedicated Scraper for a Dice Candidate Profile Page (/employers/talent-search/profile/...)
  window.scrapeDiceProfilePage = async function(onProgress = null, options = {}) {
    if (options && options.waitForReady) {
      const waitRes = await waitForDiceProfileReady(options.timeoutMs || 20000);
      if (waitRes.blocked) {
        return { __blocked: true, reason: waitRes.reason };
      }
      if (!waitRes.ready) {
        return null;
      }
    }

    const isProfilePage = window.location.pathname.includes('/profile/') || 
                          window.location.pathname.includes('/candidates/') ||
                          document.querySelector('[class*="profile-header"], [data-cy="candidate-name"]');
    if (!isProfilePage) return null;

    if (typeof onProgress === 'function') onProgress('Extracting candidate profile from Dice...');

    // 1. Candidate Name
    const nameEl = document.querySelector('h1, [data-cy="candidate-name"], [class*="profile-header"] h1, [class*="profile-header"] h2, h2[class*="name"]');
    let name = nameEl ? utils.cleanText(nameEl.innerText || nameEl.textContent) : '';
    name = name.replace(/^[\s\S]*?(?:Candidate|Profile|Name:)?\s*/i, '').trim();
    if (name.includes('\n')) name = name.split('\n')[0].trim();
    if (!name || name.length < 2) return null;

    // 2. Title & Current Company (try explicit selectors, then line right below candidate name, strictly rejecting JS/AddNote snippets!)
    const isBadTitleLine = (s) => !s || isJsJunkText(s) || /^(dice profile|back to|unbiased|invite|highlights|contact|message|email|phone|skills|preferred title|years of experience|desired work|work authorization|willing to relocate|add\s*tag|add\s*note|note:|commas are restricted|report profile)/i.test(s);
    const titleEl = document.querySelector('[data-cy="candidate-title"], [class*="profile-header"] p, [class*="profile-title"], [class*="designation"]');
    let title = titleEl ? utils.cleanText(titleEl.innerText || titleEl.textContent) : '';
    if (isBadTitleLine(title)) title = '';

    // 3. Extract Tier A (pure react-pdf .textLayer) FIRST, then full resume & Messaging-free raw contact text
    if (typeof onProgress === 'function') onProgress(`Analyzing resume document for ${name}...`);
    let pdfResumeText = typeof window.extractDicePdfResumeText === 'function' ? window.extractDicePdfResumeText() : '';
    let candidateFullText = window.extractCleanDiceResumeText ? window.extractCleanDiceResumeText() : window.cleanDiceResumeText(getLiveInnerText(document.body));
    let rawContactText = typeof window.extractRawDiceContactText === 'function' ? window.extractRawDiceContactText() : candidateFullText;
    const mainCleanText = window.cleanDiceResumeText(getCleanVisibleText(document.querySelector('main') || document.body, { forceWalk: true }));
    const excludedPhoneDigits = getExcludedChromePhoneDigits();

    if (!title || title.toLowerCase() === name.toLowerCase() || title.toLowerCase() === 'software professional' || isBadTitleLine(title)) {
      const lines = (mainCleanText || candidateFullText).split('\n').map(l => l.trim()).filter(Boolean);
      const nameIdx = lines.findIndex(l => l.toLowerCase().includes(name.toLowerCase()));
      if (nameIdx >= 0) {
        for (let i = nameIdx + 1; i < Math.min(lines.length, nameIdx + 6); i++) {
          const candLine = lines[i];
          if (candLine.length >= 4 && candLine.length <= 90 && !isBadTitleLine(candLine)) {
            title = candLine;
            break;
          }
        }
      }
      if (!title || isBadTitleLine(title)) title = 'Software Professional';
    }

    // 4. Strict Contact Priority:
    //    Tier A: Pure candidate PDF (.react-pdf__Page__textContent.textLayer) -> LOCK immediately if found!
    //    Tier B: Messaging-free raw profile / Contact card
    //    Tier C: Inline Resume tab -> Email / Phone reveal buttons
    const isBlockedRecruiterEmail = (e) => !e || e.includes('coolsofttech') || e.includes('smarthireus');
    const extractEmailFrom = (txt) => (txt && window.SmartHireUtils && typeof window.SmartHireUtils.extractCandidateEmail === 'function')
      ? window.SmartHireUtils.extractCandidateEmail(txt)
      : extractValidDiceCandidateEmails(txt)[0] || '';

    let email = extractEmailFrom(pdfResumeText);
    let phone = pickFirstValidPhone(pdfResumeText, null);

    // If Tier A missed email or phone, check Tier B (strictly excluding Messaging inbox & chrome)
    if (isBlockedRecruiterEmail(email) || isDiceRelayEmail(email)) {
      const tierBEmail = extractEmailFrom(rawContactText || candidateFullText);
      if (tierBEmail && (isBlockedRecruiterEmail(email) || !isDiceRelayEmail(tierBEmail))) {
        email = tierBEmail;
      }
    }
    if (!phone) {
      phone = pickFirstValidPhone(rawContactText || candidateFullText, excludedPhoneDigits);
    }

    // Tier C1: Unselected inline Resume tab (only if email/phone still missing)
    if (isBlockedRecruiterEmail(email) || isDiceRelayEmail(email) || !phone) {
      const resumeTab = findInlineResumeTab();
      if (resumeTab) {
        try {
          const prevLen = (rawContactText || '').length;
          resumeTab.click();
          const tabWaitStart = Date.now();
          while (Date.now() - tabWaitStart < 2500) {
            await sleep(160);
            const nextPdf = typeof window.extractDicePdfResumeText === 'function' ? window.extractDicePdfResumeText() : '';
            const nextRaw = typeof window.extractRawDiceContactText === 'function' ? window.extractRawDiceContactText() : '';
            if (nextPdf.length > pdfResumeText.length + 100 || nextRaw.length > prevLen + 150) {
              pdfResumeText = nextPdf;
              rawContactText = nextRaw;
              candidateFullText = window.extractCleanDiceResumeText ? window.extractCleanDiceResumeText() : candidateFullText;
              break;
            }
          }
          if (pdfResumeText) {
            const pdfE = extractEmailFrom(pdfResumeText);
            if (pdfE && (isBlockedRecruiterEmail(email) || !isDiceRelayEmail(pdfE))) email = pdfE;
            if (!phone) phone = pickFirstValidPhone(pdfResumeText, null);
          }
          if (isBlockedRecruiterEmail(email) || isDiceRelayEmail(email)) {
            const rawE = extractEmailFrom(rawContactText || candidateFullText);
            if (rawE && (isBlockedRecruiterEmail(email) || !isDiceRelayEmail(rawE))) email = rawE;
          }
          if (!phone) phone = pickFirstValidPhone(rawContactText || candidateFullText, excludedPhoneDigits);
        } catch (_) {}
      }
    }

    // Tier C2: Email / Phone reveal buttons (only if direct email or phone is still missing)
    if (typeof onProgress === 'function') onProgress(`Extracting verified contact details for ${name}...`);
    if (isBlockedRecruiterEmail(email) || isDiceRelayEmail(email)) {
      const asyncEmail = await window.extractDiceCandidateEmailAsync(pdfResumeText || rawContactText || candidateFullText);
      if (asyncEmail && (isBlockedRecruiterEmail(email) || !isDiceRelayEmail(asyncEmail))) {
        email = asyncEmail;
      }
    }

    if (!phone) {
      phone = await window.extractDiceCandidatePhoneAsync(pdfResumeText || rawContactText || candidateFullText, excludedPhoneDigits);
    }
    if (phone) phone = formatUsPhone(phone) || phone;

    // 5. Highlights: Location, Experience, Work Authorization (parsed from newline-preserved clean text)
    let location = '';
    const locEl = Array.from(document.querySelectorAll('[data-cy*="location"], [class*="location" i]')).find(el => !isExcludedChromeEl(el));
    if (locEl) {
      const rawLoc = getCleanVisibleText(locEl).split('\n')[0] || '';
      location = (window.SmartHireUtils && typeof window.SmartHireUtils.extractLocation === 'function')
        ? window.SmartHireUtils.extractLocation(rawLoc)
        : rawLoc.replace(/\s*(Likely|Unlikely|Most Likely).*$/i, '').trim();
    }
    if (!location || location === 'United States') {
      const cleanLines = mainCleanText.split('\n').map(l => l.trim()).filter(Boolean);
      for (const line of cleanLines.slice(0, 60)) {
        const cleanedLine = line.replace(/(US)(Likely|Unlikely|Most)/g, '$1').replace(/\s*(Likely|Unlikely|Most Likely).*$/i, '').trim();
        const mUs = cleanedLine.match(/^([A-Za-z][A-Za-z\s.-]{1,30},?\s+[A-Z]{2})(?:,\s*US(?:A)?)?$/);
        if (mUs) {
          location = mUs[1].trim() + (cleanedLine.includes(', US') ? ', US' : '');
          break;
        }
      }
    }
    if (!location || location === 'United States') {
      location = (window.SmartHireUtils && typeof window.SmartHireUtils.extractLocation === 'function')
        ? window.SmartHireUtils.extractLocation(mainCleanText.slice(0, 2500))
        : '';
    }
    if (location) {
      location = location.replace(/\s*(?:Likely|Unlikely|Most Likely).*$/i, '').replace(/(US)(Likely|Unlikely|Most)$/g, '$1').trim();
    }
    if (!location) location = 'United States';

    // Experience
    let experience = '';
    const expMatch = mainCleanText.match(/Years of experience\s*[\n\r:]*\s*(\d+\+?\s*(?:years?|yrs?))/i) ||
                     candidateFullText.match(/(\d+\+?\s*(?:years?|yrs?)(?:\s*of\s*experience)?)/i);
    if (expMatch) experience = expMatch[1].trim();
    if (!experience) experience = '—';

    // Work Auth (canonical token matching — never captures adjacent Contact/Message/Email labels!)
    let visaStatus = 'Authorized to Work in US';
    const authMatch = mainCleanText.match(/Work Authorization\s*[\n\r:]*\s*([^\n\r]+)/i);
    const authSource = (authMatch ? authMatch[1] : '') + '\n' + mainCleanText.slice(0, 3000);
    if (/\b(?:US Citizen|U\.S\. Citizen)\b/i.test(authSource)) {
      visaStatus = 'US Citizen';
    } else if (/\b(?:Green Card|Permanent Resident)\b/i.test(authSource)) {
      visaStatus = 'Green Card';
    } else if (/\bCanadian Citizen\b/i.test(authSource)) {
      visaStatus = 'Canadian Citizen';
    } else if (/\bH-?1B\b/i.test(authSource)) {
      visaStatus = 'H-1B';
    } else if (/\b(?:GC\s*EAD|H4\s*EAD|OPT\s*EAD|EAD)\b/i.test(authSource)) {
      visaStatus = 'EAD';
    } else if (/\bTN\s*Visa\b/i.test(authSource)) {
      visaStatus = 'TN Visa';
    } else if (authMatch) {
      const cleanedAuth = authMatch[1].replace(/\b(Contact|Message|Email|Phone|Number|Likely|Unlikely).*$/i, '').trim();
      if (cleanedAuth.length >= 2 && cleanedAuth.length <= 35) visaStatus = cleanedAuth;
    }

    // 6. Skills (reads directly from Dice Skills heading section + View all skills + fallback badges)
    const skills = await extractDiceProfileSkills();
    console.log('[SmartHire Dice Profile]', { name, title, email, phone, location, experience, visaStatus, skillsCount: skills.length, resumeLen: candidateFullText.length });

    const profileKey = extractDiceProfileKey(window.location.href);
    const uniqueId = profileKey
      ? `dice-prof-${profileKey.slice(0, 16)}`
      : `dice-prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const candidateObj = {
      id: uniqueId,
      name,
      title: title.slice(0, 80),
      email: email || '',
      phone: phone || '',
      location,
      experience,
      skills: skills.slice(0, 20),
      source: 'Dice',
      visaStatus,
      recency: 'Active on Dice',
      profileUrl: window.location.href,
      notes: `Work Auth: ${visaStatus}. Sourced from Dice Talent Search Profile.`,
      resumeText: candidateFullText,
      summary: candidateFullText.slice(0, 5000),
      resumeSourceType: candidateFullText.length >= 800 ? 'RESUME_DOCUMENT' : 'PROFILE_SNIPPET'
    };

    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.verifyAndClassifyResume === 'function') {
      const v = window.SmartHireMatchingEngine.verifyAndClassifyResume(candidateObj);
      candidateObj.extractionStatus = v.status;
      candidateObj.sourceSectionsFound = v.sourceSectionsFound;
      candidateObj.isTruncated = v.isTruncated;
      candidateObj.extractedLength = v.extractedLength;
      candidateObj.missingExpectedSections = v.missingExpectedSections;
      candidateObj.extractionWarnings = v.warnings;
      candidateObj.isProvisional = v.isProvisional;
    } else {
      candidateObj.extractionStatus = candidateFullText.length > 800 ? 'FULL_RESUME_EXTRACTED' : 'PARTIAL_RESUME_EXTRACTED';
      candidateObj.extractedLength = candidateFullText.length;
      candidateObj.isProvisional = candidateFullText.length < 800;
    }

    return candidateObj;
  };

  // Main scraper function for Dice (handles Search Results page AND Individual Profile page)
  window.smartHireScrapeCandidates = async function(onProgress = null) {
    // 1. If on an individual candidate profile page (/employers/talent-search/profile/...)
    if (window.location.pathname.includes('/profile/') || window.location.pathname.includes('/candidates/')) {
      const singleCand = await window.scrapeDiceProfilePage(onProgress);
      if (singleCand) {
        if (typeof onProgress === 'function') onProgress(`✓ Extracted ${singleCand.name} successfully!`);
        return [singleCand];
      }
    }

    // 2. Search Results Page: Scrape all candidate cards in search results list
    const candidates = [];

    // Card selectors used across Dice Employer & Talent Search platforms
    const cardSelectors = [
      'dhi-search-card',
      'dhi-candidate-card',
      '[data-cy="search-result-card"]',
      '[data-cy="candidate-card"]',
      '[data-testid*="candidate-card"]',
      '[class*="search-card"]',
      '[class*="CandidateCard"]',
      '[class*="candidate-row"]',
      '[class*="card-container"]',
      'article[class*="card"]',
      'div[class*="result-card"]'
    ];

    let cardElements = [];
    for (const sel of cardSelectors) {
      const els = document.querySelectorAll(sel);
      if (els && els.length > 0) {
        cardElements = Array.from(els);
        break;
      }
    }

    // Fallback: search for candidate name links or profile links
    if (cardElements.length === 0) {
      const links = document.querySelectorAll('a[href*="/profile/"], a[href*="/candidates/"], a[href*="/talent/"], a[data-cy*="candidate"]');
      const parents = new Set();
      links.forEach(link => {
        let parent = link.closest('article') || link.closest('dhi-search-card') || link.closest('div[class*="card"]') || link.parentElement?.parentElement?.parentElement;
        if (parent && !parents.has(parent) && !parent.closest('#smarthire-copilot-drawer')) {
          parents.add(parent);
          cardElements.push(parent);
        }
      });
    }

    const excludedChromePhones = getExcludedChromePhoneDigits();
    console.log(`[SmartHire Copilot] Found ${cardElements.length} candidate cards on Dice search results`);

    for (let index = 0; index < cardElements.length; index++) {
      const card = cardElements[index];
      try {
        const cardText = getCleanVisibleText(card);
        if (/remaining\s+views\s*:|keyword\s*:\s*(?:["'(])|apply\s+filters\s*$/i.test(cardText) && cardText.length > 1500) {
          continue;
        }

        // Candidate Name
        const nameEl = card.querySelector('[data-cy="candidate-name"], [data-cy="search-result-candidate-name"], a[href*="/profile/"], a[data-cy*="name"], h3, h4, h5, [class*="candidate-name"], [class*="name"]');
        let name = nameEl ? utils.cleanText(nameEl.innerText || nameEl.textContent) : '';
        name = name.replace(/^[\s\S]*?(?:Candidate|Profile|Name:)?\s*/i, '').trim();
        if (name.includes('\n')) name = name.split('\n')[0].trim();
        if (!name || name.length < 2 || name.toLowerCase().includes('dice') || name.toLowerCase() === 'view profile') continue;

        // Title / Designation
        const titleEl = card.querySelector('[data-cy="candidate-title"], [data-cy="search-result-candidate-title"], [class*="title"], [class*="designation"], p[class*="role"]');
        let title = titleEl ? utils.cleanText(titleEl.innerText || titleEl.textContent) : 'Software Professional';
        if (title.toLowerCase() === name.toLowerCase()) {
          const pEls = card.querySelectorAll('p, span');
          for (const p of pEls) {
            const txt = utils.cleanText(p.innerText || p.textContent);
            if (txt && txt !== name && txt.length > 3 && !txt.includes('$') && !txt.includes('Updated')) {
              title = txt;
              break;
            }
          }
        }

        // Contact details
        let emailEl = card.querySelector('a[href^="mailto:"]');
        let phoneEl = card.querySelector('a[href^="tel:"]');
        let email = emailEl ? emailEl.href.replace(/^mailto:/i, '').split('?')[0].trim().toLowerCase() : null;
        if (email && (email.includes('coolsofttech') || email.includes('smarthireus') || email.endsWith('@dice.com'))) {
          email = null;
        }
        let phone = phoneEl ? pickFirstValidPhone(phoneEl.href.replace(/^tel:/i, ''), excludedChromePhones) : '';

        if ((!email || isDiceRelayEmail(email)) && window.SmartHireUtils && typeof window.SmartHireUtils.extractCandidateEmail === 'function') {
          const cardEmail = window.SmartHireUtils.extractCandidateEmail(cardText);
          if (cardEmail && (!email || !isDiceRelayEmail(cardEmail))) email = cardEmail;
        } else if (!email) {
          const emails = extractValidDiceCandidateEmails(cardText);
          if (emails.length > 0) email = emails[0];
        }

        if (!phone) {
          phone = pickFirstValidPhone(cardText, excludedChromePhones);
        }
        if (phone) phone = formatUsPhone(phone) || phone;

        // Location
        const locEl = card.querySelector('[data-cy="candidate-location"], [data-cy="search-result-location"], [class*="location"]');
        let location = '';
        if (locEl) {
          location = (window.SmartHireUtils && typeof window.SmartHireUtils.extractLocation === 'function')
            ? window.SmartHireUtils.extractLocation(locEl.innerText || '')
            : utils.cleanText(locEl.innerText || '');
        }
        if (!location || location === 'United States') {
          location = (window.SmartHireUtils && typeof window.SmartHireUtils.extractLocation === 'function')
            ? window.SmartHireUtils.extractLocation(cardText)
            : extractLocationFromText(cardText);
        }

        // Experience
        const expEl = card.querySelector('[data-cy="candidate-experience"], [class*="experience"]');
        let experience = expEl ? utils.cleanText(expEl.innerText) : utils.extractExperience(cardText) || '6+ Years';

        // Skills
        const skills = [];
        const skillEls = card.querySelectorAll('[data-cy="candidate-skill"], [data-cy="search-result-skill"], [class*="badge"], [class*="chip"], [class*="skill"], [class*="tag"]');
        skillEls.forEach(el => {
          let s = utils.cleanText(el.innerText);
          s = s.replace(/\s*\d+\s*(?:yrs?|years?).*$/i, '').trim();
          if (s && s.length > 1 && s.length < 35 && !skills.includes(s) && !s.includes('Years')) {
            skills.push(s);
          }
        });

        // Work Auth / Visa
        let visaStatus = 'Authorized to Work in US';
        if (/US Citizen|U\.S\. Citizen/i.test(cardText)) visaStatus = 'US Citizen';
        else if (/Green Card|Permanent Resident/i.test(cardText)) visaStatus = 'Green Card';
        else if (/Canadian Citizen/i.test(cardText)) visaStatus = 'Canadian Citizen';
        else if (/H-?1B/i.test(cardText)) visaStatus = 'H-1B';
        else if (/EAD/i.test(cardText)) visaStatus = 'EAD';

        // Profile URL
        const linkEl = card.querySelector('a[href*="/profile/"], a[data-cy*="name"]') || card.querySelector('a');
        let profileUrl = linkEl ? linkEl.href : window.location.href;

        let updated = 'Active on Dice';
        const candidateFullText = window.cleanDiceResumeText(cardText);

        const candidateObj = {
          id: `dice-${index}-${Date.now().toString().slice(-4)}`,
          name,
          title: title.slice(0, 80),
          email: email || '',
          phone: phone || '',
          location: location || 'United States',
          experience,
          skills: skills.slice(0, 15),
          source: 'Dice',
          visaStatus,
          recency: updated,
          profileUrl,
          notes: `${updated} · Work Auth: ${visaStatus}. Sourced from Dice Talent Search.`,
          resumeText: candidateFullText,
          summary: candidateFullText.slice(0, 5000),
          resumeSourceType: 'SEARCH_CARD_SNIPPET'
        };

        if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.verifyAndClassifyResume === 'function') {
          const v = window.SmartHireMatchingEngine.verifyAndClassifyResume(candidateObj);
          candidateObj.extractionStatus = v.status;
          candidateObj.sourceSectionsFound = v.sourceSectionsFound;
          candidateObj.isTruncated = v.isTruncated;
          candidateObj.extractedLength = v.extractedLength;
          candidateObj.missingExpectedSections = v.missingExpectedSections;
          candidateObj.extractionWarnings = v.warnings;
          candidateObj.isProvisional = v.isProvisional;
        } else {
          candidateObj.extractionStatus = 'PARTIAL_RESUME_EXTRACTED';
          candidateObj.extractedLength = candidateFullText.length;
          candidateObj.isProvisional = true;
        }

        candidates.push(candidateObj);

        if (typeof onProgress === 'function') {
          onProgress(`Extracted ${candidates.length} of ${cardElements.length}: ${name}`);
        }
      } catch (err) {
        console.warn('[SmartHire Copilot] Error parsing Dice candidate card:', err);
      }
    }

    // Helper: Location extractor
    function extractLocationFromText(text) {
      if (!text) return '';
      const locMatch = text.match(/\b([A-Z][a-zA-Z\s.-]+),\s*([A-Z]{2})\b/);
      if (locMatch) {
        return `${locMatch[1].trim()}, ${locMatch[2].trim()}`;
      }
      if (text.toLowerCase().includes('remote')) return 'Remote';
      return '';
    }

    // Deduplicate by name
    const unique = [];
    const seen = new Set();
    for (const c of candidates) {
      const key = c.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(c);
      }
    }

    return unique;
  };

  window.smartHireScrapeCandidatesAsync = window.smartHireScrapeCandidates;

  // Collect all individual Dice profile page links + card fallbacks on the current search results page
  window.collectDiceProfileTargets = async function() {
    const blockReason = detectDiceGateOrBlock();
    if (blockReason) {
      return { success: false, blocked: true, error: blockReason, targets: [] };
    }

    const isSingleProfile = window.location.pathname.includes('/profile/') || window.location.pathname.includes('/candidates/');
    if (isSingleProfile) {
      return {
        success: false,
        isSingleProfile: true,
        error: 'You are on a single candidate profile page. Open the Dice TalentSearch results list tab to auto-extract all profiles, or use "1-Click Scrape Current Page" for this profile.',
        targets: []
      };
    }

    // Reuse card scraper for reliable fallback metadata if any individual page fails to load
    let cardCandidates = [];
    try {
      cardCandidates = await window.smartHireScrapeCandidates();
    } catch (e) {
      console.warn('[SmartHire Copilot] Fallback card pre-scrape failed:', e);
    }

    const targetMap = new Map();
    const isValidProfileHref = (href) => {
      if (!href) return false;
      try {
        const u = new URL(href, window.location.origin);
        return u.hostname.includes('dice.com') && (u.pathname.includes('/profile/') || u.pathname.includes('/candidates/'));
      } catch (_) {
        return false;
      }
    };

    cardCandidates.forEach((cand) => {
      if (!cand || !isValidProfileHref(cand.profileUrl)) return;
      const key = extractDiceProfileKey(cand.profileUrl);
      if (!key || targetMap.has(key)) return;
      targetMap.set(key, {
        key,
        profileUrl: cand.profileUrl,
        name: cand.name || 'Candidate',
        fallbackCandidate: cand
      });
    });

    // Also scan raw anchors in case Dice changed card container selectors
    const anchors = Array.from(document.querySelectorAll('a[href*="/profile/"], a[href*="/candidates/"]')).filter(el => {
      if (el.closest('#smarthire-copilot-drawer') || el.closest('#smarthire-dossier-overlay') || el.closest('header') || el.closest('nav')) return false;
      return isValidProfileHref(el.href);
    });

    anchors.forEach((a) => {
      const key = extractDiceProfileKey(a.href);
      if (!key || targetMap.has(key)) return;
      let label = utils.cleanText(a.innerText || a.textContent || '');
      if (label.includes('\n')) label = label.split('\n')[0].trim();
      if (!label || label.toLowerCase() === 'view profile' || label.length < 2) {
        label = 'Candidate';
      }
      targetMap.set(key, {
        key,
        profileUrl: a.href,
        name: label,
        fallbackCandidate: {
          id: `dice-prof-${key.slice(0, 16)}`,
          name: label,
          title: 'Software Professional',
          email: '',
          phone: '',
          location: 'United States',
          experience: '',
          skills: [],
          source: 'Dice',
          visaStatus: 'Authorized to Work in US',
          profileUrl: a.href,
          resumeText: '',
          summary: '',
          resumeSourceType: 'SEARCH_CARD_SNIPPET',
          extractionStatus: 'PROFILE_ONLY',
          isProvisional: true
        }
      });
    });

    const targets = Array.from(targetMap.values());
    if (targets.length === 0) {
      return {
        success: false,
        error: 'No Dice candidate profile links found on this page. Ensure TalentSearch results are loaded.',
        targets: []
      };
    }

    return {
      success: true,
      targets,
      total: targets.length,
      sourceUrl: window.location.href
    };
  };

  window.waitForDiceProfileReady = waitForDiceProfileReady;

  // Extract clean text from open Dice candidate viewer or profile page using LIVE .innerText (NEVER detached cloneNode!)
  window.extractCleanDiceResumeText = function() {
    const parts = [];

    // 1. Dedicated Resume viewer / PDF text layer if present
    const viewerContainers = Array.from(document.querySelectorAll(
      'dhi-candidate-resume-viewer, [data-cy*="resume-viewer"], [class*="resume-viewer" i], [class*="textLayer"], .pdf-viewer, #resume-viewer'
    )).filter(el => !el.closest('#smarthire-copilot-drawer, #smarthire-dossier-overlay'));
    if (viewerContainers.length > 0) {
      const combined = viewerContainers.map(c => getLiveInnerText(c)).filter(Boolean).join('\n\n');
      if (combined.length > 200) parts.push(combined);
    }

    // 2. Accessible same-origin resume iframe if Dice renders uploaded resume inside an iframe
    try {
      document.querySelectorAll('iframe').forEach((ifr) => {
        if (ifr.closest('#smarthire-copilot-drawer, #smarthire-dossier-overlay')) return;
        const src = (ifr.getAttribute('src') || '').toLowerCase();
        if (src.includes('captcha') || src.includes('recaptcha') || src.includes('hcaptcha') || src.includes('doubleclick')) return;
        try {
          const doc = ifr.contentDocument || ifr.contentWindow?.document;
          const itxt = doc?.body ? (doc.body.innerText || '').trim() : '';
          if (itxt.length > 200) parts.push(itxt);
        } catch (_) {}
      });
    } catch (_) {}

    // 3. Candidate detail drawer (NOT generic <aside> nav sidebar)
    const diceDrawer = Array.from(document.querySelectorAll(
      '[data-cy*="candidate-detail"], [class*="candidate-detail" i], [class*="profile-drawer" i]'
    )).find(el => !el.closest('#smarthire-copilot-drawer, #smarthire-dossier-overlay, header, nav, footer, aside'));
    if (diceDrawer) {
      const t = getLiveInnerText(diceDrawer);
      if (t.length > 250) parts.push(t);
    }

    // 4. Primary live container (<main> via safe Messaging-free walk, else document.body children)
    const mainEl = document.querySelector('main, [role="main"]');
    const mainText = mainEl ? getCleanVisibleText(mainEl, { forceWalk: true }) : '';
    if (mainText.length > 350) {
      parts.push(mainText);
    } else if (document.body) {
      const directChunks = [];
      Array.from(document.body.children || []).forEach(child => {
        if (isExcludedChromeEl(child)) return;
        const ct = getCleanVisibleText(child, { forceWalk: true });
        if (ct && ct.length > 10) directChunks.push(ct);
      });
      const joined = directChunks.join('\n\n').trim();
      parts.push(joined.length > 200 ? joined : getCleanVisibleText(document.body, { forceWalk: true }));
    }

    const combined = parts.filter(Boolean).join('\n\n');
    return window.cleanDiceResumeText(combined);
  };

  // Clean requisition location string for Dice Location combobox (e.g., "Nashville, TN | Hybrid" -> "Nashville, TN")
  function cleanDiceSearchLocation(rawLoc) {
    if (!rawLoc) return '';
    let s = String(rawLoc).split(/[|•\n]/)[0].trim();
    s = s.replace(/\s*\((?:hybrid|remote|on-?site|onsite)\)\s*/gi, ' ');
    s = s.replace(/\s*\b(?:hybrid|on-?site|onsite)\b\s*$/gi, '');
    s = s.replace(/,\s*US(?:A)?$/i, '').replace(/\s+/g, ' ').trim();
    if (!s || /^(?:united states|us|usa|n\/a|tbd|anywhere)$/i.test(s)) return '';
    return s;
  }

  function buildFreshnessPatterns(days) {
    const d = Number(days);
    if (!d || d <= 0) return [];
    if (d <= 1) return [/\b(?:1\s*day|24\s*hours?|today|past\s*day|last\s*day)\b/i];
    if (d <= 7) return [/\b(?:7\s*days?|1\s*week|past\s*week|last\s*week)\b/i];
    if (d <= 14) return [/\b(?:14\s*days?|2\s*weeks?|15\s*days?)\b/i];
    if (d <= 30) return [/\b(?:30\s*days?|1\s*month|past\s*month|last\s*month)\b/i];
    if (d <= 90) return [/\b(?:90\s*days?|3\s*months?)\b/i];
    return [new RegExp(`\\b${d}\\s*days?\\b`, 'i')];
  }

  async function selectDiceResumeUpdatedDays(days) {
    const targetDays = Number(days);
    if (!targetDays || targetDays <= 0) return false;
    const patterns = buildFreshnessPatterns(targetDays);
    if (patterns.length === 0) return false;

    const matchOption = (txt) => {
      const clean = String(txt || '').replace(/\s+/g, ' ').trim();
      return patterns.some(re => re.test(clean));
    };

    const findFreshnessControl = () => {
      // Check native <select>, React Aria combobox/button, or labeled input outside SmartHire drawer
      const all = Array.from(document.querySelectorAll('select, button, [role="combobox"], input[type="number"], input[type="text"]')).filter(el => {
        if (el.closest && el.closest('#smarthire-copilot-drawer, #smarthire-dossier-overlay, #smarthire-composer-overlay, #smarthire-bulk-overlay')) return false;
        if (el.getAttribute && (el.getAttribute('aria-label') || '').toLowerCase().includes('messages')) return false;
        if (el.name === 'keyword' || el.id === 'talent-search-search-filter-pending-location-input') return false;
        return true;
      });
      for (const el of all) {
        const labelTxt = (
          el.getAttribute?.('aria-label') || ''
        ) + ' ' + (
          el.name || ''
        ) + ' ' + (
          el.id || ''
        ) + ' ' + (
          el.labels?.[0]?.innerText || ''
        ) + ' ' + (
          el.closest?.('div')?.previousElementSibling?.innerText || ''
        );
        if (/last\s*updated|resume\s*updated|last\s*active|last\s*modified|updated\s*within|freshness|recency|days\s*since/i.test(labelTxt)) {
          return el;
        }
      }
      return null;
    };

    let ctrl = findFreshnessControl();

    // Expand "+ Advanced Search Fields Toggle" if freshness filter is hidden inside Advanced Search
    if (!ctrl) {
      const advBtn = Array.from(document.querySelectorAll('button, [role="button"]')).find(el => {
        if (el.closest && el.closest('#smarthire-copilot-drawer')) return false;
        const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
        return /advanced\s*search/i.test(txt);
      });
      if (advBtn) {
        const expanded = advBtn.getAttribute && advBtn.getAttribute('aria-expanded') === 'true';
        if (!expanded) {
          advBtn.click();
          const waitStart = Date.now();
          while (Date.now() - waitStart < 1000) {
            await sleep(150);
            ctrl = findFreshnessControl();
            if (ctrl) break;
          }
        }
      }
    }

    if (!ctrl) return false;

    const tag = (ctrl.tagName || '').toUpperCase();
    if (tag === 'SELECT') {
      const opt = Array.from(ctrl.options || []).find(o => matchOption(o.text) || matchOption(o.value) || String(o.value) === String(targetDays));
      if (opt) {
        ctrl.value = opt.value;
        ctrl.dispatchEvent(new Event('input', { bubbles: true }));
        ctrl.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
      return false;
    }

    if (tag === 'INPUT') {
      if (ctrl.type === 'number' || /days/i.test(ctrl.placeholder || ctrl.name || '')) {
        utils.setNativeValue(ctrl, String(targetDays));
        return true;
      }
    }

    // React Aria button / combobox dropdown
    ctrl.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    ctrl.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    ctrl.click();
    const pollStart = Date.now();
    while (Date.now() - pollStart < 1000) {
      await sleep(120);
      const opts = Array.from(document.querySelectorAll('[role="listbox"] [role="option"], [role="menu"] [role="menuitem"], [role="option"]')).filter(
        el => !el.closest || !el.closest('#smarthire-copilot-drawer')
      );
      const hit = opts.find(o => matchOption(o.innerText || o.textContent));
      if (hit) {
        hit.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        hit.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
        hit.click();
        await sleep(150);
        return true;
      }
    }
    return false;
  }

  // 1-Click Search Auto-Fill for Dice TalentSearch (/employers/talent-search/search)
  window.smartHireAutoFillSearch = async function(param1, param2) {
    const utilsObj = window.SmartHireUtils || utils;
    let query = '';
    let location = '';
    let maxAgeDays = 30;

    if (param1 && typeof param1 === 'object') {
      let rawTitle = param1.title || '';
      let cleanTitle = rawTitle;
      if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.cleanJobTitleForSearch === 'function') {
        cleanTitle = window.SmartHireMatchingEngine.cleanJobTitleForSearch(rawTitle);
      }
      query = param1.skillsQuery || param1.query || cleanTitle || '';
      location = param1.location || '';
      if (typeof param1.maxAgeDays === 'number') maxAgeDays = param1.maxAgeDays;
      else if (typeof param1.resumeUpdatedDays === 'number') maxAgeDays = param1.resumeUpdatedDays;
    } else {
      query = param1 || '';
      location = param2 || '';
    }

    const cleanLoc = cleanDiceSearchLocation(location);
    console.log('[SmartHire Copilot] Auto-filling Dice search v5.1.4:', { query, location: cleanLoc, maxAgeDays });

    const notExtensionOrMsg = (el) => {
      if (!el) return false;
      if (el.closest && el.closest('#smarthire-copilot-drawer, #smarthire-dossier-overlay, #smarthire-composer-overlay, #smarthire-bulk-overlay')) return false;
      const aria = (el.getAttribute && el.getAttribute('aria-label') || '').toLowerCase();
      if (aria.includes('messages')) return false;
      return true;
    };

    // 1. Locate Keyword / Boolean Search input (exact Dice selector: input[name="keyword"])
    const querySelectors = [
      'input[name="keyword"]',
      'input[placeholder*="Boolean" i]',
      'input[placeholder*="Software Engineer OR" i]',
      '#typeaheadInput',
      'input[data-cy="search-input"]',
      'input[placeholder*="Title, skill" i]',
      'input[placeholder*="Job title, skill" i]',
      'input[name="q"]',
      '#keywords'
    ];
    let queryInput = null;
    for (const sel of querySelectors) {
      const el = Array.from(document.querySelectorAll(sel)).find(notExtensionOrMsg);
      if (el) { queryInput = el; break; }
    }

    // 2. Locate Location combobox (exact Dice selector: #talent-search-search-filter-pending-location-input)
    const locSelectors = [
      '#talent-search-search-filter-pending-location-input',
      'input[name="pendingLocation.original"]',
      'input[aria-label="Location" i]',
      'input[placeholder*="City, State or Remote" i]',
      '#google-location-search',
      'input[data-cy="location-input"]',
      'input[placeholder*="Location" i]',
      'input[name="location"]',
      '#location'
    ];
    let locInput = null;
    for (const sel of locSelectors) {
      const el = Array.from(document.querySelectorAll(sel)).find(notExtensionOrMsg);
      if (el) { locInput = el; break; }
    }

    const filledParts = [];
    if (queryInput && query) {
      queryInput.focus();
      utilsObj.setNativeValue(queryInput, query);
      filledParts.push('Boolean');
      await sleep(120);
      queryInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    }

    if (locInput && cleanLoc) {
      const US_STATE_NAMES = {
        al:'alabama',ak:'alaska',az:'arizona',ar:'arkansas',ca:'california',co:'colorado',ct:'connecticut',
        de:'delaware',fl:'florida',ga:'georgia',hi:'hawaii',id:'idaho',il:'illinois',in:'indiana',ia:'iowa',
        ks:'kansas',ky:'kentucky',la:'louisiana',me:'maine',md:'maryland',ma:'massachusetts',mi:'michigan',
        mn:'minnesota',ms:'mississippi',mo:'missouri',mt:'montana',ne:'nebraska',nv:'nevada',nh:'new hampshire',
        nj:'new jersey',nm:'new mexico',ny:'new york',nc:'north carolina',nd:'north dakota',oh:'ohio',
        ok:'oklahoma',or:'oregon',pa:'pennsylvania',ri:'rhode island',sc:'south carolina',sd:'south dakota',
        tn:'tennessee',tx:'texas',ut:'utah',vt:'vermont',va:'virginia',wa:'washington',wv:'west virginia',
        wi:'wisconsin',wy:'wyoming',dc:'district of columbia'
      };
      const locParts = cleanLoc.split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
      const locCity = locParts[0] || '';
      const locState = (locParts[1] || '').replace(/[^a-z\s]/g, '').trim();
      const locStateName = US_STATE_NAMES[locState] || (locState.length > 2 ? locState : '');

      const matchesTargetLoc = (optText) => {
        const low = String(optText || '').toLowerCase();
        if (!low) return false;
        if (locCity === 'remote') return /\bremote\b/.test(low);
        if (!locCity || !low.includes(locCity)) return false;
        if (locState) {
          const stateCodeRe = new RegExp(`\\b${locState}\\b`);
          return stateCodeRe.test(low) || (!!locStateName && low.includes(locStateName));
        }
        return true;
      };

      // Clear any stale non-matching location Criteria chip (e.g. "Atlanta, GA, USA (50 miles)")
      const allBtns = Array.from(document.querySelectorAll('button, [role="button"]')).filter(notExtensionOrMsg);
      for (const b of allBtns) {
        const aria = (b.getAttribute && b.getAttribute('aria-label') || '').toLowerCase();
        const bTxt = (b.innerText || b.textContent || '').trim();
        const isRemoveBtn = /remove|delete|close/i.test(aria) || /^[×x✕]$/i.test(bTxt);
        if (!isRemoveBtn) continue;
        const chip = b.closest ? b.closest('span, div, li') : null;
        if (!chip) continue;
        const chipTxt = (chip.innerText || chip.textContent || '').replace(/\s+/g, ' ').trim();
        if (!chipTxt || chipTxt.length > 70) continue;
        if (/^(keyword|email|exclude\s*3rd|third\s*party|relocate|work\s*auth|updated|active)/i.test(chipTxt)) continue;
        const looksLikeLocChip = /\(\d+\s*miles?\)/i.test(chipTxt) || /,\s*[A-Z]{2},\s*USA\b/i.test(chipTxt);
        if (looksLikeLocChip && !matchesTargetLoc(chipTxt)) {
          b.click();
          await sleep(120);
        }
      }

      locInput.focus();
      utilsObj.setNativeValue(locInput, '');
      await sleep(80);
      utilsObj.setNativeValue(locInput, cleanLoc);

      // Strictly scope to Location's own listbox via aria-controls when available,
      // and NEVER fall back to options[0] (prevents clicking default "Atlanta, GA, USA"!)
      let locMatched = false;
      const locWaitStart = Date.now();
      while (Date.now() - locWaitStart < 2800) {
        await sleep(150);
        const lbId = locInput.getAttribute && locInput.getAttribute('aria-controls');
        let options = [];
        if (lbId) {
          const lb = document.getElementById ? document.getElementById(lbId) : null;
          if (lb && lb.querySelectorAll) {
            options = Array.from(lb.querySelectorAll('[role="option"]')).filter(notExtensionOrMsg);
          }
        }
        if (options.length === 0) {
          options = Array.from(document.querySelectorAll('[role="listbox"] [role="option"]')).filter(notExtensionOrMsg);
        }
        const match = options.find(o => matchesTargetLoc(o.innerText || o.textContent));
        if (match) {
          match.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
          match.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
          match.click();
          await sleep(180);
          locMatched = true;
          break;
        }
      }
      filledParts.push(locMatched ? `Location (${cleanLoc})` : `Location (${cleanLoc} typed — verify chip)`);
    }

    // 3. Set Resume Last Updated freshness filter (default: 30 days)
    if (maxAgeDays > 0) {
      const freshnessApplied = await selectDiceResumeUpdatedDays(maxAgeDays);
      if (freshnessApplied) {
        filledParts.push(`Updated ≤${maxAgeDays}d`);
      } else {
        filledParts.push(`Updated ${maxAgeDays}d (select in +Advanced Search if not visible)`);
      }
    }

    // 4. Locate Dice Submit Search button (avoid Search messages & SmartHire buttons!)
    const searchBtn = Array.from(document.querySelectorAll('button[type="submit"], button[aria-label="Search" i], button[data-cy="search-button"]')).find(b => {
      if (!notExtensionOrMsg(b)) return false;
      const t = (b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const a = (b.getAttribute && b.getAttribute('aria-label') || '').toLowerCase();
      if (a.includes('messages') || a.includes('clear') || a.includes('new search') || t.includes('advanced') || t.includes('clear')) return false;
      return t === 'search' || a === 'search' || b.getAttribute('data-cy') === 'search-button';
    });

    if (filledParts.length > 0 && searchBtn) {
      setTimeout(() => {
        searchBtn.click();
      }, 250);
      return `Filled ${filledParts.join(', ')} and triggered Dice search!`;
    } else if (filledParts.length > 0 && queryInput) {
      queryInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
      return `Filled ${filledParts.join(', ')} and dispatched Enter!`;
    } else {
      const encodedQ = encodeURIComponent(query);
      const encodedL = encodeURIComponent(cleanLoc);
      window.location.href = `https://www.dice.com/employers/talent-search/search?q=${encodedQ}&location=${encodedL}`;
      return 'Navigating to Dice TalentSearch with Boolean query.';
    }
  };
})();
