import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const extDir = path.resolve(__dirname, '../smarthire-extension');
const contentCommonCode = fs.readFileSync(path.join(extDir, 'content_common.js'), 'utf8');
const contentDiceCode = fs.readFileSync(path.join(extDir, 'content_dice.js'), 'utf8');

function makeInput({ id = '', name = '', placeholder = '', aria = '', type = 'text' } = {}) {
  const events = [];
  let val = '';
  const el = {
    nodeType: 1,
    tagName: 'INPUT',
    id,
    name,
    type,
    placeholder,
    focused: false,
    events,
    get value() { return val; },
    set value(v) { val = v; },
    getAttribute: (k) => (k === 'aria-label' ? aria : (k === 'role' ? 'combobox' : null)),
    closest: () => null,
    focus: () => { el.focused = true; },
    dispatchEvent: (ev) => { events.push(ev.type + (ev.key ? `:${ev.key}` : '')); return true; }
  };
  return el;
}

(async () => {
  let passed = 0;
  const run = async (name, fn) => {
    try {
      await fn();
      passed += 1;
      console.log(`  PASS: ${name}`);
    } catch (e) {
      console.error(`  FAIL: ${name}\n    ${e.message}`);
      process.exitCode = 1;
    }
  };

  await run('fills exact Dice keyword, Location combobox, +Advanced Search 30d, and clicks Search (ignores Search messages)', async () => {
    const keywordInput = makeInput({ id: 'react-aria-_R_4j_', name: 'keyword', placeholder: 'e.g., Software Engineer OR Developer AND Python' });
    const locInput = makeInput({ id: 'talent-search-search-filter-pending-location-input', name: 'pendingLocation.original', placeholder: 'City, State or Remote', aria: 'Location' });
    const msgInput = makeInput({ id: 'react-aria-msg', name: 'query', placeholder: 'Search', aria: 'Search messages', type: 'search' });

    let advExpanded = false;
    let locOptionClicked = false;
    let freshnessClicked = false;
    let searchClicked = false;

    const locOption = {
      innerText: 'Nashville, TN',
      textContent: 'Nashville, TN',
      closest: () => null,
      dispatchEvent: () => true,
      click: () => { locOptionClicked = true; }
    };

    const advBtn = {
      tagName: 'BUTTON',
      innerText: '+ Advanced Search Fields Toggle',
      textContent: '+ Advanced Search Fields Toggle',
      getAttribute: (k) => (k === 'aria-expanded' ? String(advExpanded) : null),
      closest: () => null,
      click: () => { advExpanded = true; }
    };

    const freshnessSelect = {
      tagName: 'SELECT',
      name: 'lastUpdated',
      id: 'resume-last-updated',
      value: '',
      options: [
        { value: '7', text: 'Last 7 days' },
        { value: '30', text: 'Last 30 days' },
        { value: '90', text: 'Last 90 days' }
      ],
      getAttribute: (k) => (k === 'aria-label' ? 'Resume Last Updated' : null),
      closest: () => null,
      dispatchEvent: (ev) => { if (ev.type === 'change') freshnessClicked = true; return true; }
    };

    const searchBtn = {
      tagName: 'BUTTON',
      type: 'submit',
      innerText: 'Search',
      textContent: 'Search',
      getAttribute: (k) => (k === 'aria-label' ? 'Search' : null),
      closest: () => null,
      click: () => { searchClicked = true; }
    };

    const doc = {
      body: { innerText: '' },
      querySelectorAll: (sel) => {
        if (sel === 'input[name="keyword"]') return [keywordInput];
        if (sel === '#talent-search-search-filter-pending-location-input') return [locInput];
        if (sel.includes('[role="listbox"] [role="option"]')) return locInput.value ? [locOption] : [];
        if (sel.includes('select, button')) return advExpanded ? [advBtn, freshnessSelect, searchBtn] : [advBtn, searchBtn];
        if (sel === 'button, [role="button"]') return [advBtn, searchBtn];
        if (sel.includes('button[type="submit"]')) return [searchBtn];
        return [];
      },
      querySelector: () => null
    };

    const ctx = {
      console: { log: () => {}, warn: () => {}, error: () => {} },
      Math, Date, RegExp, Array, Object, Set, Map, JSON, String, Number, Boolean, Promise,
      encodeURIComponent,
      setTimeout: (fn) => { fn(); return 1; },
      clearTimeout: () => {},
      HTMLInputElement: function() {},
      Event: function(type, opts) { this.type = type; Object.assign(this, opts); },
      KeyboardEvent: function(type, opts) { this.type = type; Object.assign(this, opts); },
      MouseEvent: function(type, opts) { this.type = type; Object.assign(this, opts); },
      document: doc,
      location: { href: 'https://www.dice.com/employers/talent-search/search', hostname: 'www.dice.com', pathname: '/employers/talent-search/search', origin: 'https://www.dice.com' },
      chrome: { runtime: { onMessage: { addListener: () => {} } } }
    };
    ctx.window = ctx;
    ctx.self = ctx;
    ctx.globalThis = ctx;
    vm.runInNewContext(contentCommonCode, ctx);
    vm.runInNewContext(contentDiceCode, ctx);

    const msg = await ctx.smartHireAutoFillSearch({
      title: 'Public Health Representative 2',
      skillsQuery: '"Public Health Representative" AND ("ADA Compliance" OR "WCAG 2.2" OR "Articulate")',
      location: 'Nashville, TN | Hybrid',
      maxAgeDays: 30
    });

    assert.strictEqual(keywordInput.value, '"Public Health Representative" AND ("ADA Compliance" OR "WCAG 2.2" OR "Articulate")');
    assert.strictEqual(locInput.value, 'Nashville, TN');
    assert.strictEqual(msgInput.value, '', 'Must NEVER touch Search messages input');
    assert.strictEqual(locOptionClicked, true, 'Must pick autocomplete location option');
    assert.strictEqual(advExpanded, true, 'Must toggle +Advanced Search');
    assert.strictEqual(freshnessSelect.value, '30', 'Must select Last 30 days');
    assert.strictEqual(freshnessClicked, true, 'Must dispatch change on freshness select');
    assert.strictEqual(searchClicked, true, 'Must click Dice Search submit button');
    assert.ok(msg.includes('Updated ≤30d'), `Unexpected status msg: ${msg}`);
  });

  await run('NEVER picks wrong Atlanta, GA option when targeting Lansing, MI & clears stale location chip', async () => {
    const keywordInput = makeInput({ id: 'react-aria-_R_4j_', name: 'keyword', placeholder: 'e.g., Software Engineer OR Developer AND Python' });
    const locInput = makeInput({ id: 'talent-search-search-filter-pending-location-input', name: 'pendingLocation.original', placeholder: 'City, State or Remote', aria: 'Location' });
    let atlantaClicked = false;
    let lansingClicked = false;
    let staleRemoved = false;
    let pollCount = 0;

    const atlantaOpt = {
      innerText: 'Atlanta, GA, USA',
      textContent: 'Atlanta, GA, USA',
      closest: () => null,
      dispatchEvent: () => true,
      click: () => { atlantaClicked = true; }
    };
    const lansingOpt = {
      innerText: 'Lansing, MI, USA',
      textContent: 'Lansing, MI, USA',
      closest: () => null,
      dispatchEvent: () => true,
      click: () => { lansingClicked = true; }
    };
    const staleChip = { innerText: 'Atlanta, GA, USA (50 miles)', textContent: 'Atlanta, GA, USA (50 miles)' };
    const staleRemoveBtn = {
      tagName: 'BUTTON',
      innerText: '×',
      textContent: '×',
      getAttribute: (k) => (k === 'aria-label' ? 'Remove Atlanta, GA, USA' : null),
      closest: (sel) => (sel.includes('span') ? staleChip : null),
      click: () => { staleRemoved = true; }
    };
    const searchBtn = {
      tagName: 'BUTTON',
      type: 'submit',
      innerText: 'Search',
      textContent: 'Search',
      getAttribute: (k) => (k === 'aria-label' ? 'Search' : null),
      closest: () => null,
      click: () => {}
    };

    const doc = {
      body: { innerText: '' },
      getElementById: () => null,
      querySelectorAll: (sel) => {
        if (sel === 'input[name="keyword"]') return [keywordInput];
        if (sel === '#talent-search-search-filter-pending-location-input') return [locInput];
        if (sel.includes('[role="listbox"] [role="option"]')) {
          pollCount += 1;
          // First 2 polls return default Atlanta suggestion before real Lansing result arrives
          return pollCount >= 3 ? [lansingOpt] : [atlantaOpt];
        }
        if (sel === 'button, [role="button"]') return [staleRemoveBtn, searchBtn];
        if (sel.includes('button[type="submit"]')) return [searchBtn];
        return [];
      },
      querySelector: () => null
    };

    const ctx = {
      console: { log: () => {}, warn: () => {}, error: () => {} },
      Math, Date, RegExp, Array, Object, Set, Map, JSON, String, Number, Boolean, Promise,
      encodeURIComponent,
      setTimeout: (fn) => { fn(); return 1; },
      clearTimeout: () => {},
      HTMLInputElement: function() {},
      Event: function(type, opts) { this.type = type; Object.assign(this, opts); },
      KeyboardEvent: function(type, opts) { this.type = type; Object.assign(this, opts); },
      MouseEvent: function(type, opts) { this.type = type; Object.assign(this, opts); },
      document: doc,
      location: { href: 'https://www.dice.com/employers/talent-search/search', hostname: 'www.dice.com', pathname: '/employers/talent-search/search', origin: 'https://www.dice.com' },
      chrome: { runtime: { onMessage: { addListener: () => {} } } }
    };
    ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
    vm.runInNewContext(contentCommonCode, ctx);
    vm.runInNewContext(contentDiceCode, ctx);

    await ctx.smartHireAutoFillSearch({
      title: 'Project Manager 3',
      skillsQuery: '"Project Manager" AND ("PMP" OR "Project Management")',
      location: 'Lansing, MI',
      maxAgeDays: 0
    });

    assert.strictEqual(staleRemoved, true, 'Must remove stale Atlanta chip');
    assert.strictEqual(atlantaClicked, false, 'Must NEVER click wrong Atlanta option');
    assert.strictEqual(lansingClicked, true, 'Must wait for and click Lansing, MI option');
  });

  await run('generateBooleanQueries uses real req location & skills for #169871 Project Manager 3 (Lansing, MI)', () => {
    const engineCode = fs.readFileSync(path.join(extDir, 'matching_engine.js'), 'utf8');
    const ctx = { console, Math, Date, RegExp, Array, Object, Set, Map, JSON, String, Number, Boolean, parseInt, parseFloat, isNaN, isFinite };
    ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
    vm.runInNewContext(engineCode, ctx);
    const bq = ctx.SmartHireMatchingEngine.generateBooleanQueries({
      id: '169871',
      title: 'Project Manager 3',
      location: 'Lansing, MI',
      skills: ['PMP', 'Project Management', 'System Development Methodologies', 'Stakeholder Management']
    });
    assert.ok(!bq.locationFilterNotice.toLowerCase().includes('wisconsin'), `Leaked Wisconsin: ${bq.locationFilterNotice}`);
    assert.ok(!bq.locationFilterNotice.toLowerCase().includes('madison'), `Leaked Madison: ${bq.locationFilterNotice}`);
    assert.ok(bq.locationFilterNotice.includes('Lansing, MI'), `Missing Lansing, MI: ${bq.locationFilterNotice}`);
    assert.ok(bq.primaryTemplate.includes('"PMP"'), `Missing PMP skill: ${bq.primaryTemplate}`);
    assert.ok(!bq.primaryTemplate.includes('data warehouse'), `Leaked #159348 query: ${bq.primaryTemplate}`);
  });

  console.log(`\nResults: ${passed} / 3 passed\n`);
})();
