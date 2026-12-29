import assert from 'assert';
import {
  extractSkillsAccurate,
  extractVisaStatus,
  computeContentHash,
  detectCrossVendorDuplicates,
  suggestReqFromSubject,
  isObviousNoiseEmail,
  matchesKeywordTokens,
  rankBatchCandidates
} from '../smarthire-react/server/bulkMatchHelpers.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('====================================================');
console.log('RUNNING BULK AI MATCH & YAHOO SWEEP HELPER TESTS');
console.log('====================================================');

test('1. Extracts full Salesforce ecosystem skills accurately', () => {
  const resume = 'Senior Salesforce Technical Architect skilled in Apex Triggers, LWC, Visualforce, SOQL, SOSL, Flow Builder, Sales Cloud, Service Cloud, Salesforce CPQ, MuleSoft Anypoint, SFDX, Copado, and Agentforce.';
  const skills = extractSkillsAccurate(resume);
  for (const expected of ['Salesforce', 'Apex', 'LWC', 'Visualforce', 'SOQL', 'SOSL', 'Salesforce Flows', 'Sales Cloud', 'Service Cloud', 'CPQ', 'MuleSoft', 'Salesforce DX', 'Copado', 'Agentforce']) {
    assert.ok(skills.includes(expected), `Expected skill "${expected}" in ${JSON.stringify(skills)}`);
  }
});

test('2. Prevents false substring matches (java vs javascript, git vs digital)', () => {
  const skills = extractSkillsAccurate('Digital marketing manager building legitimate JavaScript and TypeScript frontends with Next.js.');
  assert.ok(skills.includes('JavaScript'), 'Should detect JavaScript');
  assert.ok(skills.includes('TypeScript'), 'Should detect TypeScript');
  assert.ok(skills.includes('Next.js'), 'Should detect Next.js');
  assert.ok(!skills.includes('Java'), 'Must NOT falsely detect Java inside JavaScript');
  assert.ok(!skills.includes('Git'), 'Must NOT falsely detect Git inside digital/legitimate');
});

test('3. Detects punctuation-heavy technical skills (C#, .NET, CI/CD, Node.js, S/4HANA)', () => {
  const skills = extractSkillsAccurate('Backend engineer using C#, .NET Core, Node.js, CI/CD, PL/SQL, and SAP S/4HANA.');
  for (const expected of ['C#', '.NET', 'Node.js', 'CI/CD', 'Oracle DB', 'SAP S/4HANA']) {
    assert.ok(skills.includes(expected), `Expected "${expected}" in ${JSON.stringify(skills)}`);
  }
});

test('4. Returns empty skills array for empty or unmatched text (no fake defaults)', () => {
  assert.deepStrictEqual(extractSkillsAccurate(''), []);
  assert.deepStrictEqual(extractSkillsAccurate('Experienced chef specializing in French pastry and bread.'), []);
});

test('5. Honest visa extraction (never fabricates US Citizen or H-1B)', () => {
  assert.strictEqual(extractVisaStatus('Resume with no work authorization mentioned at all.'), 'Not Specified');
  assert.strictEqual(extractVisaStatus('Visa: H4 EAD\nOpen to relocate.'), 'H4 EAD');
  assert.strictEqual(extractVisaStatus('Authorized as GC EAD through 2027.'), 'GC EAD');
  assert.strictEqual(extractVisaStatus('H1B transfer ready, I-797 approved.'), 'H-1B');
  assert.strictEqual(extractVisaStatus('U.S. Citizen with active Secret clearance.'), 'US Citizen');
  assert.strictEqual(extractVisaStatus('Green Card holder based in Austin, TX.'), 'Green Card');
  assert.strictEqual(extractVisaStatus('Currently on STEM OPT EAD.'), 'OPT EAD');
});

test('6. Content hash is deterministic for Buffers and strings', () => {
  const h1 = computeContentHash(Buffer.from('same-pdf-bytes'));
  const h2 = computeContentHash(Buffer.from('same-pdf-bytes'));
  const h3 = computeContentHash(Buffer.from('different-pdf-bytes'));
  assert.strictEqual(h1, h2);
  assert.notStrictEqual(h1, h3);
  assert.strictEqual(h1.length, 64);
});

test('7. Detects cross-vendor duplicates inside batch and against DB', () => {
  const batch = [
    { name: 'Shyamala Bhimavarapu', email: 'shyamala@mail.com', resumeHash: 'a'.repeat(64), vendorName: 'Vendor Alpha' },
    { name: 'Shyamala B', email: '', resumeHash: 'a'.repeat(64), vendorName: 'Vendor Beta' },
    { name: 'Unique Architect', email: 'unique@mail.com', resumeHash: 'b'.repeat(64), vendorName: 'Vendor Gamma' },
    { name: 'Existing Consultant', email: 'existing@mail.com', resumeHash: 'c'.repeat(64), vendorName: 'Vendor Delta' }
  ];
  const existingDb = [{ id: 'cand-99', name: 'Existing Consultant', email: 'existing@mail.com' }];
  const flags = detectCrossVendorDuplicates(batch, existingDb);

  assert.strictEqual(flags[0].isDuplicateInBatch, true);
  assert.strictEqual(flags[0].duplicateCount, 2);
  assert.ok(flags[0].duplicateVendors.includes('Vendor Alpha'));
  assert.ok(flags[0].duplicateVendors.includes('Vendor Beta'));
  assert.strictEqual(flags[1].duplicateGroupId, flags[0].duplicateGroupId);
  assert.strictEqual(flags[2].isDuplicateInBatch, false);
  assert.strictEqual(flags[2].alreadyInDb, false);
  assert.strictEqual(flags[3].alreadyInDb, true);
  assert.strictEqual(flags[3].existingCandidateId, 'cand-99');
});

test('8. Conservatively links email subjects to open requisitions', () => {
  const openJobs = [
    { id: '159574', title: '.NET Web Developer III', client: 'WEC', skills: ['.NET', 'C#', 'SQL'] },
    { id: '160001', title: 'Salesforce Technical Architect', client: 'State Agency', skills: ['Salesforce', 'Apex', 'LWC'] }
  ];
  const byId = suggestReqFromSubject('RE: Submission for Req 159574 - John Doe', ['.NET'], openJobs);
  assert.ok(byId && byId.reqId === '159574' && byId.confidence === 'High');

  const byTitle = suggestReqFromSubject('RE: Salesforce Developer / Technical Architect - C2C', ['Salesforce', 'Apex'], openJobs);
  assert.ok(byTitle && byTitle.reqId === '160001');

  const noise = suggestReqFromSubject('Your One-Time Passcode for Yahoo', [], openJobs);
  assert.strictEqual(noise, null);
});

test('9. Filters noise emails and matches keywords properly', () => {
  assert.strictEqual(isObviousNoiseEmail('Your One-Time Passcode', 'login@yahoo.com'), true);
  assert.strictEqual(isObviousNoiseEmail('Salesforce Developer Resume', 'no-reply@alerts.com'), true);
  assert.strictEqual(isObviousNoiseEmail('RE: Salesforce Technical Architect - Profile', 'roja@saitech.com'), false);
  assert.strictEqual(matchesKeywordTokens('RE: Salesforce Developer - TX', 'salesforce'), true);
  assert.strictEqual(matchesKeywordTokens('RE: Python Full Stack AI Engineer', 'salesforce or python'), true);
  assert.strictEqual(matchesKeywordTokens('RE: Java Spring Boot Developer', 'salesforce'), false);
});

test('10. Stage 1 rankBatchCandidates sorts descending and breaks ties by eligibility', () => {
  const candidates = [
    { id: 'c1', name: 'Weak Match', skills: ['COBOL'], experience: '4+ Years', resumeText: 'x'.repeat(120) },
    { id: 'c2', name: 'Hard Fail High', skills: ['Salesforce', 'Apex', 'LWC'], experience: '10+ Years', resumeText: 'x'.repeat(200) },
    { id: 'c3', name: 'Eligible High', skills: ['Salesforce', 'Apex', 'LWC'], experience: '10+ Years', resumeText: 'x'.repeat(200) }
  ];
  const ranked = rankBatchCandidates({
    candidates,
    job: { id: '160001', title: 'Salesforce Architect', skills: ['Salesforce', 'Apex', 'LWC'] },
    evaluateCandidateFn: (c) => {
      if (c.id === 'c1') return { score: 35, fitCategory: 'Weak Fit', recommendation: 'Reject', isHardFailure: false, requiredSkills: { matched: [], notDemonstrated: ['Apex'] } };
      if (c.id === 'c2') return { score: 88, fitCategory: 'Strong Fit', recommendation: 'Reject', isHardFailure: true, requiredSkills: { matched: ['Salesforce', 'Apex'], notDemonstrated: [] } };
      return { score: 88, fitCategory: 'Strong Fit', recommendation: 'Submit', isHardFailure: false, requiredSkills: { matched: ['Salesforce', 'Apex', 'LWC'], notDemonstrated: [] } };
    }
  });
  assert.strictEqual(ranked[0].name, 'Eligible High');
  assert.strictEqual(ranked[1].name, 'Hard Fail High');
  assert.strictEqual(ranked[2].name, 'Weak Match');
  assert.strictEqual(ranked[0].aiEnriched, false);
});

console.log(`====================================================`);
console.log(`ALL ${passed} BULK MATCH & SWEEP TESTS PASSED`);
console.log(`====================================================`);
