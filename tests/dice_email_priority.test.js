import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const extDir = path.resolve(__dirname, '../smarthire-extension');
const matchingEngineCode = fs.readFileSync(path.join(extDir, 'matching_engine.js'), 'utf8');
const contentCommonCode = fs.readFileSync(path.join(extDir, 'content_common.js'), 'utf8');
const contentDiceCode = fs.readFileSync(path.join(extDir, 'content_dice.js'), 'utf8');
const backgroundCode = fs.readFileSync(path.join(extDir, 'background.js'), 'utf8');

let passed = 0;
let total = 0;

async function runTest(name, fn) {
  total += 1;
  try {
    await fn();
    passed += 1;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    console.error(`  FAIL: ${name}`);
    console.error(`    ${err.message}`);
  }
}

function loadMatchingEngine() {
  const ctx = { console, Math, Date, RegExp, Array, Object, Set, Map, JSON, String, Number, Boolean, parseInt, parseFloat, isNaN, isFinite };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(matchingEngineCode, ctx, { filename: 'matching_engine.js' });
  return ctx.SmartHireMatchingEngine;
}

function loadContentCommon() {
  const ctx = {
    console, Math, Date, RegExp, Array, Object, Set, Map, JSON, String, Number, Boolean, parseInt, parseFloat, isNaN, isFinite,
    document: { body: { innerText: '', querySelectorAll: () => [] }, querySelector: () => null, querySelectorAll: () => [], title: '' },
    location: { href: 'https://www.dice.com/employer/talent-search/profile/abc', hostname: 'www.dice.com', pathname: '/employer/talent-search/profile/abc', origin: 'https://www.dice.com' },
    chrome: { runtime: { onMessage: { addListener: () => {} } } }
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(contentCommonCode, ctx, { filename: 'content_common.js' });
  return ctx.SmartHireUtils;
}

function makeElement({ tagName = 'DIV', innerText = '', href = '', value = '', attrs = {}, children = [], shadowRoot = null, parentElement = null } = {}) {
  const effectiveChildren = (children && children.length > 0)
    ? children
    : (innerText ? [{ nodeType: 3, nodeValue: innerText }] : []);
  const el = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    innerText,
    textContent: innerText,
    href,
    value,
    isConnected: true,
    hidden: false,
    className: attrs.class || '',
    id: attrs.id || '',
    childNodes: effectiveChildren,
    children,
    shadowRoot,
    parentElement,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    getRootNode: () => ({ host: null }),
    closest: (sel) => {
      if (!sel) return null;
      const parts = sel.split(',').map(s => s.trim().toLowerCase());
      let cur = el;
      while (cur && cur.nodeType === 1) {
        for (const p of parts) {
          if (p === cur.tagName.toLowerCase()) return cur;
          if (p.startsWith('#') && cur.id && cur.id.toLowerCase() === p.slice(1)) return cur;
          if (p.includes('messaging') && (`${cur.id} ${cur.className}`.toLowerCase().includes('messaging'))) return cur;
          if (p.includes('card') && String(cur.className || '').toLowerCase().includes('card')) return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    dispatchEvent: () => true,
    click: () => {},
    getBoundingClientRect: () => ({ width: 200, height: 40, left: 100, top: 100 })
  };
  children.forEach(c => { if (c && typeof c === 'object') c.parentElement = el; });
  return el;
}

function loadContentDice({
  mailtoLinks = [],
  telLinks = [],
  contactSection = null,
  bodyText = '',
  bodyChildren = [],
  resumeText = '',
  asideEl = null,
  headerEl = null,
  messagingEl = null,
  emailButton = null,
  phoneButton = null,
  resumeTab = null,
  onResumeTabClick = null,
  modalEmails = [],
  modalPhones = [],
  inlinePhoneAfterClick = '',
  inlineEmailAfterClick = '',
  extraAttrEls = []
} = {}) {
  const allDialogs = [];
  const docBody = makeElement({
    tagName: 'BODY',
    innerText: bodyText,
    children: bodyChildren.length ? bodyChildren : [asideEl, headerEl, messagingEl].filter(Boolean)
  });
  const doc = {
    body: docBody,
    documentElement: makeElement({ tagName: 'HTML', innerText: bodyText }),
    title: 'Dice Profile',
    dispatchEvent: () => true,
    querySelector: (sel) => {
      if (sel.includes('main')) {
        const realMain = bodyChildren.find(c => c && c.tagName === 'MAIN');
        if (realMain) return realMain;
        if (bodyChildren.length > 0) return null;
        if (resumeText) return makeElement({ tagName: 'MAIN', innerText: resumeText });
      }
      if (sel.includes('h1') && resumeText) return makeElement({ tagName: 'H1', innerText: 'Sivakumar Arkat' });
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === 'a[href^="mailto:"]') return mailtoLinks;
      if (sel === 'a[href^="tel:"]') return telLinks;
      if (sel.includes('data-clipboard-text')) return extraAttrEls;
      if (sel.includes('[class*="messaging" i]') && sel.includes('header')) {
        return [headerEl, asideEl, messagingEl].filter(Boolean);
      }
      if (sel.includes('[role="tab"]')) return resumeTab ? [resumeTab] : [];
      if (sel.includes('h2, h3, h4, strong, div, span') && contactSection) {
        const heading = makeElement({ tagName: 'H3', innerText: 'Contact', parentElement: contactSection });
        return [heading];
      }
      if (sel.includes('button, a, [role="button"]')) {
        const out = [];
        if (emailButton) out.push(emailButton);
        if (phoneButton) out.push(phoneButton);
        return out;
      }
      if (sel.includes('[role="dialog"]') && allDialogs.length > 0) return allDialogs;
      return [];
    }
  };
  if (emailButton) {
    emailButton.click = () => {
      if (modalEmails.length > 0) {
        allDialogs.push(makeElement({
          tagName: 'DIV',
          innerText: modalEmails.join('\n'),
          attrs: { role: 'dialog' }
        }));
      }
      if (inlineEmailAfterClick) {
        docBody.innerText = `${docBody.innerText}\n${inlineEmailAfterClick}`;
      }
    };
  }
  if (phoneButton) {
    phoneButton.click = () => {
      if (modalPhones.length > 0) {
        allDialogs.push(makeElement({
          tagName: 'DIV',
          innerText: modalPhones.join('\n'),
          attrs: { role: 'dialog' }
        }));
      }
      if (inlinePhoneAfterClick) {
        docBody.innerText = `${docBody.innerText}\n${inlinePhoneAfterClick}`;
      }
    };
  }
  if (resumeTab && onResumeTabClick) {
    resumeTab.click = () => onResumeTabClick({ docBody });
  }
  docBody.querySelectorAll = doc.querySelectorAll;
  const ctx = {
    console: { log: () => {}, warn: () => {}, error: () => {} },
    Math, Date, RegExp, Array, Object, Set, Map, JSON, String, Number, Boolean, parseInt, parseFloat, isNaN, isFinite,
    URL,
    setTimeout: (fn) => { fn(); return 1; },
    clearTimeout: () => {},
    KeyboardEvent: function(type, opts) { this.type = type; Object.assign(this, opts); },
    MouseEvent: function(type, opts) { this.type = type; Object.assign(this, opts); },
    Event: function(type, opts) { this.type = type; Object.assign(this, opts); },
    document: doc,
    location: { href: 'https://www.dice.com/employer/talent-search/profile/test-123', hostname: 'www.dice.com', pathname: '/employer/talent-search/profile/test-123', origin: 'https://www.dice.com' },
    chrome: { runtime: { onMessage: { addListener: () => {} } } },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible' })
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(contentCommonCode, ctx, { filename: 'content_common.js' });
  vm.runInNewContext(contentDiceCode, ctx, { filename: 'content_dice.js' });
  return ctx;
}

function loadBackgroundHelpers() {
  const ctx = {
    console: { log: () => {}, warn: () => {}, error: () => {} },
    Math, Date, RegExp, Array, Object, Set, Map, JSON, String, Number, Boolean, parseInt, parseFloat, isNaN, isFinite,
    setTimeout, clearTimeout,
    chrome: {
      runtime: { onInstalled: { addListener: () => {} }, onMessage: { addListener: () => {} } },
      storage: { local: { get: () => {}, set: () => {}, remove: () => {} } },
      tabs: { query: () => {}, create: () => {}, get: () => {}, remove: () => {}, sendMessage: () => {}, onUpdated: { addListener: () => {}, removeListener: () => {} } },
      windows: { create: () => {}, getLastFocused: async () => null },
      scripting: { executeScript: async () => {} },
      sidePanel: { setPanelBehavior: async () => {}, open: async () => {} }
    },
    fetch: async () => ({ json: async () => ({}) })
  };
  vm.runInNewContext(backgroundCode, ctx, { filename: 'background.js' });
  return { mergeCandidateWithFallback: ctx.mergeCandidateWithFallback };
}

(async () => {
  console.log('\nRunning Dice Email Priority Regression Tests...\n');

  const engine = loadMatchingEngine();
  const utils = loadContentCommon();
  const { mergeCandidateWithFallback } = loadBackgroundHelpers();

  await runTest('matching_engine: personal Gmail beats Dice relay appearing earlier in header', () => {
    const text = `
      Contact: wpt-arb-cgk@mail.dice.com
      Sivakumar Arkat
      Sr Salesforce Developer
      Email: sivakumar.arkat@gmail.com
      Phone: (913) 265-2618
    `;
    assert.strictEqual(engine.extractCandidateEmail(text), 'sivakumar.arkat@gmail.com');
  });

  await runTest('matching_engine: custom personal domain beats Dice relay appearing earlier', () => {
    const text = `
      Contact: wpt-arb-cgk@mail.dice.com
      Sivakumar Arkat
      Email: sivakumar@itamerica.com
    `;
    assert.strictEqual(engine.extractCandidateEmail(text), 'sivakumar@itamerica.com');
  });

  await runTest('matching_engine: scans past 3000 chars when header only has Dice relay email', () => {
    const text = `Contact: wpt-arb-cgk@mail.dice.com\n${'Experience details line.\n'.repeat(160)}Direct Email: sivakumar.arkat@gmail.com\n`;
    assert.ok(text.length > 3500);
    assert.strictEqual(engine.extractCandidateEmail(text), 'sivakumar.arkat@gmail.com');
  });

  await runTest('matching_engine: keeps Dice relay email when no personal/direct email exists', () => {
    const text = `
      Candidate: Jane Doe
      Relay Contact: jane.doe.892@mail.dice.com
      Office Contact: recruiter@coolsoft.com
    `;
    assert.strictEqual(engine.extractCandidateEmail(text), 'jane.doe.892@mail.dice.com');
  });

  await runTest('content_common: personal Gmail beats Dice relay appearing earlier', () => {
    const text = `
      Contact: wpt-arb-cgk@mail.dice.com
      Sivakumar Arkat
      Email: sivakumar.arkat@gmail.com
    `;
    assert.strictEqual(utils.extractCandidateEmail(text), 'sivakumar.arkat@gmail.com');
  });

  await runTest('content_common: custom domain email beats Dice relay appearing earlier', () => {
    const text = `
      Contact: wpt-arb-cgk@mail.dice.com
      Direct: sivakumar@arkat.io
    `;
    assert.strictEqual(utils.extractCandidateEmail(text), 'sivakumar@arkat.io');
  });

  await runTest('content_common: scans past 3000 chars when header only has Dice relay email', () => {
    const text = `Contact: wpt-arb-cgk@mail.dice.com\n${'Salesforce Apex trigger work.\n'.repeat(150)}Personal: sivakumar.arkat@outlook.com\n`;
    assert.ok(text.length > 3500);
    assert.strictEqual(utils.extractCandidateEmail(text), 'sivakumar.arkat@outlook.com');
  });

  await runTest('content_common: keeps direct header custom email over reference Gmail past 3000 chars', () => {
    const text = `Sivakumar Arkat\nsivakumar@itamerica.com\n${'Project history.\n'.repeat(220)}Reference: manager@gmail.com\n`;
    assert.strictEqual(utils.extractCandidateEmail(text), 'sivakumar@itamerica.com');
  });

  await runTest('content_dice: extractDiceCandidateEmailAsync picks personal mailto over Dice relay in resume text', async () => {
    const relayText = 'Dice Profile Contact\nwpt-arb-cgk@mail.dice.com\nSr Salesforce Developer';
    const diceCtx = loadContentDice({
      bodyText: relayText,
      resumeText: relayText,
      mailtoLinks: [
        makeElement({ tagName: 'A', href: 'mailto:wpt-arb-cgk@mail.dice.com', innerText: 'Email' }),
        makeElement({ tagName: 'A', href: 'mailto:sivakumar.arkat@gmail.com', innerText: 'Personal Email' })
      ]
    });
    const picked = await diceCtx.extractDiceCandidateEmailAsync(relayText);
    assert.strictEqual(picked, 'sivakumar.arkat@gmail.com');
  });

  await runTest('content_dice: extractDiceCandidateEmailAsync prefers personal email over Dice relay inside text', async () => {
    const bothText = 'Contact Card: wpt-arb-cgk@mail.dice.com\nResume Body\nEmail: sivakumar.arkat@yahoo.com';
    const diceCtx = loadContentDice({ bodyText: bothText, resumeText: bothText });
    const picked = await diceCtx.extractDiceCandidateEmailAsync(bothText);
    assert.strictEqual(picked, 'sivakumar.arkat@yahoo.com');
  });

  await runTest('content_dice: extractDiceCandidateEmailAsync falls back to Dice relay only when no personal email exists', async () => {
    const btn = makeElement({ tagName: 'BUTTON', innerText: 'Email' });
    const diceCtx = loadContentDice({
      bodyText: 'Sivakumar Arkat\nSr Salesforce Developer',
      resumeText: 'Sivakumar Arkat\nSr Salesforce Developer',
      emailButton: btn,
      modalEmails: ['wpt-arb-cgk@mail.dice.com']
    });
    const picked = await diceCtx.extractDiceCandidateEmailAsync('Sivakumar Arkat\nSr Salesforce Developer');
    assert.strictEqual(picked, 'wpt-arb-cgk@mail.dice.com');
  });

  await runTest('background: mergeCandidateWithFallback upgrades Dice relay email to personal fallback email', () => {
    const merged = mergeCandidateWithFallback(
      { name: 'Sivakumar Arkat', email: 'wpt-arb-cgk@mail.dice.com', phone: '(913) 265-2618' },
      { name: 'Sivakumar Arkat', email: 'sivakumar.arkat@gmail.com', phone: '' }
    );
    assert.strictEqual(merged.email, 'sivakumar.arkat@gmail.com');
  });

  await runTest('content_dice: cleanDiceResumeText preserves email/phone on lines with Active Directory or Proactive', () => {
    const diceCtx = loadContentDice({});
    const raw = 'Proactive Salesforce Lead sivakumar.arkat@gmail.com (913) 265-2618\nActive Directory & SSO Admin';
    const cleaned = diceCtx.cleanDiceResumeText(raw);
    assert.ok(cleaned.includes('sivakumar.arkat@gmail.com'), `Email was stripped! Got: ${cleaned}`);
    assert.ok(cleaned.includes('(913) 265-2618'), `Phone was stripped! Got: ${cleaned}`);
  });

  await runTest('content_dice: phone and email inside candidate Contact <aside> are captured (NOT blacklisted)', async () => {
    const telLink = makeElement({ tagName: 'A', href: 'tel:+19132652618', innerText: '(913) 265-2618' });
    const mailtoLink = makeElement({ tagName: 'A', href: 'mailto:sivakumar.arkat@gmail.com', innerText: 'Email' });
    const asideEl = makeElement({
      tagName: 'ASIDE',
      innerText: 'Contact\nEmail: sivakumar.arkat@gmail.com\nPhone: (913) 265-2618',
      children: [mailtoLink, telLink]
    });
    const diceCtx = loadContentDice({
      asideEl,
      contactSection: asideEl,
      telLinks: [telLink],
      mailtoLinks: [mailtoLink],
      resumeText: 'Sivakumar Arkat\nSr Salesforce Developer\nSkills: Apex, LWC\nPhone: (913) 265-2618',
      bodyText: 'Sivakumar Arkat\nContact\nEmail: sivakumar.arkat@gmail.com\nPhone: (913) 265-2618'
    });
    const prof = await diceCtx.scrapeDiceProfilePage();
    assert.strictEqual(prof.email, 'sivakumar.arkat@gmail.com');
    assert.strictEqual(prof.phone, '(913) 265-2618');
  });

  await runTest('content_dice: Phone Number button inside <aside> reveals phone via inline DOM update', async () => {
    const phoneBtn = makeElement({ tagName: 'BUTTON', innerText: 'Show Phone Number' });
    const asideEl = makeElement({
      tagName: 'ASIDE',
      innerText: 'Contact\nMessage\nShow Phone Number',
      children: [phoneBtn]
    });
    const diceCtx = loadContentDice({
      asideEl,
      contactSection: asideEl,
      phoneButton: phoneBtn,
      resumeText: 'Sivakumar Arkat\nSr Salesforce Developer\nHighlights\nSkills: Apex',
      bodyText: 'Sivakumar Arkat\nContact\nShow Phone Number',
      inlinePhoneAfterClick: '(913) 265-2618'
    });
    const phone = await diceCtx.extractDiceCandidatePhoneAsync('Sivakumar Arkat\nSr Salesforce Developer');
    assert.strictEqual(phone, '(913) 265-2618');
  });

  await runTest('content_dice: phone regex handles en-dash (913) 265–2618 format', async () => {
    const diceCtx = loadContentDice({});
    const phone = await diceCtx.extractDiceCandidatePhoneAsync('Sivakumar Arkat\nPhone: (913) 265\u20132618');
    assert.strictEqual(phone, '(913) 265-2618');
  });

  await runTest('content_dice: messaging widget phone/email stay strictly excluded', async () => {
    const msgEl = makeElement({
      tagName: 'DIV',
      innerText: 'Messaging\nOther Person other@gmail.com (415) 888-9999',
      attrs: { class: 'dice-messaging-drawer' }
    });
    const diceCtx = loadContentDice({
      messagingEl: msgEl,
      resumeText: 'Sivakumar Arkat\nSr Salesforce Developer\nHighlights\nSkills: Apex',
      bodyText: 'Sivakumar Arkat\nSr Salesforce Developer'
    });
    const phone = await diceCtx.extractDiceCandidatePhoneAsync('Sivakumar Arkat\nOther Person (415) 888-9999');
    assert.strictEqual(phone, '');
  });

  await runTest('content_dice: email button View Email Address captures inline revealed personal email', async () => {
    const emailBtn = makeElement({ tagName: 'BUTTON', innerText: 'View Email Address' });
    const asideEl = makeElement({
      tagName: 'ASIDE',
      innerText: 'Contact\nView Email Address',
      children: [emailBtn]
    });
    const diceCtx = loadContentDice({
      asideEl,
      contactSection: asideEl,
      emailButton: emailBtn,
      resumeText: 'Sivakumar Arkat\nSr Salesforce Developer',
      bodyText: 'Sivakumar Arkat\nContact\nView Email Address',
      inlineEmailAfterClick: 'sivakumar.arkat@gmail.com'
    });
    const email = await diceCtx.extractDiceCandidateEmailAsync('Sivakumar Arkat\nSr Salesforce Developer');
    assert.strictEqual(email, 'sivakumar.arkat@gmail.com');
  });

  await runTest('content_dice: raw contact text recovers personal email even when sanitizer stripped line', async () => {
    const mainEl = makeElement({
      tagName: 'MAIN',
      innerText: 'Sivakumar Arkat\nLast updated 2 days ago sivakumar.arkat@gmail.com (913) 265-2618\nContact: wpt-arb-cgk@mail.dice.com'
    });
    const diceCtx = loadContentDice({
      bodyChildren: [mainEl],
      bodyText: mainEl.innerText,
      resumeText: mainEl.innerText
    });
    const prof = await diceCtx.scrapeDiceProfilePage();
    assert.strictEqual(prof.email, 'sivakumar.arkat@gmail.com');
    assert.strictEqual(prof.phone, '(913) 265-2618');
  });

  await runTest('content_dice: clicks inline Resume tab to recover email and phone hidden off Overview', async () => {
    const resumeTabEl = makeElement({ tagName: 'BUTTON', innerText: 'Resume', attrs: { role: 'tab', 'aria-selected': 'false' } });
    const mainEl = makeElement({
      tagName: 'MAIN',
      innerText: 'Sivakumar Arkat\nSr Salesforce Developer\nHighlights\nSkills: Apex, LWC'
    });
    const diceCtx = loadContentDice({
      bodyChildren: [mainEl, resumeTabEl],
      bodyText: mainEl.innerText,
      resumeText: mainEl.innerText,
      resumeTab: resumeTabEl,
      onResumeTabClick: ({ docBody }) => {
        const hydrated = 'Sivakumar Arkat\nEmail: sivakumar.arkat@gmail.com\nPhone: (913) 265-2618\n' + 'Experience bullet on Salesforce LWC and Apex.\n'.repeat(12);
        mainEl.innerText = hydrated;
        mainEl.textContent = hydrated;
        mainEl.childNodes = [{ nodeType: 3, nodeValue: hydrated }];
        docBody.innerText = hydrated;
      }
    });
    const prof = await diceCtx.scrapeDiceProfilePage();
    assert.strictEqual(prof.email, 'sivakumar.arkat@gmail.com');
    assert.strictEqual(prof.phone, '(913) 265-2618');
  });

  await runTest('content_dice (real Dice DOM): excludes UL.divide-y Messaging tray emails/phones and reads react-pdf textLayer first', async () => {
    const msgBtn1 = makeElement({
      tagName: 'BUTTON',
      innerText: 'Hi Robert,\n\nI noticed that you applied for this position on Dice. pankaj2@coolsofttech.com amatkins2@gmail.com',
      attrs: { id: 'react-aria2023813128-_r_1q_' }
    });
    const msgBtn2 = makeElement({
      tagName: 'BUTTON',
      innerText: "Hi Nitin,\n\nI'm Rachel, Account Manager at Pilot Technologies LLC. 609-722-6770 kdwebster1961@gmail.com",
      attrs: { id: 'react-aria2023813128-_r_1s_' }
    });
    const msgLi1 = makeElement({ tagName: 'LI', children: [msgBtn1] });
    const msgLi2 = makeElement({ tagName: 'LI', children: [msgBtn2] });
    const msgUl = makeElement({
      tagName: 'UL',
      attrs: { class: 'divide-y divide-stroke-subtle' },
      children: [msgLi1, msgLi2],
      innerText: msgBtn1.innerText + '\n' + msgBtn2.innerText
    });
    const pdfSpan = makeElement({
      tagName: 'SPAN',
      innerText: 'Rajes Ghosh\nSpring Arbor, MI 49283 | 517-499-3717 | rajes.ghosh@gmail.com | linkedin.com/in/rajesghosh\n' + 'Senior Technical Project Manager Agile experience.\n'.repeat(10)
    });
    const pdfTextLayer = makeElement({
      tagName: 'DIV',
      attrs: { class: 'react-pdf__Page__textContent textLayer' },
      children: [pdfSpan],
      innerText: pdfSpan.innerText
    });
    const mainEl = makeElement({
      tagName: 'MAIN',
      innerText: 'Rajes Ghosh\nAdd tag AddNote: Commas are restricted and will be\nSenior Technical Project Manager - Agile at Hcltech\n' + msgUl.innerText + '\n' + pdfTextLayer.innerText,
      children: [msgUl, pdfTextLayer]
    });
    const diceCtx = loadContentDice({
      bodyChildren: [mainEl],
      bodyText: mainEl.innerText,
      resumeText: mainEl.innerText
    });
    // Expose real querySelectorAll for react-pdf textLayer and UL.divide-y
    const origQsa = diceCtx.document.querySelectorAll;
    diceCtx.document.querySelectorAll = (sel) => {
      if (sel.includes('react-pdf__Page__textContent') || sel.includes('textLayer')) return [pdfTextLayer];
      if (sel.includes('divide-y')) return [msgUl];
      return origQsa(sel);
    };
    diceCtx.document.body.querySelectorAll = diceCtx.document.querySelectorAll;

    const prof = await diceCtx.scrapeDiceProfilePage();
    assert.strictEqual(prof.email, 'rajes.ghosh@gmail.com');
    assert.strictEqual(prof.phone, '(517) 499-3717');
    assert.ok(!/add\s*tag|addnote|commas are restricted/i.test(prof.title), `Bad title leaked: ${prof.title}`);

    // Now test Messaging tray strictly blocked even when PDF has NO contact info yet!
    const emptyCtx = loadContentDice({
      bodyChildren: [msgUl],
      bodyText: msgUl.innerText,
      resumeText: msgUl.innerText
    });
    const origEmptyQsa = emptyCtx.document.querySelectorAll;
    emptyCtx.document.querySelectorAll = (sel) => {
      if (sel.includes('divide-y')) return [msgUl];
      return origEmptyQsa(sel);
    };
    emptyCtx.document.body.querySelectorAll = emptyCtx.document.querySelectorAll;
    const rawFromMsgOnly = emptyCtx.extractRawDiceContactText();
    assert.ok(!rawFromMsgOnly.includes('amatkins2@gmail.com'), `Messaging email leaked into raw contact text: ${rawFromMsgOnly}`);
    assert.ok(!rawFromMsgOnly.includes('609-722-6770'), `Messaging phone leaked into raw contact text: ${rawFromMsgOnly}`);
  });

  await runTest('content_dice: rejects bare 11-digit epoch timestamp 17986418634 and toll-free 800/877 numbers', async () => {
    const diceCtx = loadContentDice({});
    assert.strictEqual(await diceCtx.extractDiceCandidatePhoneAsync('ID: 17986418634 Support: (800) 555-2345 Toll: 877-234-5678'), '');
    assert.strictEqual(await diceCtx.extractDiceCandidatePhoneAsync('ID: 17986418634 Phone: 517-499-3717'), '(517) 499-3717');
  });

  console.log(`\nResults: ${passed} / ${total} passed\n`);
  if (passed !== total) process.exit(1);
})();
