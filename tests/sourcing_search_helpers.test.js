import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  extractCleanRoleTitles,
  generateBooleanVariants,
  evaluateBooleanQueryShared,
  evaluateCandidateLocationMatch,
  parseLocationQuery,
  resolveJobStateInfo,
  sanitizeCandidateSkills,
  computeCandidateRequisitionFit
} from '../smarthire-react/src/utils/sourcingSearchHelpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ [PASS] ${name}`);
}

console.log('====================================================');
console.log('RUNNING SOURCING BROAD BOOLEAN & STATE+RELOCATION TESTS');
console.log('====================================================');

test('1. Strips agency prefixes, tracking IDs, grades, and Roman numerals', () => {
  assert.deepStrictEqual(
    extractCleanRoleTitles('VITA - Infrastructure Solutions Architect 2 (816230)'),
    ['Infrastructure Solutions Architect']
  );
  assert.deepStrictEqual(
    extractCleanRoleTitles('Certified Project Manager IV/Sr. - Repost'),
    ['Project Manager']
  );
  assert.deepStrictEqual(
    extractCleanRoleTitles('Business Analyst C - Advanced - PR1095510-R218932'),
    ['Business Analyst']
  );
  assert.deepStrictEqual(
    extractCleanRoleTitles('Programmer Analyst 5'),
    ['Programmer Analyst']
  );
});

test('2. Variant 1 defaults to Broad role & skill synonyms', () => {
  const variants = generateBooleanVariants(
    'Programmer Analyst 5',
    ['Java', 'Spring Boot', 'RESTful APIs'],
    [],
    'Lansing, MI'
  );
  assert.strictEqual(variants[0].id, 'variant_1');
  assert.strictEqual(variants[0].shortLabel, 'Broad');
  assert.ok(variants[0].query.includes('"Java Developer"'), 'Expected Java Developer synonym');
  assert.ok(variants[0].query.includes('"Software Engineer"'), 'Expected Software Engineer synonym');
  assert.ok(variants[0].query.includes('"REST"'), 'Expected REST synonym');
  assert.ok(!variants[0].query.includes('Programmer Analyst 5'), 'Should not retain level digit 5');
  assert.strictEqual(variants[2].shortLabel, 'State+Reloc');
  assert.ok(variants[2].query.includes('"Michigan"') && variants[2].query.includes('"MI"'));
});

test('3. Broad Boolean matches real candidates with varied titles & skill equivalents', () => {
  const variants = generateBooleanVariants(
    '.NET Web Developer III',
    ['.NET Core', 'SQL Server'],
    [],
    'Madison, WI'
  );
  const cand = {
    name: 'Test Dev',
    role: 'Full Stack Developer',
    skills: ['C#', 'ASP.NET', 'MSSQL'],
    resumeText: '8 years building ASP.NET MVC and MSSQL applications.'
  };
  assert.strictEqual(evaluateBooleanQueryShared(variants[0].query, cand), true);
});

test('4. Quoted phrases containing AND/OR stay intact during boolean evaluation', () => {
  const cand = {
    name: 'BA Candidate',
    role: 'Business Analyst',
    resumeText: 'Worked with Health and Human Services on Medicaid eligibility.'
  };
  assert.strictEqual(
    evaluateBooleanQueryShared('"Health and Human Services" AND "Business Analyst"', cand),
    true
  );
  assert.strictEqual(
    evaluateBooleanQueryShared('"Department of Justice" AND "Business Analyst"', cand),
    false
  );
});

test('5. City-only vs State-wide location matching', () => {
  const madisonCand = { location: 'Madison, WI', resumeText: '' };
  const milwaukeeCand = { location: 'Milwaukee, WI', resumeText: '' };
  const atlantaCand = { location: 'Atlanta, GA', resumeText: '' };

  assert.strictEqual(
    evaluateCandidateLocationMatch(madisonCand, 'Madison, WI', { stateWide: false }).matches,
    true
  );
  assert.strictEqual(
    evaluateCandidateLocationMatch(milwaukeeCand, 'Madison, WI', { stateWide: false }).matches,
    false
  );
  assert.strictEqual(
    evaluateCandidateLocationMatch(milwaukeeCand, 'Madison, WI', { stateWide: true }).matches,
    true
  );
  assert.strictEqual(
    evaluateCandidateLocationMatch(atlantaCand, 'Madison, WI', { stateWide: true }).matches,
    false
  );
});

test('6. Lowercase "in" / "or" in resume text never false-matches Indiana (IN) or Oregon (OR)', () => {
  const cand = {
    location: 'Austin, TX',
    resumeText: 'Developed microservices in Java or Python for enterprise clients.'
  };
  assert.strictEqual(evaluateCandidateLocationMatch(cand, 'Indiana (IN)', { stateWide: true }).matches, false);
  assert.strictEqual(evaluateCandidateLocationMatch(cand, 'Oregon (OR)', { stateWide: true }).matches, false);

  const realInCand = { location: 'Remote / US', resumeText: 'Based in Indianapolis, IN working on state portals.' };
  assert.strictEqual(evaluateCandidateLocationMatch(realInCand, 'Indiana (IN)', { stateWide: true }).matches, true);
});

test('7. State + Relocation keeps local/in-state candidates even if relocation=No, and adds Relocators + Remote/US', () => {
  const localNoReloc = { location: 'Madison, WI', relocation: false, relocationExplicit: false, resumeText: '' };
  const stateCand = { location: 'Milwaukee, WI', relocation: null, relocationExplicit: null, resumeText: '' };
  const relocatorFromTx = { location: 'Dallas, TX', relocationExplicit: null, resumeText: 'Open to relocate anywhere in the US.' };
  const remoteUsCand = { location: 'Remote / US', relocationExplicit: null, resumeText: '' };
  const gaLocalOnly = { location: 'Atlanta, GA', relocation: 'No', relocationExplicit: 'No', resumeText: '' };

  const opts = { stateWide: true, includeRelocation: true };
  const resLocal = evaluateCandidateLocationMatch(localNoReloc, 'Madison, WI', opts);
  const resState = evaluateCandidateLocationMatch(stateCand, 'Madison, WI', opts);
  const resReloc = evaluateCandidateLocationMatch(relocatorFromTx, 'Madison, WI', opts);
  const resRemoteUs = evaluateCandidateLocationMatch(remoteUsCand, 'Madison, WI', opts);
  const resGaNo = evaluateCandidateLocationMatch(gaLocalOnly, 'Madison, WI', opts);

  assert.strictEqual(resLocal.matches, true);
  assert.strictEqual(resLocal.tier, 'local');
  assert.strictEqual(resState.matches, true);
  assert.strictEqual(resState.tier, 'state');
  assert.strictEqual(resReloc.matches, true);
  assert.strictEqual(resReloc.tier, 'relocation');
  assert.strictEqual(resRemoteUs.matches, true);
  assert.strictEqual(resRemoteUs.tier, 'remote_us');
  assert.strictEqual(resGaNo.matches, false);
});

test('8. resolveJobStateInfo extracts clean US State from job location or description', () => {
  const info = resolveJobStateInfo({ location: 'Madison, WI' });
  assert.strictEqual(info.stateAbbr, 'WI');
  assert.strictEqual(info.stateName, 'Wisconsin');
  assert.strictEqual(info.stateDisplay, 'Wisconsin (WI)');

  const parsed = parseLocationQuery('Wisconsin (WI)');
  assert.strictEqual(parsed.isStateOnly, true);
  assert.strictEqual(parsed.stateAbbr, 'wi');
});

test('9. Real jobs.json + candidates.json Broad Boolean recall check', () => {
  const jobsPath = path.resolve(__dirname, '../smarthire-react/server/jobs.json');
  const candsPath = path.resolve(__dirname, '../smarthire-react/server/candidates.json');
  const jobs = JSON.parse(fs.readFileSync(jobsPath, 'utf8'));
  const cands = JSON.parse(fs.readFileSync(candsPath, 'utf8'));
  const javaJob = jobs.find(j => /Programmer Analyst 6|Java/i.test(j.title || '') && Array.isArray(j.skills) && j.skills.length > 0);
  assert.ok(javaJob, 'Expected a Java / Programmer Analyst job in jobs.json');
  const variants = generateBooleanVariants(javaJob.title, javaJob.skills, [], javaJob.location || 'Remote', javaJob.description || '');
  const broadHits = cands.filter(c => evaluateBooleanQueryShared(variants[0].query, c));
  const locRelocHits = broadHits.filter(c =>
    evaluateCandidateLocationMatch(c, javaJob.location || '', { stateWide: true, includeRelocation: true }).matches
  );
  assert.ok(broadHits.length > 0, `Expected >0 Broad Boolean hits for ${javaJob.title}`);
  assert.ok(locRelocHits.length > 0, `Expected >0 State+Relocation hits for ${javaJob.title} (${javaJob.location})`);
  console.log(`     -> Job "${javaJob.title}" (${javaJob.location}): Broad=${broadHits.length} hits, State+Reloc=${locRelocHits.length} hits`);
});

test('10. Strips NC DHHS agency prefix & Project Lead suffix cleanly', () => {
  assert.deepStrictEqual(
    extractCleanRoleTitles('NC DHHS Senior Business Analyst (817291)'),
    ['Business Analyst']
  );
  assert.deepStrictEqual(
    extractCleanRoleTitles('Business Analyst - Project Lead (14905)'),
    ['Business Analyst']
  );
});

test('11. Blocks Java Full Stack / Senior Software Engineer false positives on Business Analyst reqs', () => {
  const baJob = {
    id: '159787',
    title: 'NC DHHS Senior Business Analyst (817291)',
    skills: ['Business Analysis', 'Agile', 'UAT'],
    location: 'Raleigh, NC'
  };
  const baQuery = generateBooleanVariants(baJob.title, baJob.skills, [], baJob.location)[0].query;

  const pollutedSwe = {
    id: 'cand-email-1797007737245-566',
    name: 'Senior Software',
    role: 'Senior Senior Software Engineer',
    skills: ['Java', 'Spring Boot', 'Business Analyst', 'Agile', 'UAT'],
    resumeText: 'Senior Software Engineer with 9 years building Java Spring Boot microservices and UAT.'
  };
  const collabJava = {
    id: 'C-76605',
    name: 'Java Dev',
    role: 'Senior Java Full Stack Developer',
    skills: ['Java', 'Spring Boot', 'Agile', 'UAT'],
    resumeText: 'Collaborated with Business Analysts, Product Owners, and QA in Agile sprints. Aligned with BSA/AML requirements.'
  };
  const realBa = {
    id: 'cand-real-ba',
    name: 'Lead BA',
    role: 'Lead Business Analyst & Project Delivery Consultant',
    skills: ['Business Analysis', 'Agile', 'UAT', 'BRD'],
    resumeText: 'Senior Business Analyst leading requirements gathering, UAT coordination, and Agile ceremonies.'
  };

  assert.deepStrictEqual(
    sanitizeCandidateSkills(pollutedSwe.skills, pollutedSwe.role).includes('Business Analyst'),
    false
  );
  assert.strictEqual(evaluateBooleanQueryShared(baQuery, pollutedSwe), false);
  assert.strictEqual(evaluateBooleanQueryShared(baQuery, collabJava), false);
  assert.strictEqual(evaluateBooleanQueryShared(baQuery, realBa), true);

  assert.strictEqual(computeCandidateRequisitionFit(pollutedSwe, baJob).isRoleMismatch, true);
  assert.strictEqual(computeCandidateRequisitionFit(collabJava, baJob).isRoleMismatch, true);
  const realBaFit = computeCandidateRequisitionFit(realBa, baJob);
  assert.strictEqual(realBaFit.isRoleMismatch, false);
  assert.strictEqual(realBaFit.roleFit, 'exact');
});

console.log(`\nALL ${passed} / ${passed} SOURCING SEARCH HELPER TESTS PASSED!`);
