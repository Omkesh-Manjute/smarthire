import assert from 'assert';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const Engine = require('../smarthire-react/server/matching_engine.cjs');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ [PASS] ${name}`);
}

console.log('====================================================');
console.log('RUNNING CERTIFICATION MATCHING & REQ COMPLETENESS TESTS');
console.log('====================================================');

test('1. #169861: Candidate with unrelated ITIL cert gets NOT_DEMONSTRATED (0.00) on mandatory PMP', () => {
  const job = {
    id: '169861',
    title: 'Certified Project Manager IV/Sr. - - Repost',
    location: 'Madison, WI',
    skills: ['Project Management', 'PMP Certification', 'Organizational Change Management', 'Business Process Reengineering'],
    description: 'Candidate must be a Wisconsin resident. To be successful in this role, an ideal individual typically has 10+ years of project management experience with business acumen and a professional Project Manager certification, such as the PMP.'
  };
  const cand = {
    name: 'Alex NoPMP',
    title: 'Senior Project Manager',
    location: 'Madison, WI',
    experience: '12 years',
    skills: ['Project Management', 'Organizational Change Management', 'Business Process Reengineering'],
    resumeText: 'Senior Project Manager 2014 - Present. 12+ years leading enterprise IT programs, organizational change management, and business process reengineering. Holds an ITIL v4 certification and Bachelors degree in Computer Science 2012. Managed executive steering committees.'
  };
  const evalRes = Engine.evaluateCandidate(cand, job);
  const pmpRow = evalRes.skillsMatchTable.find(r => r.requirement.toLowerCase().includes('pmp'));
  assert.ok(pmpRow, 'PMP requirement must be extracted');
  assert.strictEqual(pmpRow.classification, 'Mandatory');
  assert.strictEqual(pmpRow.evidenceStatus, 'NOT_DEMONSTRATED', `Expected NOT_DEMONSTRATED, got ${pmpRow.evidenceStatus}`);
  assert.ok(pmpRow.gapOrQualification.toLowerCase().includes('itil'), 'Should note unrelated cert found');
  assert.ok(evalRes.certificationMatch.missingRequired.some(c => /pmp/i.test(c)));
});

test('2. Synonym match: "Project Management Professional" satisfies PMP Certification', () => {
  const job = {
    id: '159812',
    title: 'DRC-Business Analyst 2(BA2)',
    location: 'Columbus, OH',
    skills: ['Azure DevOps', 'PMP Certification', 'SQL'],
    description: 'Seeking Business Analyst with Azure DevOps and SQL experience.'
  };
  const cand = {
    name: 'Maya PMP',
    title: 'Business Analyst',
    location: 'Columbus, OH',
    experience: '7 years',
    skills: ['Azure DevOps', 'SQL'],
    resumeText: 'Senior Business Analyst 2018 - Present. Azure DevOps, SQL, requirements gathering. Certifications: Project Management Professional — PMI, 2021.'
  };
  const evalRes = Engine.evaluateCandidate(cand, job);
  const pmpRow = evalRes.skillsMatchTable.find(r => r.requirement.toLowerCase().includes('pmp'));
  assert.ok(pmpRow);
  assert.strictEqual(pmpRow.evidenceStatus, 'DIRECT_MATCH');
  assert.ok(evalRes.certificationMatch.matchedRequired.some(c => /pmp/i.test(c)));
});

test('3. #159831: Extracts PL-400 or higher as Preferred and matches PL-400 & PL-600 but NOT PL-200', () => {
  const job = {
    id: '159831',
    title: 'Power Platform Developer Architect',
    location: 'Columbia, SC',
    skills: ['Power Apps', 'Power Automate', 'Dataverse', 'SQL Server'],
    description: 'NC DHHS Power Platform role.\n* Preferred Qualifications:\n• Microsoft certifications: PL-400 or higher - Preferred\n• Experience with Power BI'
  };

  assert.strictEqual(typeof Engine.extractJobCertifications, 'function');
  const certInfo = Engine.extractJobCertifications(job);
  assert.strictEqual(certInfo.mandatory.length, 0, 'PL-400 must NOT be Mandatory');
  assert.ok(certInfo.preferred.some(c => c.id === 'ms_pl_400'), 'PL-400 must be extracted as Preferred');

  const match400 = Engine.evaluateCertificationMatch({ resumeText: 'Certified Microsoft Power Platform Developer Associate (PL-400).' }, job);
  assert.ok(match400.matchedPreferred.some(c => /PL-400/i.test(c)));

  const match600 = Engine.evaluateCertificationMatch({ resumeText: 'Holds Microsoft Power Platform Solution Architect Expert (PL-600).' }, job);
  assert.ok(match600.matchedPreferred.some(c => /PL-400/i.test(c)), 'PL-600 should satisfy PL-400 or higher');

  const match200 = Engine.evaluateCertificationMatch({ resumeText: 'Certified Microsoft PL-200 Functional Consultant.' }, job);
  assert.ok(match200.missingPreferred.some(c => /PL-400/i.test(c)), 'PL-200 must NOT satisfy PL-400 or higher');
});

test('4. #169860: "ITIL Certification preferred PMP Certification preferred" -> both Preferred, NOT Mandatory', () => {
  const job = {
    id: '169860',
    title: 'Project Manager 2',
    location: 'Lansing, MI',
    skills: ['Project Management', 'Agile', 'Portfolio Management', 'ITIL'],
    description: 'Skills: ITIL Certification preferred PMP Certification preferred Project management experience with Enterprise IT Initiatives 5 years Agile experience 3 years'
  };
  const certInfo = Engine.extractJobCertifications(job);
  assert.strictEqual(certInfo.mandatory.length, 0, `Expected 0 mandatory certs, got: ${JSON.stringify(certInfo.mandatory)}`);
  assert.ok(certInfo.preferred.some(c => c.id === 'itil'), 'ITIL should be Preferred');
  assert.ok(certInfo.preferred.some(c => c.id === 'pmp'), 'PMP should be Preferred');

  const norm = Engine.normalizeJobDescription(job);
  const mandPmp = norm.mandatoryRequirements.some(r => /\bpmp\b/i.test(r.name));
  assert.strictEqual(mandPmp, false, 'PMP must NOT be in mandatoryRequirements for #169860');
  const mandItil = norm.mandatoryRequirements.some(r => /\bitil\b/i.test(r.name));
  assert.strictEqual(mandItil, false, 'ITIL must NOT be in mandatoryRequirements for #169860');
});

test('5. In-progress & expired certs score PARTIAL_MATCH (0.50), not DIRECT_MATCH', () => {
  const job = {
    id: 'CERT-TEST',
    title: 'Cybersecurity Engineer',
    location: 'Remote',
    skills: ['SIEM', 'Firewall'],
    description: 'Must hold active CISSP certification. Required: CompTIA Security+.'
  };
  const cand = {
    name: 'Sam Sec',
    resumeText: 'Cybersecurity Engineer 2019-Present. Pursuing CISSP (exam scheduled March 2027). CompTIA Security+ (expired 2022).'
  };
  const res = Engine.evaluateCandidate(cand, job);
  const cisspRow = res.skillsMatchTable.find(r => /cissp/i.test(r.requirement));
  const secRow = res.skillsMatchTable.find(r => /security\+/i.test(r.requirement));
  assert.ok(cisspRow && secRow);
  assert.strictEqual(cisspRow.evidenceStatus, 'PARTIAL_MATCH');
  assert.ok(/in progress|pursuing/i.test(cisspRow.gapOrQualification));
  assert.strictEqual(secRow.evidenceStatus, 'PARTIAL_MATCH');
  assert.ok(/expired/i.test(secRow.gapOrQualification));
});

test('6. Avoids false cert hits on ordinary words ("safety", "type", "assessment")', () => {
  const found = Engine.extractCertificationsFromText('Focused on workplace safety, data type validation, and risk assessment across software projects.');
  assert.strictEqual(found.length, 0, `Expected no certs, got ${JSON.stringify(found)}`);

  const foundReal = Engine.extractCertificationsFromText('Certifications: SAFe 6 Agilist, AWS Certified Solutions Architect, CCNA, CKA, Salesforce Certified Administrator, ServiceNow CSA, SY0-701, Certified ScrumMaster.');
  const ids = foundReal.map(c => c.id);
  for (const expected of ['safe', 'aws_saa', 'ccna', 'cka', 'sf_admin', 'snow_csa', 'comptia_sec_plus', 'csm']) {
    assert.ok(ids.includes(expected), `Missing ${expected} in ${ids.join(', ')}`);
  }
});

test('7. buildSmartResumeSnippet keeps Education & Certifications tail from long resumes', () => {
  const header = 'SUMMARY: Senior Network Engineer with 10+ years Cisco experience. ';
  const middle = 'Worked on Nexus switches, routing, VLANs, BGP, OSPF, firewalls, migrations. '.repeat(220);
  const tail = ' EDUCATION: BS Computer Science 2014. CERTIFICATIONS: CCNP Enterprise, AWS Certified Solutions Architect, PMP.';
  const longResume = header + middle + tail;
  assert.ok(longResume.length > 14000);
  const smart = Engine.buildSmartResumeSnippet(longResume, 10000);
  assert.ok(smart.length <= 10200);
  assert.ok(smart.includes('SUMMARY: Senior Network Engineer'));
  assert.ok(smart.includes('CCNP Enterprise') && smart.includes('PMP'));
});

test('8. Generic words ("management", "certification") do not create fake PARTIAL_MATCH', () => {
  const req = {
    name: 'Sprint Planning, Backlog Management & Ceremony Facilitation',
    category: 'Responsibilities & Delivery',
    classification: 'Mandatory',
    importance: 'High',
    evidenceKeywords: ['standup', 'sprint planning', 'backlog', 'jira', 'retrospective', 'ceremonies']
  };
  const match = Engine.matchRequirementEvidence(req, 'Project Manager with financial budget management experience.', ['budget management'], 'Project Manager');
  assert.strictEqual(match.evidenceStatus, 'NOT_DEMONSTRATED');
});

test('9. filterActiveDirectRequisitions recovers Dec->Jan year typos cleanly', () => {
  const jobs = [
    {
      id: '159852',
      title: 'DBA Intermediate',
      source: 'Jobsinhand',
      status: 'Open',
      postDate: '22-Dec-2026',
      deadline: '01/08/2026',
      location: 'Madison, WI'
    }
  ];
  const active = Engine.filterActiveDirectRequisitions(jobs);
  assert.strictEqual(active.length, 1, 'Year-typo Jan 8, 2026 posted Dec 22, 2026 must remain active');
});

console.log(`\nALL ${passed} TESTS PASSED!\n`);
