/**
 * Shared Sourcing Search Helpers (Frontend + Express Backend)
 * - US State & City catalog with State-Wide + Open-to-Relocation matching
 * - Agency/level-stripped role normalization & synonym expansion
 * - Broad-first 3-tier Boolean query generator & strict evaluator
 */

export const US_STATES_CATALOG = [
  { abbr: 'AL', name: 'Alabama', cities: ['Birmingham, AL', 'Huntsville, AL', 'Montgomery, AL'] },
  { abbr: 'AK', name: 'Alaska', cities: ['Anchorage, AK'] },
  { abbr: 'AZ', name: 'Arizona', cities: ['Phoenix, AZ', 'Scottsdale, AZ', 'Tempe, AZ', 'Tucson, AZ', 'Chandler, AZ'] },
  { abbr: 'AR', name: 'Arkansas', cities: ['Little Rock, AR', 'Bentonville, AR'] },
  { abbr: 'CA', name: 'California', cities: ['San Francisco, CA', 'San Jose, CA', 'Los Angeles, CA', 'San Diego, CA', 'Sacramento, CA', 'Sunnyvale, CA', 'Irvine, CA', 'Fremont, CA'] },
  { abbr: 'CO', name: 'Colorado', cities: ['Denver, CO', 'Boulder, CO', 'Colorado Springs, CO', 'Aurora, CO'] },
  { abbr: 'CT', name: 'Connecticut', cities: ['Hartford, CT', 'Stamford, CT', 'New Haven, CT'] },
  { abbr: 'DE', name: 'Delaware', cities: ['Wilmington, DE', 'Dover, DE', 'Newark, DE'] },
  { abbr: 'DC', name: 'District of Columbia', cities: ['Washington, DC'] },
  { abbr: 'FL', name: 'Florida', cities: ['Miami, FL', 'Tampa, FL', 'Orlando, FL', 'Jacksonville, FL', 'Tallahassee, FL', 'Fort Lauderdale, FL'] },
  { abbr: 'GA', name: 'Georgia', cities: ['Atlanta, GA', 'Alpharetta, GA', 'Duluth, GA', 'Marietta, GA', 'Savannah, GA'] },
  { abbr: 'HI', name: 'Hawaii', cities: ['Honolulu, HI'] },
  { abbr: 'ID', name: 'Idaho', cities: ['Boise, ID'] },
  { abbr: 'IL', name: 'Illinois', cities: ['Chicago, IL', 'Naperville, IL', 'Schaumburg, IL', 'Springfield, IL'] },
  { abbr: 'IN', name: 'Indiana', cities: ['Indianapolis, IN', 'Fort Wayne, IN', 'Carmel, IN'] },
  { abbr: 'IA', name: 'Iowa', cities: ['Des Moines, IA', 'Cedar Rapids, IA'] },
  { abbr: 'KS', name: 'Kansas', cities: ['Overland Park, KS', 'Wichita, KS', 'Topeka, KS'] },
  { abbr: 'KY', name: 'Kentucky', cities: ['Louisville, KY', 'Lexington, KY', 'Frankfort, KY'] },
  { abbr: 'LA', name: 'Louisiana', cities: ['New Orleans, LA', 'Baton Rouge, LA'] },
  { abbr: 'ME', name: 'Maine', cities: ['Portland, ME', 'Augusta, ME'] },
  { abbr: 'MD', name: 'Maryland', cities: ['Baltimore, MD', 'Bethesda, MD', 'Columbia, MD', 'Rockville, MD', 'Annapolis, MD'] },
  { abbr: 'MA', name: 'Massachusetts', cities: ['Boston, MA', 'Cambridge, MA', 'Waltham, MA', 'Worcester, MA'] },
  { abbr: 'MI', name: 'Michigan', cities: ['Detroit, MI', 'Dearborn, MI', 'Ann Arbor, MI', 'Lansing, MI', 'Troy, MI', 'Grand Rapids, MI'] },
  { abbr: 'MN', name: 'Minnesota', cities: ['Minneapolis, MN', 'Saint Paul, MN', 'Bloomington, MN'] },
  { abbr: 'MS', name: 'Mississippi', cities: ['Jackson, MS'] },
  { abbr: 'MO', name: 'Missouri', cities: ['St. Louis, MO', 'Kansas City, MO', 'Jefferson City, MO'] },
  { abbr: 'MT', name: 'Montana', cities: ['Helena, MT', 'Billings, MT'] },
  { abbr: 'NE', name: 'Nebraska', cities: ['Omaha, NE', 'Lincoln, NE'] },
  { abbr: 'NV', name: 'Nevada', cities: ['Las Vegas, NV', 'Reno, NV', 'Carson City, NV'] },
  { abbr: 'NH', name: 'New Hampshire', cities: ['Manchester, NH', 'Concord, NH'] },
  { abbr: 'NJ', name: 'New Jersey', cities: ['Jersey City, NJ', 'Newark, NJ', 'Edison, NJ', 'Iselin, NJ', 'Trenton, NJ', 'Princeton, NJ'] },
  { abbr: 'NM', name: 'New Mexico', cities: ['Albuquerque, NM', 'Santa Fe, NM'] },
  { abbr: 'NY', name: 'New York', cities: ['New York, NY', 'Albany, NY', 'Buffalo, NY', 'Rochester, NY', 'Brooklyn, NY'] },
  { abbr: 'NC', name: 'North Carolina', cities: ['Raleigh, NC', 'Charlotte, NC', 'Durham, NC', 'Cary, NC', 'Greensboro, NC', 'Winston-Salem, NC', 'Morrisville, NC', 'Chapel Hill, NC'] },
  { abbr: 'ND', name: 'North Dakota', cities: ['Fargo, ND', 'Bismarck, ND'] },
  { abbr: 'OH', name: 'Ohio', cities: ['Columbus, OH', 'Cincinnati, OH', 'Cleveland, OH', 'Dublin, OH'] },
  { abbr: 'OK', name: 'Oklahoma', cities: ['Oklahoma City, OK', 'Tulsa, OK'] },
  { abbr: 'OR', name: 'Oregon', cities: ['Portland, OR', 'Salem, OR', 'Hillsboro, OR'] },
  { abbr: 'PA', name: 'Pennsylvania', cities: ['Philadelphia, PA', 'Pittsburgh, PA', 'Harrisburg, PA', 'Malvern, PA'] },
  { abbr: 'RI', name: 'Rhode Island', cities: ['Providence, RI'] },
  { abbr: 'SC', name: 'South Carolina', cities: ['Columbia, SC', 'Charleston, SC', 'Greenville, SC', 'Cayce, SC'] },
  { abbr: 'SD', name: 'South Dakota', cities: ['Sioux Falls, SD', 'Pierre, SD'] },
  { abbr: 'TN', name: 'Tennessee', cities: ['Nashville, TN', 'Memphis, TN', 'Knoxville, TN', 'Chattanooga, TN'] },
  { abbr: 'TX', name: 'Texas', cities: ['Dallas, TX', 'Austin, TX', 'Houston, TX', 'Irving, TX', 'Plano, TX', 'San Antonio, TX', 'Frisco, TX'] },
  { abbr: 'UT', name: 'Utah', cities: ['Salt Lake City, UT', 'Lehi, UT', 'Provo, UT'] },
  { abbr: 'VT', name: 'Vermont', cities: ['Burlington, VT', 'Montpelier, VT'] },
  { abbr: 'VA', name: 'Virginia', cities: ['Richmond, VA', 'Reston, VA', 'Herndon, VA', 'Arlington, VA', 'McLean, VA', 'Ashburn, VA', 'Virginia Beach, VA', 'Chesterfield, VA', 'Fairfax, VA'] },
  { abbr: 'WA', name: 'Washington', cities: ['Seattle, WA', 'Bellevue, WA', 'Redmond, WA', 'Olympia, WA'] },
  { abbr: 'WV', name: 'West Virginia', cities: ['Charleston, WV'] },
  { abbr: 'WI', name: 'Wisconsin', cities: ['Madison, WI', 'Milwaukee, WI', 'Green Bay, WI', 'Waukesha, WI', 'Appleton, WI'] },
  { abbr: 'WY', name: 'Wyoming', cities: ['Cheyenne, WY'] }
];

export const US_ABBR_TO_STATE = Object.fromEntries(
  US_STATES_CATALOG.map(s => [s.abbr.toLowerCase(), s.name.toLowerCase()])
);

export const US_STATE_TO_ABBR = Object.fromEntries(
  US_STATES_CATALOG.map(s => [s.name.toLowerCase(), s.abbr.toLowerCase()])
);

const STATE_BY_ABBR = Object.fromEntries(
  US_STATES_CATALOG.map(s => [s.abbr.toLowerCase(), s])
);

const CITY_TO_STATE_ABBR = (() => {
  const map = {};
  for (const st of US_STATES_CATALOG) {
    for (const c of st.cities) {
      const cityName = c.split(',')[0].trim().toLowerCase();
      if (cityName && !map[cityName]) {
        map[cityName] = st.abbr.toLowerCase();
      }
    }
  }
  return map;
})();

export const US_LOCATION_SUGGESTIONS = [
  { label: 'Remote (US)', value: 'Remote', kind: 'Work Mode' },
  ...US_STATES_CATALOG.flatMap(st => [
    { label: `${st.name} (${st.abbr})`, value: `${st.name} (${st.abbr})`, abbr: st.abbr, stateName: st.name, kind: 'State' },
    ...st.cities.map(city => ({ label: city, value: city, abbr: st.abbr, stateName: st.name, kind: 'City' }))
  ])
];

export function escapeRegexShared(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function safeSkillLabelShared(skill) {
  if (!skill) return '';
  if (typeof skill === 'string') return skill.trim();
  if (typeof skill === 'object') {
    return String(skill.name || skill.skill || skill.title || skill.label || skill.value || '').trim();
  }
  return String(skill).trim();
}

/**
 * Parses a location filter or requisition location string into city, stateAbbr, stateName, and mode flags.
 */
export function parseLocationQuery(rawQuery = '') {
  const raw = String(rawQuery || '').trim();
  const q = raw.toLowerCase();
  if (!q || q === 'any' || q === 'all' || q === 'tbd' || q === 'n/a') {
    return { isEmpty: true, isRemote: false, city: '', stateAbbr: '', stateName: '', isStateOnly: false, raw };
  }

  const isRemoteOnly = /^(?:remote(?:\s*\(us\))?|remote\s*\/\s*us|us\s*\/\s*remote|united\s+states|usa|nationwide)$/i.test(q);
  if (isRemoteOnly) {
    return { isEmpty: false, isRemote: true, city: '', stateAbbr: '', stateName: '', isStateOnly: false, raw };
  }

  const clean = q
    .replace(/\((?:remote|hybrid|onsite|on-site|us)\)/gi, '')
    .replace(/\(([a-z]{2})\)/gi, ', $1')
    .replace(/\s+/g, ' ')
    .trim();

  const parts = clean.split(',').map(p => p.trim()).filter(Boolean);

  if (parts.length >= 2) {
    const first = parts[0];
    const second = parts[1].replace(/\s+remote.*$/i, '').trim();
    const abbrFromSecond = US_STATE_TO_ABBR[second] || (US_ABBR_TO_STATE[second] ? second : '');
    const nameFromSecond = abbrFromSecond ? US_ABBR_TO_STATE[abbrFromSecond] : '';

    // Handle "Wisconsin, WI" or "Wisconsin (WI)" normalized to parts
    if (abbrFromSecond && (first === nameFromSecond || first === abbrFromSecond)) {
      return {
        isEmpty: false,
        isRemote: /\bremote\b/i.test(q),
        city: '',
        stateAbbr: abbrFromSecond,
        stateName: nameFromSecond,
        isStateOnly: true,
        raw
      };
    }

    const abbr = abbrFromSecond || CITY_TO_STATE_ABBR[first] || '';
    const stateName = abbr ? US_ABBR_TO_STATE[abbr] : second;
    return {
      isEmpty: false,
      isRemote: /\bremote\b/i.test(q),
      city: first,
      stateAbbr: abbr,
      stateName,
      isStateOnly: false,
      raw
    };
  }

  const single = parts[0] || '';
  if (US_ABBR_TO_STATE[single]) {
    return {
      isEmpty: false,
      isRemote: false,
      city: '',
      stateAbbr: single,
      stateName: US_ABBR_TO_STATE[single],
      isStateOnly: true,
      raw
    };
  }
  if (US_STATE_TO_ABBR[single]) {
    return {
      isEmpty: false,
      isRemote: false,
      city: '',
      stateAbbr: US_STATE_TO_ABBR[single],
      stateName: single,
      isStateOnly: true,
      raw
    };
  }

  const inferredAbbr = CITY_TO_STATE_ABBR[single] || '';
  return {
    isEmpty: false,
    isRemote: /\bremote\b/i.test(q),
    city: single,
    stateAbbr: inferredAbbr,
    stateName: inferredAbbr ? US_ABBR_TO_STATE[inferredAbbr] : '',
    isStateOnly: false,
    raw
  };
}

/**
 * Extracts structured US State metadata from a requisition object for 1-click State + Relocation presets.
 */
export function resolveJobStateInfo(job) {
  if (!job) return { city: '', stateAbbr: '', stateName: '', stateDisplay: '', isRemote: false };
  const parsed = parseLocationQuery(job.location || '');
  if (parsed.stateAbbr) {
    const st = STATE_BY_ABBR[parsed.stateAbbr];
    return {
      city: parsed.city ? parsed.city.replace(/\b\w/g, c => c.toUpperCase()) : '',
      stateAbbr: st.abbr,
      stateName: st.name,
      stateDisplay: `${st.name} (${st.abbr})`,
      isRemote: parsed.isRemote
    };
  }

  const desc = String(job.rawDescription || job.fullDescription || job.description || '').slice(0, 1200);
  const citySt = desc.match(/\b([A-Z][a-zA-Z\s]{2,18}),\s*([A-Z]{2})\b/);
  if (citySt && US_ABBR_TO_STATE[citySt[2].toLowerCase()]) {
    const st = STATE_BY_ABBR[citySt[2].toLowerCase()];
    return {
      city: citySt[1].trim(),
      stateAbbr: st.abbr,
      stateName: st.name,
      stateDisplay: `${st.name} (${st.abbr})`,
      isRemote: parsed.isRemote
    };
  }

  return { city: '', stateAbbr: '', stateName: '', stateDisplay: '', isRemote: parsed.isRemote };
}

/**
 * Detects whether a candidate is explicitly willing to relocate, explicitly local-only, or US-remote flexible.
 */
export function analyzeCandidateRelocation(cand = {}, extraText = '') {
  const rawReloc = cand.relocationExplicit !== undefined
    ? cand.relocationExplicit
    : (cand.relocation ?? cand.openToRelocation ?? cand.willingToRelocate ?? null);

  if (rawReloc === false || /^(?:no|false|none|never|not\s+willing|local\s+only)$/i.test(String(rawReloc || '').trim())) {
    return { isExplicitNo: true, isExplicitYes: false, isUsFlexible: false };
  }

  const explicitYesFromField =
    rawReloc === true ||
    /^(?:yes|true|open|willing|relocat\w*|anywhere|nationwide|any)$/i.test(String(rawReloc || '').trim());

  const text = [
    cand.summary,
    cand.resumeSnippet,
    cand.resumeText,
    cand.resume_text,
    extraText
  ].filter(Boolean).join(' ');

  if (/\b(?:not\s+open\s+to\s+relocat\w*|no\s+relocation|unable\s+to\s+relocat\w*|local\s+candidates?\s+only)\b/i.test(text)) {
    return { isExplicitNo: true, isExplicitYes: false, isUsFlexible: false };
  }

  const explicitYesFromText = /\b(?:willing\s+to\s+relocat\w*|open\s+(?:to|for)\s+relocat\w*|relocation\s*:\s*yes|available\s+for\s+relocat\w*|relocat(?:e|ing)\s+(?:anywhere|nationwide|across\s+us|open)|open\s+to\s+work\s+anywhere)\b/i.test(text);

  const locStr = String(cand.location || cand.currentLocation || '').trim();
  const isUsFlexible = /^(?:remote|remote\s*\/\s*us|us\s*\/\s*remote|united\s+states|usa|nationwide|anywhere|remote\s*\(us\))$/i.test(locStr);

  return {
    isExplicitNo: false,
    isExplicitYes: explicitYesFromField || explicitYesFromText,
    isUsFlexible
  };
}

function testStateMatch(profileText, fullText, stateAbbr, stateName, includeStateCities = true) {
  const abbrLower = String(stateAbbr || '').toLowerCase();
  const nameLower = String(stateName || '').toLowerCase();

  let matched = false;
  if (nameLower) {
    const nameRx = new RegExp(`\\b${escapeRegexShared(nameLower)}\\b`, 'i');
    if (nameRx.test(fullText)) matched = true;
  }

  if (!matched && abbrLower) {
    // Profile location may have lowercase ("madison, wi"); full resume requires UPPERCASE ("WI")
    // so English words like "in", "or", "me", "ok", "hi", "la", "id", "de" never false-match!
    const profileAbbrRx = new RegExp(`(?:^|[\\s,(/\\-])${escapeRegexShared(abbrLower)}(?:$|[\\s,)/.\\-\\d])`, 'i');
    const strictUpperAbbrRx = new RegExp(`(?:^|[\\s,(/\\-])${escapeRegexShared(abbrLower.toUpperCase())}(?:$|[\\s,)/.\\-\\d])`);
    if (profileAbbrRx.test(profileText) || strictUpperAbbrRx.test(fullText)) {
      matched = true;
    }
  }

  if (!matched && includeStateCities && abbrLower && STATE_BY_ABBR[abbrLower]) {
    for (const cityEntry of STATE_BY_ABBR[abbrLower].cities) {
      const cityName = cityEntry.split(',')[0].trim();
      if (cityName.length >= 4) {
        const cityRx = new RegExp(`\\b${escapeRegexShared(cityName)}\\b`, 'i');
        if (cityRx.test(profileText)) {
          matched = true;
          break;
        }
      }
    }
  }

  return matched;
}

/**
 * Evaluates whether a candidate matches the Location + State-Wide + Relocation filters.
 * Never drops local/in-state candidates when Relocation is toggled on.
 */
export function evaluateCandidateLocationMatch(cand, rawQuery = '', options = {}) {
  const { cachedResumeText = '', stateWide = false, includeRelocation = false } = options;
  const parsed = parseLocationQuery(rawQuery);
  const reloc = analyzeCandidateRelocation(cand, cachedResumeText);

  const profileLoc = [
    cand.location,
    cand.currentLocation,
    cand.city,
    cand.state
  ].filter(Boolean).join(' ');

  const fullHaystack = [
    profileLoc,
    cand.currentRole,
    cand.company,
    cand.summary,
    cand.resumeSnippet,
    cand.resumeText,
    cand.resume_text,
    cachedResumeText
  ].filter(Boolean).join(' ');

  if (parsed.isEmpty) {
    if (!includeRelocation) {
      return { matches: true, tier: 'all', label: '' };
    }
    if (reloc.isExplicitNo) {
      return { matches: false, tier: 'none', label: '' };
    }
    if (reloc.isExplicitYes) {
      return { matches: true, tier: 'relocation', label: 'Open to Relocate' };
    }
    if (reloc.isUsFlexible) {
      return { matches: true, tier: 'remote_us', label: 'Remote / US' };
    }
    return { matches: false, tier: 'none', label: '' };
  }

  if (parsed.isRemote) {
    const mentionsRemote = /\bremote\b/i.test(fullHaystack) || reloc.isUsFlexible;
    if (mentionsRemote) {
      return { matches: true, tier: 'remote_us', label: 'Remote' };
    }
    if (includeRelocation && !reloc.isExplicitNo && reloc.isExplicitYes) {
      return { matches: true, tier: 'relocation', label: 'Open to Relocate' };
    }
    return { matches: false, tier: 'none', label: '' };
  }

  // City + State vs State-Wide evaluation
  let directMatch = false;
  let matchTier = 'state';

  if (parsed.isStateOnly || (stateWide && parsed.stateAbbr)) {
    directMatch = testStateMatch(profileLoc, fullHaystack, parsed.stateAbbr, parsed.stateName, true);
    matchTier = parsed.city && new RegExp(`\\b${escapeRegexShared(parsed.city)}\\b`, 'i').test(fullHaystack)
      ? 'local'
      : 'state';
  } else if (parsed.city && parsed.stateAbbr) {
    const cityOk = new RegExp(`\\b${escapeRegexShared(parsed.city)}\\b`, 'i').test(fullHaystack);
    const stateOk = testStateMatch(profileLoc, fullHaystack, parsed.stateAbbr, parsed.stateName, false);
    directMatch = cityOk && stateOk;
    matchTier = 'local';
  } else if (parsed.city) {
    directMatch = parsed.city.length >= 2 && new RegExp(`\\b${escapeRegexShared(parsed.city)}\\b`, 'i').test(fullHaystack);
    matchTier = 'local';
  }

  if (directMatch) {
    const abbrUpper = parsed.stateAbbr ? parsed.stateAbbr.toUpperCase() : '';
    const label = matchTier === 'local'
      ? (abbrUpper ? `Local (${abbrUpper})` : 'Local Match')
      : (abbrUpper ? `In-State (${abbrUpper})` : 'In-State');
    return { matches: true, tier: matchTier, label };
  }

  if (includeRelocation && !reloc.isExplicitNo) {
    if (reloc.isExplicitYes) {
      return { matches: true, tier: 'relocation', label: 'Open to Relocate' };
    }
    if (reloc.isUsFlexible) {
      return { matches: true, tier: 'remote_us', label: 'Remote / US' };
    }
  }

  return { matches: false, tier: 'none', label: '' };
}

// ─── Role & Skill Synonym Tables for Broad Boolean Generation ────────────────

const ROLE_SYNONYM_GROUPS = [
  {
    match: /\b(?:dot\s*net|\.net|asp\.net|c#|c\s*sharp)\b/i,
    terms: ['.NET Developer', '.NET', 'ASP.NET', 'C#', 'Full Stack Developer']
  },
  {
    match: /\b(?:java|j2ee|spring\s*boot)\b/i,
    terms: ['Java Developer', 'Java', 'Full Stack Developer', 'Software Engineer', 'Backend Developer']
  },
  {
    match: /\b(?:programmer\s+analyst|application\s+developer|applications?\s+development)\b/i,
    terms: ['Programmer Analyst', 'Application Developer', 'Software Developer', 'Software Engineer', 'Systems Analyst']
  },
  {
    match: /\b(?:business\s+systems?\s+analyst|business\s+analyst|bsa)\b/i,
    terms: ['Business Analyst', 'Business Systems Analyst', 'Systems Analyst', 'BSA', 'Product Analyst']
  },
  {
    match: /\b(?:project\s+manager|program\s+manager|scrum\s+master)\b/i,
    terms: ['Project Manager', 'Program Manager', 'IT Project Manager', 'Scrum Master']
  },
  {
    match: /\b(?:data\s+warehouse|data\s+analyst|bi\s+developer|business\s+intelligence)\b/i,
    terms: ['Data Analyst', 'Data Warehouse', 'BI Developer', 'Business Intelligence', 'SQL Developer']
  },
  {
    match: /\b(?:data\s+engineer|etl|big\s+data)\b/i,
    terms: ['Data Engineer', 'ETL Developer', 'Big Data Engineer', 'Data Pipeline']
  },
  {
    match: /\b(?:devops|site\s+reliability|sre|cloud\s+engineer|infrastructure\s+.*architect|solutions?\s+architect)\b/i,
    terms: ['DevOps Engineer', 'Cloud Engineer', 'Solutions Architect', 'Infrastructure Architect', 'Systems Engineer']
  },
  {
    match: /\b(?:network\s+admin|systems?\s+admin|sysadmin)\b/i,
    terms: ['Network Administrator', 'Systems Administrator', 'System Administrator', 'Network Engineer']
  },
  {
    match: /\b(?:security|cybersecurity|infosec|information\s+security)\b/i,
    terms: ['Security Analyst', 'Security Specialist', 'Cybersecurity', 'Information Security']
  },
  {
    match: /\b(?:qa|quality\s+assurance|tester|sdet|test\s+engineer|ada\s+tester)\b/i,
    terms: ['QA Analyst', 'QA Engineer', 'Quality Assurance', 'SDET', 'Test Engineer']
  },
  {
    match: /\b(?:salesforce)\b/i,
    terms: ['Salesforce Developer', 'Salesforce', 'Salesforce Administrator']
  },
  {
    match: /\b(?:dynamics\s*365|d365|power\s*platform|power\s*apps)\b/i,
    terms: ['Dynamics 365', 'Power Platform', 'Power Apps', 'CRM Developer']
  },
  {
    match: /\b(?:generative\s+ai|ai\s+.*engineer|ai\s+.*developer|machine\s+learning|llm)\b/i,
    terms: ['AI Engineer', 'Generative AI', 'Machine Learning', 'Python Developer', 'LLM']
  },
  {
    match: /\b(?:helpdesk|help\s+desk|desktop\s+support|technician|it\s+support)\b/i,
    terms: ['Helpdesk', 'Desktop Support', 'IT Support', 'Technical Support', 'Systems Technician']
  },
  {
    match: /\b(?:full\s*stack|software\s+engineer|software\s+developer|web\s+developer)\b/i,
    terms: ['Software Engineer', 'Software Developer', 'Full Stack Developer', 'Web Developer']
  }
];

const SKILL_SYNONYM_MAP = [
  { test: /^(?:\.net(?:\s+core)?|asp\.net(?:\s+core)?|vb\.net)$/i, synonyms: ['.NET', 'ASP.NET', '.NET Core', 'C#'] },
  { test: /^(?:c#|microsoft\s+c#.*)$/i, synonyms: ['C#', '.NET', 'C Sharp'] },
  { test: /^(?:java(?:\s*\d+)?|j2ee)$/i, synonyms: ['Java', 'Spring Boot', 'J2EE'] },
  { test: /^spring\s*(?:boot|framework|security)?$/i, synonyms: ['Spring Boot', 'Spring', 'Java'] },
  { test: /^(?:sql\s*server|mssql|t-sql|tsql)$/i, synonyms: ['SQL Server', 'MSSQL', 'SQL'] },
  { test: /^(?:postgres|postgresql)$/i, synonyms: ['PostgreSQL', 'Postgres', 'SQL'] },
  { test: /^(?:javascript|js)$/i, synonyms: ['JavaScript', 'TypeScript', 'JS'] },
  { test: /^(?:react|reactjs|react\.js)$/i, synonyms: ['React', 'ReactJS', 'JavaScript'] },
  { test: /^(?:angular|angularjs)$/i, synonyms: ['Angular', 'TypeScript'] },
  { test: /^(?:node|nodejs|node\.js)$/i, synonyms: ['Node.js', 'NodeJS', 'JavaScript'] },
  { test: /^(?:aws|amazon\s+web\s+services)$/i, synonyms: ['AWS', 'Amazon Web Services'] },
  { test: /^(?:azure|microsoft\s+azure)$/i, synonyms: ['Azure', 'Microsoft Azure'] },
  { test: /^(?:gcp|google\s+cloud)$/i, synonyms: ['GCP', 'Google Cloud'] },
  { test: /^(?:kubernetes|k8s)$/i, synonyms: ['Kubernetes', 'K8s', 'EKS', 'AKS', 'Docker'] },
  { test: /^(?:power\s*bi|powerbi)$/i, synonyms: ['Power BI', 'PowerBI', 'SQL'] },
  { test: /^(?:rest|restful\s*(?:apis?|web\s*services)?|web\s*api)$/i, synonyms: ['REST', 'RESTful', 'Web API', 'API'] },
  { test: /^(?:ci\/cd|cicd)$/i, synonyms: ['CI/CD', 'Jenkins', 'Azure DevOps', 'GitHub Actions'] },
  { test: /^(?:business\s+analysis|requirements\s+gathering)$/i, synonyms: ['Business Analysis', 'Requirements', 'BRD', 'Agile'] },
  { test: /^(?:project\s+management|program\s+management)$/i, synonyms: ['Project Management', 'Program Management', 'Agile', 'Scrum'] },
  { test: /^(?:etl|azure\s+data\s+factory|adf)$/i, synonyms: ['ETL', 'Azure Data Factory', 'Data Pipeline', 'SQL'] },
  { test: /^(?:network\s+design|network\s+security|network\s+troubleshooting|networking)$/i, synonyms: ['Networking', 'Network', 'Firewall', 'TCP/IP'] },
  { test: /^(?:active\s+directory|microsoft\s*o365|o365)$/i, synonyms: ['Active Directory', 'O365', 'Office 365', 'Windows'] }
];

const DESCRIPTION_SKILL_EXTRACTORS = [
  'Java', 'Spring Boot', '.NET', 'ASP.NET', 'C#', 'Python', 'React', 'Angular', 'Node.js',
  'TypeScript', 'JavaScript', 'SQL Server', 'PostgreSQL', 'Oracle', 'Snowflake', 'AWS',
  'Azure', 'GCP', 'Kubernetes', 'Docker', 'Terraform', 'Salesforce', 'Dynamics 365',
  'Power BI', 'Tableau', 'Kafka', 'REST', 'Microservices', 'Agile', 'Scrum', 'DevOps',
  'Active Directory', 'HIPAA', 'HL7'
];

/**
 * Strips state agency prefixes, tracking IDs, grade letters, Roman numerals, and repost tags
 * so Boolean queries match real resume titles instead of internal requisition codes.
 */
export function extractCleanRoleTitles(rawTitle = '') {
  if (!rawTitle) return ['Specialist'];

  let clean = String(rawTitle)
    // Remove bracketed/parenthesized metadata like (816230), (DHS - OIT), [Contract]
    .replace(/\s*\(.*?\)/g, '')
    .replace(/\s*\[.*?\]/g, '')
    // Remove leading requisition numbers or state agency prefixes (e.g. "VITA - ", "DOAS ", "DHS - ", "#159325 — ")
    .replace(/^[#\d\s–—-]+\s*[—–-]\s*/g, '')
    .replace(/^(?:req|requisition)\s*#?\s*\d+\s*[:\-–—]?\s*/i, '')
    .replace(/^(?:(?:NC|SC|VA|WI|MI|OH|FL|TX|GA|NY)\s+)?(?:VITA|DOAS|SCDHHS|NCDHHS|DHHS|DHS|NYS\s*ITS|ODJFS|TDH|VDH|DIT)\s*[-–—:\s]+/i, '')
    // Remove trailing tracking codes like "- PR1095544-R219228", "- 537701800R", "- UTA-JB", "- Repost"
    .replace(/\s*[-–—|#:]*\s*(?:PR\d+[-A-Z0-9]*|\d{5,}[A-Z]*|UTA-[A-Z]+|Repost|Re-post)\s*$/gi, '')
    .replace(/\s*[-–—|#:]\s*(?:req|requisition|id|no)?\s*\d+.*$/i, '')
    // Remove trailing work-type or generic level postfixes
    .replace(/\s*[-–—|]\s*(?:contract|c2c|w2|remote|hybrid|onsite|full\s*time|part\s*time|urgent|open|advanced|expert|intermediate|entry)\b.*$/i, '')
    .replace(/\s*[-–—]\s*(?:Programmer|Level)\s*\d+\s*[-–—]\s*/i, ' ')
    .replace(/\s*[-–—]\s*(?:Project\s*Lead|Team\s*Lead)\s*$/i, '')
    .trim();

  // Strip standalone level numerals, Roman tiers, and grade letters ("5", "III", "IV/Sr.", "C - Advanced")
  clean = clean
    .replace(/\b(?:Level\s*)?(?:I{1,3}|IV|VI?|[1-6])(?:\s*\/\s*(?:Sr\.?|Jr\.?|Lead))?(?=\s|$|[/,\-–—])/gi, '')
    .replace(/\b(?:Senior|Sr\.?|Junior|Jr\.?|Certified|Principal|Staff|Lead|Expert|Advanced)(?=\s|$|[/,\-–—])/gi, '')
    .replace(/\s+[A-C]\s*$/g, '')
    .replace(/[\s.\-–—/]+$/g, '')
    .replace(/^[\s.\-–—/]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!clean) clean = String(rawTitle).replace(/\([^)]*\)/g, '').trim() || 'Specialist';

  const parts = clean
    .split(/[/|,]+/)
    .map(s => s.trim())
    .filter(s => s.length >= 3 && !/^(?:sr|jr|lead|repost|advanced|expert)$/i.test(s));

  if (parts.length > 1) {
    return Array.from(new Set(parts));
  }

  const compoundMatch = clean.match(/^(.*?Specialist|.*?Architect|.*?Lead|.*?Engineer|.*?Developer)\s+(Systems\s+Administrator|Administrator|Manager|Analyst|Consultant.*)$/i);
  if (compoundMatch) {
    return [compoundMatch[1].trim(), compoundMatch[2].trim()];
  }

  return [clean];
}

function expandBroadRoleTerms(cleanTitles = [], skills = [], rawTitle = '') {
  const result = [];
  const pushUnique = (val) => {
    const v = String(val || '').trim();
    if (!v || v.length < 2) return;
    if (!result.some(x => x.toLowerCase() === v.toLowerCase())) {
      result.push(v);
    }
  };

  const genericTitles = new Set(['specialist', 'technician', 'consultant', 'analyst', 'developer', 'engineer', 'manager']);

  for (const t of cleanTitles) {
    if (!genericTitles.has(t.toLowerCase())) {
      pushUnique(t);
    }
  }

  const contextStr = `${rawTitle} ${cleanTitles.join(' ')} ${skills.join(' ')}`;
  for (const grp of ROLE_SYNONYM_GROUPS) {
    if (grp.match.test(contextStr)) {
      grp.terms.forEach(pushUnique);
    }
  }

  if (result.length === 0) {
    cleanTitles.forEach(pushUnique);
  }

  return result.slice(0, 6);
}

function expandSkillTerms(skills = [], maxExpanded = 8) {
  const out = [];
  const pushUnique = (val) => {
    const v = String(val || '').trim();
    if (!v) return;
    if (!out.some(x => x.toLowerCase() === v.toLowerCase())) {
      out.push(v);
    }
  };

  for (const rawSkill of skills) {
    const clean = safeSkillLabelShared(rawSkill);
    if (!clean) continue;
    pushUnique(clean);
    for (const rule of SKILL_SYNONYM_MAP) {
      if (rule.test.test(clean)) {
        rule.synonyms.forEach(pushUnique);
      }
    }
  }

  return out.slice(0, maxExpanded);
}

function extractFallbackSkillsFromDescription(description = '', existingSkills = []) {
  const desc = String(description || '');
  if (!desc || existingSkills.length >= 4) return existingSkills;
  const out = [...existingSkills];
  for (const kw of DESCRIPTION_SKILL_EXTRACTORS) {
    if (out.length >= 6) break;
    const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegexShared(kw)}(?:$|[^a-z0-9])`, 'i');
    if (rx.test(desc) && !out.some(s => s.toLowerCase() === kw.toLowerCase())) {
      out.push(kw);
    }
  }
  return out;
}

/**
 * Generates 3 Boolean search variants with Broad Match as the default (Variant 1).
 */
export function generateBooleanVariants(rawRoleTitle, mustHaveSkills = [], altTitles = [], location = 'Columbia, SC', description = '') {
  const cleanTitles = extractCleanRoleTitles(rawRoleTitle);
  const rawSkills = (mustHaveSkills || []).map(safeSkillLabelShared).filter(Boolean);
  const effectiveSkills = extractFallbackSkillsFromDescription(description, rawSkills);

  const broadRoleTerms = expandBroadRoleTerms(
    Array.from(new Set([...cleanTitles, ...(altTitles || [])])),
    effectiveSkills,
    rawRoleTitle
  );
  const expandedSkills = expandSkillTerms(effectiveSkills, 8);

  const locInfo = parseLocationQuery(location);
  const stateAbbr = (locInfo.stateAbbr || 'SC').toUpperCase();
  const stateName = locInfo.stateName
    ? locInfo.stateName.replace(/\b\w/g, c => c.toUpperCase())
    : 'South Carolina';

  // Variant 1 (Default): Broad Role Synonyms + Expanded Skills
  const broadRoleClause = broadRoleTerms.map(t => `"${t}"`).join(' OR ');
  const broadSkillClause = expandedSkills.length > 0
    ? ` AND (${expandedSkills.map(s => `"${s}"`).join(' OR ')})`
    : '';
  const query1 = `(${broadRoleClause})${broadSkillClause}`;

  // Variant 2: Core Focus (Clean Primary Role + Top Required Skills)
  const coreRoles = Array.from(new Set([...cleanTitles, ...broadRoleTerms.slice(0, 2)])).slice(0, 3);
  const coreRoleClause = coreRoles.map(t => `"${t}"`).join(' OR ');
  const topCoreSkills = effectiveSkills.slice(0, 3);
  const coreSkillClause = topCoreSkills.length > 0
    ? ` AND (${topCoreSkills.map(s => `"${s}"`).join(' OR ')})`
    : '';
  const query2 = `(${coreRoleClause})${coreSkillClause}`;

  // Variant 3: State + Relocation Proximity
  const relocLocTerms = locInfo.stateAbbr
    ? `"${stateName}" OR "${stateAbbr}" OR "Relocate" OR "Relocation" OR "Remote"`
    : `"Remote" OR "Relocate" OR "Relocation"`;
  const topSkillsForLoc = expandSkillTerms(effectiveSkills.slice(0, 3), 5);
  const locSkillClause = topSkillsForLoc.length > 0
    ? ` AND (${topSkillsForLoc.map(s => `"${s}"`).join(' OR ')})`
    : '';
  const query3 = `(${broadRoleClause}) AND (${relocLocTerms})${locSkillClause}`;

  return [
    {
      id: 'variant_1',
      shortLabel: 'Broad',
      name: 'Broad Match (Recommended)',
      description: 'Expands role titles, seniority tiers, and tech stack synonyms for maximum recall',
      query: query1
    },
    {
      id: 'variant_2',
      shortLabel: 'Core',
      name: 'Core Role Focus',
      description: 'Targets clean primary titles and core required skills',
      query: query2
    },
    {
      id: 'variant_3',
      shortLabel: 'State+Reloc',
      name: 'State + Relocation',
      description: 'Matches candidates in the target state, open to relocate, or Remote US',
      query: query3
    }
  ];
}

export function buildStrictPhraseRegex(phrase = '') {
  const cleaned = String(phrase || '')
    .toLowerCase()
    .replace(/\s*[-–—#:]\s*(?:req|requisition|id|no)?\s*\d+.*$/i, '')
    .replace(/[^a-z0-9\s.#+-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;
  const words = cleaned.split(' ').filter(Boolean);
  if (words.length === 0) return null;
  const wordPatterns = words.map(w => {
    const esc = escapeRegexShared(w);
    if (/^[a-z]{4,}$/.test(w)) {
      const stem = w.endsWith('s') ? escapeRegexShared(w.slice(0, -1)) : esc;
      return `${stem}s?`;
    }
    return esc;
  });
  const joiner = wordPatterns.join('[\\s,/\\-]+');
  return new RegExp(`(?:^|[^a-z0-9])${joiner}(?:$|[^a-z0-9])`, 'i');
}

const NON_SKILL_ROLE_LABELS = new Set([
  'business analyst',
  'product owner',
  'scrum master',
  'project manager',
  'program manager',
  'data engineer',
  'software engineer',
  'java developer',
  'full stack developer'
]);

/**
 * Removes polluted job-title labels from candidate skills when the candidate's own headline role
 * does not match that title (prevents email-scraper cross-role tag pollution).
 */
export function sanitizeCandidateSkills(skills = [], candTitleText = '') {
  const arr = Array.isArray(skills)
    ? skills.map(safeSkillLabelShared).filter(Boolean)
    : String(skills || '').split(/[,;|]/).map(s => s.trim()).filter(Boolean);
  const titleLower = String(candTitleText || '').toLowerCase();
  if (!titleLower) return arr;

  return arr.filter(sk => {
    const low = sk.toLowerCase().trim();
    if (!NON_SKILL_ROLE_LABELS.has(low)) return true;
    // Keep only if the candidate's headline actually reflects this role (or generic/no title)
    if (titleLower.includes(low)) return true;
    if (low === 'business analyst' && /\b(?:business\s*(?:systems?\s*)?analyst|systems?\s*analyst|bsa|product\s*analyst)\b/i.test(titleLower)) return true;
    if (low === 'data engineer' && /\b(?:data\s+engineer|etl|big\s+data)\b/i.test(titleLower)) return true;
    if (low === 'scrum master' && /\b(?:scrum\s+master|agile\s+coach|project\s+manager|program\s+manager)\b/i.test(titleLower)) return true;
    if (low === 'product owner' && /\b(?:product\s+owner|product\s+manager|business\s+analyst)\b/i.test(titleLower)) return true;
    return false;
  });
}

function stripCollaborationRoleFalsePositives(text = '') {
  return String(text || '')
    // Prevent "collaborated with Business Analysts, Product Owners..." from false-matching role Boolean queries
    .replace(/\b(?:collaborat\w*|work(?:ed|ing)?|partner\w*|interact\w*|coordinat\w*|liais\w*|communicat\w*|assist\w*|align\w*|interfac\w*|consult\w*|support\w*|engag\w*|report\w*)\s+(?:closely\s+|directly\s+)?(?:with|alongside|along\s+with|to|for)\s+(?:the\s+|our\s+|various\s+|multiple\s+|cross-functional\s+|qa,?\s+|developers?,?\s+|architects?,?\s+|product\s+owners?,?\s+|scrum\s+masters?,?\s+|and\s+){0,5}(?:business\s+(?:systems?\s+)?analysts?|systems?\s+analysts?|product\s+owners?|scrum\s+masters?|project\s+managers?|qa\s+(?:engineers?|analysts?|team))\b/gi, ' ')
    // Prevent banking compliance acronym "BSA/AML" from false-matching Business Systems Analyst ("BSA")
    .replace(/\bbsa\s*\/\s*aml\b/gi, 'aml')
    .replace(/\baml\s*\/\s*bsa\b/gi, 'aml');
}

const ROLE_FAMILY_RULES = [
  { family: 'business_analyst', rx: /\b(?:business\s+systems?\s+analyst|business\s+process\s+analyst|technical\s+business\s+analyst|business\s+analyst|functional\s+analyst|requirements?\s+analyst|product\s+analyst|\bbsa\b)\b/i },
  { family: 'project_mgr', rx: /\b(?:project\s+manager|program\s+manager|scrum\s+master|delivery\s+manager|product\s+owner|product\s+manager|project\s+lead|\bpmo\b)\b/i },
  { family: 'qa_test', rx: /\b(?:qa\s+analyst|qa\s+engineer|qa\s+lead|quality\s+assurance|\bsdet\b|test\s+engineer|automation\s+tester|ada\s+tester)\b/i },
  { family: 'data_bi', rx: /\b(?:data\s+engineer|etl\s+developer|big\s+data|data\s+warehouse|data\s+analyst|bi\s+developer|power\s+bi|tableau|business\s+intelligence|data\s+scientist|data\s+architect)\b/i },
  { family: 'devops_cloud', rx: /\b(?:devops|\bsre\b|site\s+reliability|cloud\s+engineer|cloud\s+architect|platform\s+engineer|infrastructure\s+(?:solutions?\s+)?architect)\b/i },
  { family: 'network_admin', rx: /\b(?:network\s+admin|systems?\s+admin|sysadmin|network\s+engineer|helpdesk|help\s+desk|desktop\s+support|it\s+support|technician)\b/i },
  { family: 'security', rx: /\b(?:security\s+(?:analyst|specialist|engineer|architect)|cybersecurity|infosec|information\s+security)\b/i },
  { family: 'salesforce', rx: /\bsalesforce\b/i },
  { family: 'dynamics', rx: /\b(?:dynamics\s*365|\bd365\b|power\s*platform|power\s*apps)\b/i },
  { family: 'ai_ml', rx: /\b(?:generative\s+ai|\bai\b.*(?:engineer|developer)|machine\s+learning|\bllm\b)\b/i },
  { family: 'java_dev', rx: /\b(?:java\b.*(?:developer|engineer|architect|full[\s-]*stack|backend)|j2ee|spring\s*boot)\b/i },
  { family: 'dotnet_dev', rx: /(?:\.net|dot\s*net|asp\.net|c#)\b/i },
  { family: 'software_dev', rx: /\b(?:software\s+engineer|software\s+developer|full[\s-]*stack\s+developer|application\s+developer|programmer\s+analyst|web\s+developer|frontend\s+developer|backend\s+developer|python\s+developer|react\s+developer|angular\s+developer|node\.?js\s+developer)\b/i }
];

const COMPATIBLE_ROLE_FAMILIES = {
  business_analyst: ['project_mgr'],
  project_mgr: ['business_analyst'],
  qa_test: ['business_analyst'],
  data_bi: ['ai_ml', 'software_dev'],
  devops_cloud: ['software_dev', 'network_admin'],
  network_admin: ['devops_cloud', 'security'],
  security: ['network_admin', 'devops_cloud'],
  salesforce: ['business_analyst', 'software_dev'],
  dynamics: ['business_analyst', 'dotnet_dev'],
  ai_ml: ['data_bi', 'software_dev'],
  java_dev: ['software_dev'],
  dotnet_dev: ['software_dev'],
  software_dev: ['java_dev', 'dotnet_dev', 'devops_cloud', 'ai_ml']
};

export function classifyRoleFamily(titleText = '', skillsArr = []) {
  const titleStr = String(titleText || '').trim();
  for (const rule of ROLE_FAMILY_RULES) {
    if (rule.rx.test(titleStr)) return rule.family;
  }
  const skillsStr = Array.isArray(skillsArr) ? skillsArr.join(' ') : String(skillsArr || '');
  if (skillsStr) {
    if (/\b(?:java|spring\s*boot|j2ee)\b/i.test(skillsStr)) return 'java_dev';
    if (/(?:\.net|asp\.net|c#)/i.test(skillsStr)) return 'dotnet_dev';
    if (/\b(?:business\s+analysis|requirements\s+gathering|brd|frd)\b/i.test(skillsStr)) return 'business_analyst';
  }
  return 'general';
}

function candidateHasExplicitRoleEvidence(cand, targetFamily, resumeText = '') {
  const rule = ROLE_FAMILY_RULES.find(r => r.family === targetFamily);
  if (!rule) return false;
  const headerText = [
    cand.title,
    cand.role,
    cand.currentRole,
    cand.previousRole,
    cand.extracted_profile?.role,
    cand.summary,
    String(resumeText || '').slice(0, 700)
  ].filter(Boolean).join('\n');
  const cleanedHeader = stripCollaborationRoleFalsePositives(headerText);
  return rule.rx.test(cleanedHeader);
}

/**
 * Evaluates Requisition-to-Candidate role family alignment and skill overlap
 * so non-matching engineering titles (e.g. Java Full Stack Developer) don't pollute Analyst searches.
 */
export function computeCandidateRequisitionFit(cand, job, cachedResumeText = '') {
  if (!cand || !job) {
    return { scoreBoost: 0, roleFit: 'neutral', isRoleMismatch: false, matchedSkillsCount: 0 };
  }

  const jobTitle = String(job.title || '');
  const jobSkills = (Array.isArray(job.skills) ? job.skills : []).map(safeSkillLabelShared).filter(Boolean);
  // Classify job primarily from title; only fall back to skills if title is generic (e.g. "Programmer Analyst 5", "Specialist")
  let reqFamily = 'general';
  for (const rule of ROLE_FAMILY_RULES) {
    if (rule.rx.test(jobTitle)) {
      if (rule.family === 'software_dev' && /\b(?:programmer\s+analyst|application\s+developer)\b/i.test(jobTitle)) {
        const skillFam = classifyRoleFamily('', jobSkills);
        reqFamily = (skillFam === 'java_dev' || skillFam === 'dotnet_dev') ? skillFam : rule.family;
      } else {
        reqFamily = rule.family;
      }
      break;
    }
  }
  if (reqFamily === 'general') {
    reqFamily = classifyRoleFamily(jobTitle, jobSkills);
  }

  const candHeadline = [cand.title, cand.role, cand.currentRole, cand.extracted_profile?.role].filter(Boolean).join(' ');
  const resumeFull = String(cachedResumeText || cand.resumeText || cand.resume_text || cand.resumeSnippet || '');

  // Classify candidate STRICTLY from headline (do NOT let polluted skills array override an explicit Java/SWE headline)
  let candFamily = 'general';
  for (const rule of ROLE_FAMILY_RULES) {
    if (rule.rx.test(candHeadline)) {
      candFamily = rule.family;
      break;
    }
  }
  // If candidate headline is generic/missing/location-noise, inspect resume header (first 500 chars)
  if (candFamily === 'general' && resumeFull) {
    const cleanHeader = stripCollaborationRoleFalsePositives(resumeFull.slice(0, 500));
    for (const rule of ROLE_FAMILY_RULES) {
      if (rule.rx.test(cleanHeader)) {
        candFamily = rule.family;
        break;
      }
    }
  }

  let roleFit = 'neutral';
  let roleScore = 4;
  let isRoleMismatch = false;
  const reqRule = ROLE_FAMILY_RULES.find(r => r.family === reqFamily);
  const headlineHasReq = Boolean(reqRule && reqRule.rx.test(candHeadline));
  const isAdjacentFamily = (COMPATIBLE_ROLE_FAMILIES[reqFamily] || []).includes(candFamily);

  if (reqFamily === 'general') {
    roleFit = 'neutral';
    roleScore = 6;
  } else if (candFamily === reqFamily || headlineHasReq) {
    roleFit = 'exact';
    roleScore = 22;
  } else if (candFamily === 'general') {
    if (candidateHasExplicitRoleEvidence(cand, reqFamily, resumeFull)) {
      roleFit = 'exact';
      roleScore = 18;
    } else {
      roleFit = 'neutral';
      roleScore = 4;
    }
  } else if (isAdjacentFamily) {
    roleFit = 'adjacent';
    roleScore = candidateHasExplicitRoleEvidence(cand, reqFamily, resumeFull) ? 14 : 8;
  } else {
    roleFit = 'mismatch';
    roleScore = -25;
    isRoleMismatch = true;
  }

  // Skill overlap bonus (0 to +12)
  const cleanCandSkills = sanitizeCandidateSkills(cand.skills, candHeadline);
  const candSkillHaystack = `${cleanCandSkills.join(' ')} ${resumeFull.slice(0, 2500)}`.toLowerCase();
  let matchedSkillsCount = 0;
  for (const sk of jobSkills) {
    const expanded = expandSkillTerms([sk], 4);
    if (expanded.some(term => candSkillHaystack.includes(term.toLowerCase()))) {
      matchedSkillsCount++;
    }
  }
  const skillRatio = jobSkills.length > 0 ? (matchedSkillsCount / jobSkills.length) : 0;
  const skillBoost = Math.round(skillRatio * 12);

  return {
    reqFamily,
    candFamily,
    roleFit,
    isRoleMismatch,
    matchedSkillsCount,
    scoreBoost: roleScore + skillBoost
  };
}

/**
 * Evaluates a Boolean query against a candidate profile + full resume text.
 * Extracts quoted phrases BEFORE converting boolean operators so words like "and"/"or" inside quotes stay intact.
 * Filters polluted role-title tags in skills and collaboration-with-BA phrasing in resumes.
 */
export function evaluateBooleanQueryShared(query, cand) {
  if (!query || !String(query).trim()) return true;
  if (!cand) return false;

  const candHeadline = [
    cand.title,
    cand.role,
    cand.currentRole,
    cand.previousRole,
    cand.extracted_profile?.role
  ].filter(Boolean).join(' ');

  const sanitizedSkills = sanitizeCandidateSkills(cand.skills, candHeadline);
  const candSkillsStr = sanitizedSkills.join(' ');
  const rawResume = String(
    cand.resumeText ||
    cand.resume_text ||
    cand.documents?.resume?.resumeText ||
    cand.legalDocs?.resume?.resumeText ||
    ''
  );
  const resumeClean = stripCollaborationRoleFalsePositives(rawResume);
  const summaryClean = stripCollaborationRoleFalsePositives(`${cand.summary || ''} ${cand.resumeSnippet || ''}`);

  const fullText = [
    cand.name,
    candHeadline,
    cand.currentCompany,
    cand.company,
    candSkillsStr,
    cand.location,
    cand.currentLocation,
    cand.experience,
    summaryClean,
    resumeClean
  ].filter(Boolean).join(' ').toLowerCase();

  const termMap = new Map();
  let termCounter = 0;

  // 1. Extract strict contiguous quoted phrases FIRST
  let expr = String(query).replace(/"([^"]+)"/g, (_, term) => {
    const key = `__T${termCounter++}__`;
    const termClean = String(term || '').toLowerCase().trim();
    const rx = buildStrictPhraseRegex(termClean);
    const found = Boolean(
      termClean && (
        (rx && rx.test(fullText)) ||
        (!rx && fullText.includes(termClean))
      )
    );
    termMap.set(key, found);
    return ` ${key} `;
  });

  // 2. Normalize Boolean operators ONLY outside quotes
  expr = expr
    .replace(/\bAND\s+NOT\b/gi, ' && ! ')
    .replace(/\bNOT\b/gi, ' && ! ')
    .replace(/\bAND\b/gi, ' && ')
    .replace(/\bOR\b/gi, ' || ')
    .trim()
    .replace(/^&&\s*/, '');

  // 3. Remaining bare keywords
  expr = expr.replace(/([a-zA-Z0-9_.#+-]+)/g, (match) => {
    if (match === '&&' || match === '||' || match.startsWith('__T')) return match;
    if (!/[a-z0-9]/i.test(match)) return ' ';
    const key = `__T${termCounter++}__`;
    const termClean = match.toLowerCase().trim();
    let found = false;
    if (termClean) {
      if (/^[a-z0-9]{1,8}$/.test(termClean)) {
        found = new RegExp(`(?:^|[^a-z0-9])${escapeRegexShared(termClean)}(?:$|[^a-z0-9])`, 'i').test(fullText);
      } else {
        found = fullText.includes(termClean);
      }
    }
    termMap.set(key, found);
    return key;
  });

  if (termMap.size === 0) return true;

  let evalExpr = expr;
  for (const [key, val] of termMap.entries()) {
    evalExpr = evalExpr.split(key).join(val ? ' true ' : ' false ');
  }

  const sanitized = evalExpr.replace(/[^truefalse&|!()\s]/g, '');
  try {
    const fn = new Function(`return Boolean(${sanitized});`);
    return fn();
  } catch (_) {
    for (const val of termMap.values()) {
      if (val) return true;
    }
    return false;
  }
}
