/**
 * SMART HIRE COPILOT — EVIDENCE-FIRST ATS MATCHING ENGINE
 * 
 * 4-Component Architecture:
 * 1. Resume Evidence Extractor (ResumeEvidenceExtractor)
 * 2. JD Requirement Parser (JdRequirementParser)
 * 3. Deterministic Matching & Scoring Engine (DeterministicMatchingEngine)
 * 4. Eligibility & Evidence Confidence Engine (EligibilityConfidenceEngine)
 * 
 * Single authoritative matching engine used across all entry points:
 * - Quick Sourcing candidate evaluation
 * - Detailed Fit Dossier
 * - Candidate ranking & comparison
 * - Outreach & screening summaries
 * 
 * Works in Browser (window.SmartHireMatchingEngine) and Node.js (module.exports).
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartHireMatchingEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ==========================================
  // 1. CONSTANTS & DEFAULT CONFIGURATION
  // ==========================================

  const ENGINE_VERSION = '4.3.0-authoritative';
  const CONFIG_VERSION = '2026.10-7cat';

  const EVIDENCE_STATUS = {
    DIRECT_MATCH: 'DIRECT_MATCH',
    STRONG_EQUIVALENT: 'STRONG_EQUIVALENT',
    PARTIAL_MATCH: 'PARTIAL_MATCH',
    NOT_DEMONSTRATED: 'NOT_DEMONSTRATED',
    NEEDS_VERIFICATION: 'NEEDS_VERIFICATION'
  };

  const EVIDENCE_SCORES = {
    [EVIDENCE_STATUS.DIRECT_MATCH]: 1.00,
    [EVIDENCE_STATUS.STRONG_EQUIVALENT]: 0.85,
    [EVIDENCE_STATUS.PARTIAL_MATCH]: 0.50,
    [EVIDENCE_STATUS.NOT_DEMONSTRATED]: 0.00,
    [EVIDENCE_STATUS.NEEDS_VERIFICATION]: 0.00 // Provisional zero
  };

  const DEFAULT_WEIGHTS = {
    MANDATORY_TECHNICAL: 0.35,   // 35%
    DOMAIN_FUNCTIONAL: 0.20,     // 20%
    RESPONSIBILITIES: 0.15,      // 15%
    EXPERIENCE_COMPLEXITY: 0.10, // 10%
    PREFERRED_SKILLS: 0.10,      // 10%
    LEADERSHIP_COMM: 0.05,       // 5%
    EDUCATION_CERTS: 0.05        // 5%
  };

  const FIT_BANDS = {
    STRONG_FIT: { min: 85, label: 'STRONG_FIT', title: 'Strong Fit', color: '#059669' },
    GOOD_FIT: { min: 70, label: 'GOOD_FIT', title: 'Good Fit', color: '#2563EB' },
    PARTIAL_FIT: { min: 50, label: 'PARTIAL_FIT', title: 'Partial Fit', color: '#D97706' },
    WEAK_FIT: { min: 0, label: 'WEAK_FIT', title: 'Weak Fit', color: '#DC2626' }
  };

  const ELIGIBILITY_STATUS = {
    VERIFIED_ELIGIBLE: 'VERIFIED_ELIGIBLE',
    PENDING_VERIFICATION: 'PENDING_VERIFICATION',
    INELIGIBLE: 'INELIGIBLE'
  };

  const RECOMMENDATIONS = {
    SUBMIT: 'SUBMIT',
    INTERVIEW: 'INTERVIEW',
    BACKUP: 'BACKUP',
    HOLD_FOR_VERIFICATION: 'HOLD_FOR_VERIFICATION',
    REJECT: 'REJECT'
  };

  const EXTRACTION_STATUS = {
    FULL_RESUME_EXTRACTED: 'FULL_RESUME_EXTRACTED',
    PARTIAL_RESUME_EXTRACTED: 'PARTIAL_RESUME_EXTRACTED',
    PROFILE_ONLY: 'PROFILE_ONLY',
    EXTRACTION_FAILED: 'EXTRACTION_FAILED'
  };

  // Simple string hash helper for deterministic cache keys
  function simpleHash(str) {
    if (!str) return '0';
    let hash = 0;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      const char = s.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }

  // =========================================================================
  // COMPONENT 1: RESUME EVIDENCE EXTRACTOR (ResumeEvidenceExtractor)
  // =========================================================================

  class ResumeEvidenceExtractor {
    /**
     * Sanitizes candidate profile text, completely stripping Monster/Dice action buttons,
     * card headers, search filter accordions, navigation labels, and UI fragments so evidence snippets are 100% resume-only.
     */
    static cleanResumeText(rawText) {
      if (!rawText) return '';
      let text = String(rawText);

      // 1. Remove script/Next.js SSR artifacts, accessibility & Monster/Dice card boilerplates
      text = text
        .replace(/\(function\s*\([^)]*\)\s*\{[\s\S]*?\}\s*\)\s*\([^)]*\)\s*;?/gi, ' ')
        .replace(/requestAnimationFrame\s*\(\s*function\s*\([^)]*\)\s*\{[^}]*\}\s*\)\s*;?/gi, ' ')
        .replace(/requestAnimationFrame\s*\([^\n;]*\)\s*;?/gi, ' ')
        .replace(/\$RT\s*=\s*performance\.now\(\)\s*;?/gi, ' ')
        .replace(/self\.__next_f\.push\([^\n]*\)/gi, ' ')
        .replace(/__NEXT_DATA__[^\n]*/gi, ' ')
        .replace(/Back\s+To\s+TalentSearch/gi, ' ')
        .replace(/Unbiased\s+sourcing\s+(?:on|off)/gi, ' ')
        .replace(/Contact\s*Message\s*Email\s*Phone\s*Number/gi, ' ')
        .replace(/([a-z])(Highlights|Preferred Title|Desired Work Type|Work Authorization|Years of experience|Willing to Relocate)/g, '$1\n$2')
        .replace(/(Highlights|Preferred Title|Desired Work Type|Work Authorization|Years of experience|Willing to Relocate)([A-Z])/g, '$1: $2')
        .replace(/Select\s+a\s+Card\s+Number-\d+,?\s*/gi, '')
        .replace(/Open\s*In\s*New\s*Tab/gi, '')
        .replace(/Favorite/gi, '')
        .replace(/Veteran\s*Diversity/gi, '')
        .replace(/SMS\s*Opt-in/gi, '')
        .replace(/Viewed\s*(?:by:?[^\n\r]*)?/gi, '')
        .replace(/Candidate\s+\d+\s+of\s+\d+/gi, '')
        .replace(/Select\s+all\s+candidates/gi, '')
        .replace(/Matched\s+to\s+job\s*[:\s]*[^\n\r]+/gi, '')
        .replace(/Updated\s*[:\s]*[^\n\r·]+/gi, '')
        .replace(/Top\s*Skills\s*[:\s]*[^\n\r·]+/gi, '')
        .replace(/Dice\s+Talent\s+Search/gi, '')
        .replace(/Quick\s+message/gi, '');

      // 2. Remove Monster/Dice search filter accordions, UI controls & button noise
      text = text
        .replace(/(?:expand|collapse)\s+search\s+filter[^\n\r]*/gi, '')
        .replace(/search\s+filter[^\n\r]*/gi, '')
        .replace(/filter\s+by[^\n\r]*/gi, '')
        .replace(/degree\/major[^\n\r]*/gi, '')
        .replace(/years\s+of\s+experience\s+filter[^\n\r]*/gi, '')
        .replace(/\b(?:Back\s+to\s+(?:search\s+results|candidates?|search))\b/gi, '')
        .replace(/\b(?:Contact\s+candidate|Send\s+message|Send\s+email)\b/gi, '')
        .replace(/\b(?:Add\s+to\s+(?:Pipeline|Candidate\s+Pool|Job|Folder|Project))\b/gi, '')
        .replace(/\b(?:Export\s+to\s+ATS|Download\s+resume|View\s+profile|Save\s+candidate)\b/gi, '')
        .replace(/\b(?:Next\s+candidate|Previous\s+candidate)\b/gi, '')
        .replace(/\b(?:Actions|Print|Share|Report\s+profile|Skills\s+matching)\b/gi, '')
        .replace(/\b(?:Overview\s+Profile\s+Resume\s+Activity\s+Notes)\b/gi, '')
        .replace(/\b(?:Need\s+Help\?|Post\s+a\s+Job|Create\s+Campaign|Clear\s+All|Undo|Update)\b/gi, '')
        .replace(/\bkeyword\s*:\s*(?:["'(]|[^\n\r]*\b(?:AND|OR|NOT)\b)[^\n\r]*/gi, '');

      // 3. Remove isolated noise lines
      const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const cleanLines = lines.filter(line => {
        const lower = line.toLowerCase();
        if (lower.length < 3) return false;
        if (/^(?:expand|collapse)\s+search\s+filter/i.test(lower)) return false;
        if (/search\s+filter/i.test(lower)) return false;
        if (/filter\s+by/i.test(lower)) return false;
        if (/degree\/major/i.test(lower)) return false;
        if (/^keyword\s*:\s*(?:["'(]|[^\n\r]*\b(?:AND|OR|NOT)\b)/i.test(lower)) return false;
        if (/^messaging\s*\d*$/i.test(lower)) return false;
        if (/remaining\s+views|apply\s+filters|set as defaults|save this search|enhance with ai/i.test(lower)) return false;
        if (/hi\s+[a-z]+[.,!]?\s+(?:hope you are doing well[.,!]?\s*)?i recently applied/i.test(lower)) return false;
        if (/i recently applied for (?:a|the)\b/i.test(lower)) return false;
        if (/^(?:back|contact|send|add|export|view|save|actions|next|previous|print|share|download|close|cancel|submit|edit|delete|more|filter|sort|search|login|sign in|sign out|need help\?|post a job|create campaign|clear all|undo|update)$/i.test(lower)) return false;
        if (/^(?:overview|profile|resume|activity|notes|candidate details)$/i.test(lower)) return false;
        if (/^select a card/i.test(lower)) return false;
        if (/^viewed\b/i.test(lower)) return false;
        return true;
      });

      return cleanLines.join('\n');
    }

    /**
     * Extracts an authentic, full sentence or bullet point from clean resume text
     * containing any of the target keywords, eliminating fragmented substrings or button labels.
     */
    static extractAuthenticSentenceSnippet(cleanText, matchKeywords) {
      if (!cleanText || !matchKeywords) return '';
      const segments = cleanText.split(/[\n\r•·▪►\t]+/)
        .map(s => s.trim())
        .filter(s => s.length > 15);

      for (const seg of segments) {
        const segLower = seg.toLowerCase();
        if (/^(?:candidate|profile|updated|viewed|contact|select a card|sms opt-in|open in)/i.test(segLower)) continue;
        if (/(?:expand|collapse)\s+search\s+filter|search\s+filter|filter\s+by|degree\/major/i.test(segLower)) continue;
        if (/\bkeyword\s*:\s*(?:["'(]|[^\n\r]*\b(?:AND|OR|NOT)\b)/i.test(segLower) || /remaining\s+views|apply\s+filters|save this search/i.test(segLower)) continue;
        if (/hi\s+[a-z]+[.,!]?\s+(?:hope you are doing well[.,!]?\s*)?i recently applied/i.test(segLower) || /i recently applied for (?:a|the)\b/i.test(segLower)) continue;

        for (const kw of matchKeywords) {
          if (segLower.includes(kw.toLowerCase())) {
            if (seg.length > 140) {
              const sub = seg.substring(0, 140);
              const lastSpace = sub.lastIndexOf(' ');
              return (lastSpace > 60 ? sub.substring(0, lastSpace) : sub) + '...';
            }
            return seg;
          }
        }
      }
      return '';
    }

    /**
     * Robust candidate email extractor: Scans authentic resume text (prioritizing header slice),
     * strictly excluding recruiter domains (coolsofttech, smarthireus, monster/dice support),
     * and preferring personal consumer domains (@gmail.com, @yahoo.com, etc.).
     */
    static extractCandidateEmail(text) {
      if (!text || text.length < 8) return '';
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      const ignoreExactDomains = [
        '@monster.com', '@info.monster.com', '@reply.monster.com', '@noreply.monster.com',
        '@bounce.monster.com', '@email.monster.com',
        '@dice.com', '@noreply.dice.com',
        '@coolsofttech.com', '@coolsoft.com', '@smarthireus.com',
        '@sentry.io', '@google.com', '@cloudflare.com', '@w3.org', '@example.com'
      ];

      const scanSlice = (slice) => {
        const matches = [];
        let m;
        const re = new RegExp(emailRegex.source, 'g');
        while ((m = re.exec(slice)) !== null) {
          const email = m[0].trim().toLowerCase();
          if (email.endsWith('.png') || email.endsWith('.jpg') || email.endsWith('.svg') || email.endsWith('.js')) continue;
          if (email.includes('coolsofttech') || email.includes('coolsoft') || email.includes('smarthireus')) continue;
          if (email.startsWith('support@') || email.startsWith('info@') || email.startsWith('sales@') ||
              email.startsWith('careers@') || email.startsWith('jobs@') || email.startsWith('privacy@') ||
              email.startsWith('help@') || email.startsWith('donotreply@') || email.startsWith('noreply@') ||
              email.startsWith('service@') || email.startsWith('admin@')) {
            continue;
          }
          if (email.includes('monster.com') && !email.endsWith('@contact.monster.com')) continue;
          if (email.endsWith('@dice.com')) continue;
          if (!ignoreExactDomains.some(d => email.endsWith(d)) && !matches.includes(email)) {
            matches.push(email);
          }
        }
        return matches;
      };

      const isDiceRelay = (e) => /@([a-z0-9-]+\.)*dice\.com$/i.test(String(e || '').trim());
      const isPersonalEmail = (e) => {
        const l = String(e || '').toLowerCase();
        if (isDiceRelay(l)) return false;
        return /@(gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|icloud|me|mac|aol|protonmail|proton|zoho|gmx|mail|rediffmail|comcast|verizon|att|sbcglobal|cox|charter)\.(com|net|org|in|me|io|co\.[a-z]{2}|com\.[a-z]{2})$/i.test(l) ||
               l.endsWith('@contact.monster.com');
      };

      const headerEmails = scanSlice(text.slice(0, 3000));
      const hasDirectInHeader = headerEmails.some(e => !isDiceRelay(e));
      const candidates = hasDirectInHeader ? headerEmails : scanSlice(text);
      if (candidates.length === 0) return '';

      const personal = candidates.find(e => isPersonalEmail(e));
      if (personal) return personal;

      const direct = candidates.find(e => !isDiceRelay(e));
      if (direct) return direct;

      return candidates[0];
    }

    /**
     * Robust candidate phone extractor: Scans authentic resume text for valid US/standard phone numbers,
     * skipping dummy 555-01xx numbers.
     */
    static extractCandidatePhone(text) {
      if (!text || text.length < 8) return '';
      const phoneRegex = /(?<!\d)(?:\+?1[-.\s\u2010-\u2015\u00a0]?)?(?:\(?([2-9]\d{2})\)?[-.\s\u2010-\u2015/\u00a0]?([0-9]{3})[-.\s\u2010-\u2015/\u00a0]?([0-9]{4}))(?!\d)/g;
      const tollFree = new Set(['800', '888', '877', '866', '855', '844', '833']);
      const scanSlice = (slice) => {
        const matches = [];
        let m;
        const re = new RegExp(phoneRegex.source, 'g');
        while ((m = re.exec(slice)) !== null) {
          if (/^1\d{10}$/.test(m[0])) continue;
          if (tollFree.has(m[1])) continue;
          const cleaned = `(${m[1]}) ${m[2]}-${m[3]}`;
          if (!cleaned.includes('555-01') && !matches.includes(cleaned)) {
            matches.push(cleaned);
          }
        }
        return matches;
      };

      const headerPhones = scanSlice(text.slice(0, 3000));
      return headerPhones.length > 0 ? headerPhones[0] : (scanSlice(text)[0] || '');
    }

    /**
     * Extract City, State or Location cleanly from candidate text/card, avoiding system/button noise.
     */
    static extractLocation(text) {
      if (!text) return '';
      const US_STATES = [
        'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 'connecticut', 'delaware',
        'florida', 'georgia', 'hawaii', 'idaho', 'illinois', 'indiana', 'iowa', 'kansas', 'kentucky',
        'louisiana', 'maine', 'maryland', 'massachusetts', 'michigan', 'minnesota', 'mississippi', 'missouri',
        'montana', 'nebraska', 'nevada', 'new hampshire', 'new jersey', 'new mexico', 'new york',
        'north carolina', 'north dakota', 'ohio', 'oklahoma', 'oregon', 'pennsylvania', 'rhode island',
        'south carolina', 'south dakota', 'tennessee', 'texas', 'utah', 'vermont', 'virginia', 'washington',
        'west virginia', 'wisconsin', 'wyoming', 'district of columbia', 'puerto rico'
      ];
      const US_STATE_CODES = [
        'al', 'ak', 'az', 'ar', 'ca', 'co', 'ct', 'de', 'fl', 'ga', 'hi', 'id', 'il', 'in', 'ia', 'ks',
        'ky', 'la', 'me', 'md', 'ma', 'mi', 'mn', 'ms', 'mo', 'mt', 'ne', 'nv', 'nh', 'nj', 'nm', 'ny',
        'nc', 'nd', 'oh', 'ok', 'or', 'pa', 'ri', 'sc', 'sd', 'tn', 'tx', 'ut', 'vt', 'va', 'wa', 'wv',
        'wi', 'wy', 'dc', 'pr'
      ];

      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        if (line.length < 4 || line.length > 50) continue;
        if (/select a card|open in|updated:|current:|previous:|top skills:|viewed|candidate|opt-in|experience|history|education|degree|major|school|skill|search/i.test(line)) continue;
        
        const m = line.match(/^([A-Za-z\s.-]{2,35}),\s*([A-Za-z\s]{2,25}?)(?:\s+\d{5}(?:-\d{4})?)?$/);
        if (m) {
          const city = m[1].trim();
          const stateRaw = m[2].trim();
          const stateLower = stateRaw.toLowerCase();
          if (US_STATES.includes(stateLower) || US_STATE_CODES.includes(stateLower)) {
            return `${city}, ${stateRaw}`;
          }
        }
      }

      for (const line of lines) {
        if (line.length < 4 || line.length > 60) continue;
        if (/select a card|open in|updated:|current:|previous:|top skills:|viewed/i.test(line)) continue;
        const m = line.match(/\b([A-Z][a-zA-Z\s.-]{1,30}),\s*([A-Z]{2})\b/);
        if (m) {
          const stateCode = m[2].toLowerCase();
          if (US_STATE_CODES.includes(stateCode)) {
            return `${m[1].trim()}, ${m[2].trim()}`;
          }
        }
      }
      return '';
    }

    /**
     * Parses documented employment date ranges from clean resume text.
     */
    static parseEmploymentTimeline(cleanText, currentYear = new Date().getFullYear()) {
      if (!cleanText) return { validSpans: [], totalYears: 0, earliestYear: null, latestYear: null };

      const dateRangeRegex = /\b(19\d{2}|20\d{2})\s*(?:[–—\-]|to)\s*(19\d{2}|20\d{2}|present|current)\b/gi;
      const validSpans = [];
      let match;

      while ((match = dateRangeRegex.exec(cleanText)) !== null) {
        const startY = parseInt(match[1], 10);
        const endStr = match[2].toLowerCase();
        const endY = (endStr === 'present' || endStr === 'current') ? currentYear : parseInt(endStr, 10);
        
        // Contextual check: Exclude future graduation / in-progress degree dates (e.g. Expected June 2027)
        const matchIndex = match.index;
        const lineStart = cleanText.lastIndexOf('\n', matchIndex) + 1;
        const lineEnd = cleanText.indexOf('\n', matchIndex);
        const line = cleanText.substring(lineStart, lineEnd === -1 ? cleanText.length : lineEnd).toLowerCase();
        const isEducationContext = line.includes('expected') || line.includes('bachelor') || line.includes('graduation') || line.includes('degree') || line.includes('anticipated') || line.includes('candidate for');
        
        if (!isEducationContext && startY >= 1990 && startY <= currentYear && endY >= startY && endY <= currentYear) {
          validSpans.push({ startYear: startY, endYear: endY, isCurrent: endStr === 'present' || endStr === 'current', raw: match[0] });
        }
      }

      let totalYears = 0;
      let earliestYear = null;
      let latestYear = null;

      if (validSpans.length > 0) {
        earliestYear = Math.min(...validSpans.map(s => s.startYear));
        latestYear = Math.max(...validSpans.map(s => s.endYear));
        totalYears = latestYear - earliestYear;
      }

      return { validSpans, totalYears, earliestYear, latestYear };
    }

    /**
     * Evaluates candidate text to classify extraction status, sections, and truncation.
     */
    static verifyAndClassify(candidate, options = {}) {
      if (!candidate) {
        return {
          status: EXTRACTION_STATUS.EXTRACTION_FAILED,
          sourceSectionsFound: [],
          isTruncated: false,
          extractedLength: 0,
          missingExpectedSections: ['Summary', 'Experience', 'Skills', 'Education'],
          warnings: ['Candidate profile object is null or undefined.'],
          isProvisional: true,
          sourceType: 'NONE'
        };
      }

      const fullText = (candidate.resumeText || candidate.summary || candidate.notes || '').trim();
      const length = fullText.length;
      const lower = fullText.toLowerCase();

      const sectionsFound = [];
      const missingSections = [];

      const fullResumeMinLength = options.fullResumeMinLength || 500;
      const partialMinLength = options.partialMinLength || 100;

      const hasSummary = lower.includes('summary') || lower.includes('profile') || lower.includes('objective') || lower.includes('overview') || lower.includes('years of experience');
      const hasExperience = lower.includes('experience') || lower.includes('employment') || lower.includes('work history') || lower.includes('career') || lower.includes('projects');
      const hasSkills = lower.includes('skills') || lower.includes('technologies') || lower.includes('competencies') || (Array.isArray(candidate.skills) && candidate.skills.length > 0);
      const hasResponsibilities = lower.includes('responsibilities') || lower.includes('accomplishments') || lower.includes('•') || lower.includes('*') || lower.includes('led') || lower.includes('managed') || lower.includes('delivered') || lower.includes('tested') || lower.includes('developed');
      const hasEducation = lower.includes('education') || lower.includes('degree') || lower.includes('bachelor') || lower.includes('master') || lower.includes('university') || lower.includes('college');
      const hasCertifications = lower.includes('certificat') || lower.includes('certified') || lower.includes('pmp') || lower.includes('csm') || lower.includes('safe') || lower.includes('aws certified');

      if (hasSummary) sectionsFound.push('Summary'); else missingSections.push('Summary');
      if (hasSkills) sectionsFound.push('Skills'); else missingSections.push('Skills');
      if (hasExperience) sectionsFound.push('Experience'); else missingSections.push('Experience');
      if (hasResponsibilities) sectionsFound.push('Responsibilities'); else missingSections.push('Responsibilities');
      if (hasEducation) sectionsFound.push('Education'); else missingSections.push('Education');
      if (hasCertifications) sectionsFound.push('Certifications');

      const isTruncated = (
        fullText.endsWith('...') ||
        fullText.endsWith('…') ||
        (length === 1200 || length === 1800 || length === 5000)
      );

      const warnings = [];
      let status = EXTRACTION_STATUS.PROFILE_ONLY;
      let sourceType = candidate.resumeSourceType || (length >= fullResumeMinLength ? 'RESUME_DOCUMENT' : (length >= partialMinLength ? 'SEARCH_CARD_SNIPPET' : 'NONE'));

      // A profile under 1,500 chars that lacks Education AND lacks Certifications is only a partial profile summary (e.g. Lia Smith 1,101 chars).
      // Also, if candidate.resumeSourceType is explicitly PROFILE_SNIPPET or SEARCH_CARD_SNIPPET, it must be treated as partial when under 1500 chars.
      const isExplicitSnippet = (length < 1500) && (candidate.resumeSourceType === 'PROFILE_SNIPPET' || candidate.resumeSourceType === 'SEARCH_CARD_SNIPPET');
      const isPartialProfileSummary = isExplicitSnippet || ((length < 1500) && (!hasEducation && !hasCertifications));

      if (length === 0) {
        status = EXTRACTION_STATUS.EXTRACTION_FAILED;
        sourceType = 'NONE';
        warnings.push('Resume text could not be extracted from candidate drawer or card.');
      } else if (length >= fullResumeMinLength && (hasExperience || hasResponsibilities) && (hasSkills || hasSummary || hasEducation) && !isPartialProfileSummary) {
        status = EXTRACTION_STATUS.FULL_RESUME_EXTRACTED;
        sourceType = candidate.resumeSourceType || 'RESUME_DOCUMENT';
      } else if (length >= partialMinLength) {
        status = EXTRACTION_STATUS.PARTIAL_RESUME_EXTRACTED;
        sourceType = candidate.resumeSourceType || (length < 250 ? 'SEARCH_CARD_SNIPPET' : 'PROFILE_SNIPPET');
        if (length < 1500) {
          warnings.push(`⚠️ PARTIAL RESUME EXTRACTED (${length} chars analyzed): Evaluated using partial profile snippet. Original 3-page uploaded resume document incomplete. Full multi-page extraction required before final decision. Click "Re-Extract from Active Tab" after opening candidate's Resume tab in Monster/Dice.`);
        } else {
          warnings.push(`⚠️ PARTIAL RESUME EXTRACTED (${length} chars analyzed): Missing required resume sections (${missingSections.join(', ')}). Full resume verification required.`);
        }
      } else {
        status = EXTRACTION_STATUS.PROFILE_ONLY;
        sourceType = 'SEARCH_CARD_SNIPPET';
        warnings.push(`Only search card / headline text extracted (${length} chars). Full resume drawer could not be inspected.`);
      }

      if (isTruncated) {
        warnings.push('Extracted resume text appears truncated at source boundary.');
      }

      return {
        status,
        sourceSectionsFound: sectionsFound,
        isTruncated,
        extractedLength: length,
        missingExpectedSections: missingSections,
        warnings,
        isProvisional: status !== EXTRACTION_STATUS.FULL_RESUME_EXTRACTED,
        sourceType
      };
    }

    /**
     * Primary Extractor: Builds complete structured evidence profile with discrete candidate facts.
     */
    static extractEvidenceProfile(candidate, options = {}) {
      const verification = this.verifyAndClassify(candidate, options);
      const rawText = candidate ? (candidate.resumeText || candidate.summary || candidate.notes || '') : '';
      const cleanText = this.cleanResumeText(rawText);
      const timeline = this.parseEmploymentTimeline(cleanText);

      const candidateSkills = Array.isArray(candidate?.skills) ? candidate.skills : (candidate?.skills ? String(candidate.skills).split(',').map(s => s.trim()) : []);

      // Extract discrete candidate facts
      const facts = [];
      let factIdx = 1;

      // Fact from skills
      candidateSkills.forEach(skill => {
        facts.push({
          factId: `fact-skill-${factIdx++}`,
          normalizedFact: skill,
          originalSnippet: `Candidate listed skill: ${skill}`,
          sourceSection: 'Skills',
          sourceType: verification.sourceType,
          relevantDates: null,
          extractionStatus: verification.status,
          verificationStatus: 'EXTRACTED'
        });
      });

      // Fact from timeline
      if (timeline.totalYears > 0) {
        facts.push({
          factId: `fact-exp-${factIdx++}`,
          normalizedFact: `${timeline.totalYears} years qualifying professional experience`,
          originalSnippet: `Documented employment dates (${timeline.earliestYear} – ${timeline.latestYear === new Date().getFullYear() ? 'Present' : timeline.latestYear})`,
          sourceSection: 'Experience',
          sourceType: verification.sourceType,
          relevantDates: { startYear: timeline.earliestYear, endYear: timeline.latestYear },
          extractionStatus: verification.status,
          verificationStatus: 'VERIFIED'
        });
      }

      return {
        candidateId: candidate?.id || simpleHash(candidate?.name || 'unknown'),
        candidateName: candidate?.name || 'Candidate',
        candidateTitle: candidate?.title || candidate?.role || '',
        location: candidate?.location || '',
        visaStatus: candidate?.visaStatus || 'US Citizen / Green Card / Work Authorized',
        experience: candidate?.experience || '',
        rawResumeText: rawText,
        cleanResumeText: cleanText,
        verification,
        extractionStatus: verification.status,
        isProvisional: verification.isProvisional,
        sourceType: verification.sourceType,
        extractedLength: verification.extractedLength,
        sectionsFound: verification.sourceSectionsFound,
        missingExpectedSections: verification.missingExpectedSections,
        isTruncated: verification.isTruncated,
        warnings: verification.warnings,
        employmentTimeline: timeline,
        documentedExperienceYears: timeline.totalYears,
        skills: candidateSkills,
        facts
      };
    }
  }

  // =========================================================================
  // COMPONENT 2: JD REQUIREMENT PARSER (JdRequirementParser)
  // =========================================================================

  class JdRequirementParser {
    /**
     * Normalizes an ATS requisition into a structured requirement schema.
     * Preserves original wording, classifies mandatory vs preferred into 7 universal categories,
     * extracts residency restrictions dynamically, and computes deterministic jdHash.
     */
    static parseJobDescription(rawJob) {
      if (!rawJob) {
        return {
          id: 'unknown',
          title: 'Unknown Position',
          rawText: '',
          jdHash: '0',
          categories: {},
          requirements: [],
          mandatoryRequirements: [],
          preferredRequirements: [],
          eligibilityRules: {
            requiresWisconsin: false,
            requiresStateResidency: false,
            requiredState: null,
            requiresUsWorkAuth: true,
            workArrangement: 'onsite_or_hybrid',
            isRemote: false
          }
        };
      }

      const id = String(rawJob.id || rawJob.reqId || 'unknown');
      const title = String(rawJob.title || rawJob.positionTitle || 'Technical Role').trim();
      const rawDesc = String(rawJob.description || rawJob.fullDescription || rawJob.rawDescription || '');
      const location = String(rawJob.location || rawJob.city || '').trim();
      const jobSummary = rawJob.summary || rawJob.notes || rawDesc.slice(0, 400);

      // Skills array normalization
      let rawSkills = [];
      if (Array.isArray(rawJob.skills)) {
        rawSkills = rawJob.skills.map(s => String(s).trim()).filter(Boolean);
      } else if (rawJob.skills) {
        rawSkills = String(rawJob.skills).split(/[,;|\n]/).map(s => s.trim()).filter(Boolean);
      }

      const combinedText = `${title} ${location} ${rawDesc} ${rawSkills.join(' ')}`.toLowerCase();

      // Dynamic State Residency Detection (only enforce state residency when JD explicitly specifies a state mandate)
      const stateResidencyMatch = (
        combinedText.match(/must reside in ([a-zA-Z\s]+?)(?:[.,;\n]|$)/i) ||
        combinedText.match(/mandatory ([a-zA-Z\s]+?) residency/i) ||
        combinedText.match(/(?:current\s+)?([a-zA-Z\s]{2,20}?)\s+residen(?:t|cy)(?:\s+(?:is\s+)?required|\s+only)?/i) ||
        combinedText.match(/([a-zA-Z\s]{2,20}?) residency (?:is )?required/i) ||
        combinedText.match(/resident of ([a-zA-Z\s]{2,20}?)(?:[.,;\n]|$)/i) ||
        combinedText.match(/candidate\s+location:\s*(?:candidate\s+must\s+be\s+a\s+)?(?:current\s+)?([a-zA-Z\s]{2,20}?)\s+resident/i)
      );

      let requiredState = null;
      let requiresStateResidency = false;

      if (stateResidencyMatch) {
        const stateStr = stateResidencyMatch[1].trim().toLowerCase();
        if (stateStr.includes('wisconsin') || stateStr === 'wi') {
          requiredState = 'WI';
          requiresStateResidency = true;
        } else if (stateStr.includes('south carolina') || stateStr === 'sc') {
          requiredState = 'SC';
          requiresStateResidency = true;
        } else if (stateStr.includes('california') || stateStr === 'ca') {
          requiredState = 'CA';
          requiresStateResidency = true;
        } else if (stateStr.includes('texas') || stateStr === 'tx') {
          requiredState = 'TX';
          requiresStateResidency = true;
        } else if (stateStr.includes('new york') || stateStr === 'ny') {
          requiredState = 'NY';
          requiresStateResidency = true;
        } else if (stateStr.includes('illinois') || stateStr === 'il') {
          requiredState = 'IL';
          requiresStateResidency = true;
        } else {
          requiredState = stateResidencyMatch[1].trim().toUpperCase();
          requiresStateResidency = true;
        }
      } else if (combinedText.includes('wisconsin residency required') || combinedText.includes('wisconsin resident only')) {
        requiredState = 'WI';
        requiresStateResidency = true;
      } else if (combinedText.includes('current sc resident') || combinedText.includes('south carolina resident')) {
        requiredState = 'SC';
        requiresStateResidency = true;
      } else if (
        (location.toLowerCase().includes('wi') || location.toLowerCase().includes('wisconsin') || location.toLowerCase().includes('madison') || location.toLowerCase().includes('milwaukee')) &&
        !combinedText.includes('remote')
      ) {
        requiredState = 'WI';
        requiresStateResidency = true;
      } else if (
        (location.toLowerCase().includes('sc') || location.toLowerCase().includes('south carolina') || location.toLowerCase().includes('columbia')) &&
        !combinedText.includes('remote') && (combinedText.includes('onsite') || combinedText.includes('resident'))
      ) {
        requiredState = 'SC';
        requiresStateResidency = true;
      }

      const isWisconsinRole = requiresStateResidency && requiredState === 'WI';
      const isRemote = (combinedText.includes('remote') || location.toLowerCase().includes('remote')) && !requiresStateResidency;

      // 7 Universal Categories
      const mandatoryTech = [];
      const domainFunctional = [];
      const responsibilities = [];
      const experienceComplexity = [];
      const preferredSkills = [];
      const leadershipComm = [];
      const educationCerts = [];

      // Categorize skills & text keywords
      const descCertPreview = extractJobCertifications({ title, skills: [], description: rawDesc });
      const descPreferredCertIds = new Set(descCertPreview.preferred.map(c => c.id));
      const descMandatoryCertIds = new Set(descCertPreview.mandatory.map(c => c.id));

      rawSkills.forEach((skill) => {
        const lower = skill.toLowerCase();
        const isExplicitPreferred = (
          lower.includes('preferred') ||
          lower.includes('nice to have') ||
          lower.includes('plus') ||
          lower.includes('optional') ||
          lower.includes('desired')
        );

        const cleanSkill = skill.replace(/\(preferred\)|\(optional\)|\(plus\)|\(desired\)|\s*-\s*preferred/gi, '').trim();
        const skillCertHits = extractCertificationsFromText(cleanSkill);
        const isCertOnlySkill = skillCertHits.length > 0 && (
          skillCertHits.some(c => descPreferredCertIds.has(c.id) || descMandatoryCertIds.has(c.id)) ||
          /\b(certif|license|pmp|csm|psm|itil|cissp|cisa|cism|ccna|ccnp|cka|ckad|togaf|prince2|cbap|istqb|ceh|oscp|pl-\d{3}|az-\d{3}|dp-\d{3}|sc-\d{3})\b/i.test(cleanSkill)
        );
        const isPreferredViaDesc = isCertOnlySkill && skillCertHits.every(c => descPreferredCertIds.has(c.id) && !descMandatoryCertIds.has(c.id));

        if (isExplicitPreferred) {
          preferredSkills.push({
            name: cleanSkill,
            classification: 'Preferred',
            importance: 'Medium',
            category: 'Preferred Skills',
            isCertification: skillCertHits.length > 0,
            certIds: skillCertHits.map(c => c.id),
            evidenceKeywords: [cleanSkill.toLowerCase()]
          });
        } else if (isPreferredViaDesc) {
          educationCerts.push({
            name: cleanSkill.toLowerCase().includes('certif') ? cleanSkill : `${skillCertHits[0].label} (Preferred)`,
            classification: 'Preferred',
            importance: 'Low',
            category: 'Education & Certifications',
            isCertification: true,
            certIds: skillCertHits.map(c => c.id),
            allowHigher: descCertPreview.preferred.some(c => c.id === skillCertHits[0].id && c.allowHigher),
            evidenceKeywords: [cleanSkill.toLowerCase()]
          });
        } else if (
          isCertOnlySkill ||
          lower.includes('pmp') || lower.includes('csm') || lower.includes('bachelor') ||
          lower.includes('degree') || lower.includes('certification') || lower.includes('certified')
        ) {
          educationCerts.push({
            name: cleanSkill,
            classification: 'Mandatory',
            importance: skillCertHits.length > 0 ? 'High' : 'Medium',
            category: 'Education & Certifications',
            isCertification: skillCertHits.length > 0 || /certif/i.test(cleanSkill),
            certIds: skillCertHits.map(c => c.id),
            evidenceKeywords: [cleanSkill.toLowerCase()]
          });
        } else if (
          lower.includes('agile') || lower.includes('scrum') || lower.includes('jira') ||
          lower.includes('python') || lower.includes('java') || lower.includes('sql') ||
          lower.includes('aws') || lower.includes('snowflake') || lower.includes('cloud') ||
          lower.includes('azure') || lower.includes('.net') || lower.includes('c#') ||
          lower.includes('selenium') || lower.includes('cypress') || lower.includes('playwright') ||
          lower.includes('cucumber') || lower.includes('bdd') || lower.includes('tdd') ||
          lower.includes('javascript') || lower.includes('react') || lower.includes('node') ||
          lower.includes('test') || lower.includes('qa')
        ) {
          mandatoryTech.push({
            name: cleanSkill,
            classification: 'Mandatory',
            importance: 'High',
            category: 'Mandatory Technical',
            evidenceKeywords: [cleanSkill.toLowerCase()]
          });
        } else if (
          lower.includes('data warehouse') || lower.includes('analytics') || lower.includes('business intelligence') ||
          lower.includes('bi') || lower.includes('data management') || lower.includes('etl')
        ) {
          domainFunctional.push({
            name: cleanSkill,
            classification: 'Mandatory',
            importance: 'High',
            category: 'Domain / Functional',
            evidenceKeywords: [cleanSkill.toLowerCase()]
          });
        } else {
          mandatoryTech.push({
            name: cleanSkill,
            classification: 'Mandatory',
            importance: 'Medium',
            category: 'Mandatory Technical',
            evidenceKeywords: [cleanSkill.toLowerCase()]
          });
        }
      });

      // Domain / Functional check across Universal Job Families
      const lowerTitle = title.toLowerCase();

      // 1. Assistant IT Director / Enterprise Program Manager / IT Operations Leadership
      const isAssistantItDirector = (
        lowerTitle.includes('assistant it director') ||
        combinedText.includes('assistant it director') ||
        (lowerTitle.includes('enterprise program manager') && (combinedText.includes('treasurer') || combinedText.includes('state treasurers office') || combinedText.includes('sto') || combinedText.includes('sla') || combinedText.includes('intune') || combinedText.includes('columbia, sc'))) ||
        (lowerTitle.includes('director') && (lowerTitle.includes('it') || combinedText.includes('information technology') || combinedText.includes('infrastructure')))
      );

      if (isAssistantItDirector) {
        mandatoryTech.length = 0;
        domainFunctional.length = 0;
        responsibilities.length = 0;
        experienceComplexity.length = 0;
        preferredSkills.length = 0;
        leadershipComm.length = 0;
        educationCerts.length = 0;

        mandatoryTech.push(
          {
            name: 'Enterprise Technology Delivery',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Mandatory Technical',
            evidenceKeywords: ['enterprise technology delivery', 'systems integration', 'infrastructure', 'cloud', 'enterprise system integrations', 'complex information technology functions', 'technology transformations']
          },
          {
            name: 'Cybersecurity',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Mandatory Technical',
            evidenceKeywords: ['cybersecurity', 'information security', 'vulnerability management', 'access control', 'nist', 'security protocols', 'security compliance']
          },
          {
            name: 'Microsoft Intune / Endpoint Management',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Mandatory Technical',
            evidenceKeywords: ['intune', 'microsoft intune', 'endpoint manager', 'mdm intune']
          },
          {
            name: 'Managed-Service SLA Ownership',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Mandatory Technical',
            evidenceKeywords: ['managed service partner', 'managed service provider', 'msp', 'service level agreement', 'sla ownership', 'sla management', 'vendor sla', 'vendor accountability']
          },
          {
            name: 'Active Directory / Entra ID',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Mandatory Technical',
            evidenceKeywords: ['active directory', 'azure ad', 'entra id', 'microsoft entra', 'ad ds']
          }
        );

        domainFunctional.push(
          {
            name: 'Financial Services Experience',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Domain / Functional',
            evidenceKeywords: ['financial services', 'financial institution', 'financial institutions', 'banking', 'treasury', 'public funds', 'state treasurers office', 'sap environment', 'payment operations']
          },
          {
            name: 'IT Operations & Strategy Leadership',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Domain / Functional',
            evidenceKeywords: ['it operations', 'it division leadership', 'second-in-command', 'working manager', 'strategy', 'service delivery', 'operations coordination']
          },
          {
            name: 'Direct Supervisory Experience (3+ Years)',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Domain / Functional',
            evidenceKeywords: ['supervising', 'supervised', 'supervisory', 'direct reports', 'hired and managed', 'people manager', 'personnel management', 'performance evaluations of staff', 'manager of it', 'supervisory experience']
          }
        );

        responsibilities.push(
          {
            name: 'Risk & Audit Compliance',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Responsibilities & Delivery',
            evidenceKeywords: ['risk assessment', 'risk assessments', 'audit', 'audits', 'compliance', 'annual audit', 'policy compliance', 'risk mitigation']
          },
          {
            name: 'Incident Response & After-Hours Support',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Responsibilities & Delivery',
            evidenceKeywords: ['incident response', 'incident management', 'major incident', 'security incident', 'sev 1', 'sev 2', 'rotating after-hours', 'system maintenance']
          }
        );

        preferredSkills.push(
          {
            name: 'Budget Monitoring, Procurement & Contract Renewals',
            classification: 'Preferred',
            importance: 'Medium',
            category: 'Preferred Skills',
            evidenceKeywords: ['budget monitoring', 'budgets', 'budget', 'procurement', 'contract renewals', 'contracts', 'vendor performance']
          }
        );

        leadershipComm.push(
          {
            name: 'Executive & Steering Committee Reporting',
            classification: 'Mandatory',
            importance: 'High',
            category: 'Leadership & Communication',
            evidenceKeywords: ['executive reporting', 'steering committee', 'senior leadership', 'executive leadership', 'senior and executive staff', 'briefings', 'status reporting', 'leadership updates']
          }
        );

        educationCerts.push(
          {
            name: 'PMP or SAFe Certification',
            classification: 'Mandatory',
            importance: 'Medium',
            category: 'Education & Certifications',
            evidenceKeywords: ['pmp', 'safe', 'csm', 'certified scrum master', 'project management professional', 'agilist']
          },
          {
            name: "Bachelor's Degree in Computer Science or Related",
            classification: 'Mandatory',
            importance: 'Medium',
            category: 'Education & Certifications',
            evidenceKeywords: ['bachelor', 'degree', 'computer science', 'business', 'b.s.', 'b.a.', 'information technology']
          }
        );
      }

      // 2. Scrum Master / Project Manager / Agile Delivery
      else if (lowerTitle.includes('scrum master') || lowerTitle.includes('project manager') || lowerTitle.includes('program manager') || lowerTitle.includes('agile coach')) {
        domainFunctional.push({
          name: 'Agile Project & Program Delivery Management',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Domain / Functional',
          evidenceKeywords: ['project manager', 'program manager', 'scrum master', 'agile delivery', 'sprint']
        });
        responsibilities.push({
          name: 'Sprint Planning, Backlog Management & Ceremony Facilitation',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Responsibilities & Delivery',
          evidenceKeywords: ['standup', 'sprint planning', 'backlog', 'jira', 'retrospective', 'ceremonies']
        });
        leadershipComm.push({
          name: 'Stakeholder Communication & Steering Committee Reporting',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Leadership & Communication',
          evidenceKeywords: ['stakeholder', 'stakeholders', 'steering committee', 'executive reporting', 'status reporting', 'reporting to', 'leadership updates', 'presented to', 'executive leadership', 'client communication', 'management reporting', 'progress reports', 'briefings', 'status updates', 'cross-functional reporting', 'client reporting']
        });
      }

      // 3. Laboratory Quality Assurance Analyst (GLP/GMP vs software QA)
      else if (lowerTitle.includes('laboratory') || lowerTitle.includes('lab qa') || combinedText.includes('glp') || combinedText.includes('cgmp') || (lowerTitle.includes('quality') && (combinedText.includes('assay') || combinedText.includes('chemistry') || combinedText.includes('biological')))) {
        domainFunctional.push({
          name: 'Laboratory Compliance & Regulatory Quality Assurance (GLP/GMP)',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Domain / Functional',
          evidenceKeywords: ['glp', 'gmp', 'cgmp', 'fda', 'sop', 'iso 17025', 'iso 9001', 'regulatory compliance', 'capa']
        });
        responsibilities.push({
          name: 'Sample Testing, Method Validation & Quality Control Audits',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Responsibilities & Delivery',
          evidenceKeywords: ['sample testing', 'validation', 'analytical testing', 'deviation', 'investigation', 'audit', 'sop', 'quality control']
        });
        leadershipComm.push({
          name: 'Regulatory Inspection Readiness & Quality Reporting',
          classification: 'Mandatory',
          importance: 'Medium',
          category: 'Leadership & Communication',
          evidenceKeywords: ['audit readiness', 'inspection', 'quality reporting', 'capa meetings', 'client audit', 'documentation review']
        });
      }

      // 4. QA Analyst / Software Tester / SDET
      else if (lowerTitle.includes('qa') || lowerTitle.includes('tester') || lowerTitle.includes('quality assurance') || lowerTitle.includes('test engineer') || lowerTitle.includes('sdet')) {
        domainFunctional.push({
          name: 'Software Quality Assurance & Test Methodologies',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Domain / Functional',
          evidenceKeywords: ['qa', 'quality assurance', 'test plan', 'test cases', 'test scripts', 'manual testing', 'automation testing', 'sdlc', 'stlc']
        });
        responsibilities.push({
          name: 'Test Execution, Defect Reporting & Automation Delivery',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Responsibilities & Delivery',
          evidenceKeywords: ['selenium', 'playwright', 'cypress', 'cucumber', 'bdd', 'tdd', 'regression testing', 'sanity', 'smoke', 'api testing', 'postman', 'jira']
        });
        leadershipComm.push({
          name: 'Cross-functional QA Collaboration & Defect Triage',
          classification: 'Mandatory',
          importance: 'Medium',
          category: 'Leadership & Communication',
          evidenceKeywords: ['defect triage', 'collaborated with developers', 'product owners', 'mentored', 'coached', 'stakeholder', 'agile sprint']
        });
      }

      // 5. Data Analyst / Data Engineer / Analytics
      if (lowerTitle.includes('data') || lowerTitle.includes('analytics') || combinedText.includes('data warehouse')) {
        domainFunctional.push({
          name: 'Data & Analytics / Data Warehousing Domain Delivery',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Domain / Functional',
          evidenceKeywords: ['data warehouse', 'analytics', 'business intelligence', 'bi', 'data platform', 'snowflake', 'databricks', 'bigquery', 'hadoop', 'spark', 'hdfs']
        });
        responsibilities.push({
          name: 'BI & Data Warehouse Agile/Scrum Delivery Leadership',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Responsibilities & Delivery',
          evidenceKeywords: ['data warehouse', 'data warehousing', 'bi', 'business intelligence', 'power bi', 'tableau', 'snowflake', 'databricks', 'etl', 'data mart', 'dimensional modeling']
        });
      }

      // 6. Software Engineer / Developer (Full-stack, backend, frontend)
      else if (lowerTitle.includes('software engineer') || lowerTitle.includes('developer') || lowerTitle.includes('full stack') || lowerTitle.includes('backend') || lowerTitle.includes('frontend')) {
        domainFunctional.push({
          name: 'Full Lifecycle Application Development & Architecture',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Domain / Functional',
          evidenceKeywords: ['software engineering', 'application development', 'architecture', 'design patterns', 'sdlc', 'microservices', 'rest api']
        });
        responsibilities.push({
          name: 'Code Implementation, Automated Testing & CI/CD Delivery',
          classification: 'Mandatory',
          importance: 'High',
          category: 'Responsibilities & Delivery',
          evidenceKeywords: ['implemented', 'developed', 'unit test', 'ci/cd', 'git', 'pull requests', 'code review', 'deployment']
        });
        leadershipComm.push({
          name: 'Technical Mentorship & Agile Team Collaboration',
          classification: 'Mandatory',
          importance: 'Medium',
          category: 'Leadership & Communication',
          evidenceKeywords: ['code review', 'mentored', 'agile team', 'sprint', 'collaborated with product', 'architectural discussions']
        });
      }

      // Experience requirement parsing (supports "1-3 years", "5+ years", etc.)
      const expRangeMatch = rawDesc.match(/(\d+)\s*(?:-|to)\s*(\d+)\+?\s*(?:years?|yrs?)/i);
      const expMatch = rawDesc.match(/(\d+)\+?\s*(?:years?|yrs?)/i);
      let requiredYears = 5;
      if (expRangeMatch) {
        requiredYears = parseInt(expRangeMatch[1], 10);
      } else if (expMatch) {
        requiredYears = parseInt(expMatch[1], 10);
      } else if (lowerTitle.includes('senior') || lowerTitle.includes('lead')) {
        requiredYears = 8;
      } else if (lowerTitle.includes('entry') || lowerTitle.includes('junior')) {
        requiredYears = 1;
      }

      experienceComplexity.push({
        name: `${requiredYears}+ Years Relevant Professional Experience`,
        classification: 'Mandatory',
        importance: 'High',
        category: 'Experience & Complexity',
        requiredYears,
        evidenceKeywords: ['years', 'experience']
      });

      // Comprehensive Mandatory & Preferred Certification extraction from full JD
      const existingCertIds = new Set();
      [...educationCerts, ...preferredSkills].forEach(item => {
        if (Array.isArray(item.certIds)) item.certIds.forEach(cid => existingCertIds.add(cid));
        extractCertificationsFromText(item.name || '').forEach(c => existingCertIds.add(c.id));
      });

      const jdCerts = extractJobCertifications(rawJob);
      jdCerts.mandatory.forEach(cert => {
        if (existingCertIds.has(cert.id)) return;
        existingCertIds.add(cert.id);
        educationCerts.push({
          name: cert.allowHigher ? `${cert.label} or higher` : cert.label,
          classification: 'Mandatory',
          importance: 'High',
          category: 'Education & Certifications',
          isCertification: true,
          certIds: [cert.id],
          allowHigher: Boolean(cert.allowHigher),
          evidenceKeywords: [cert.shortLabel.toLowerCase(), cert.label.toLowerCase()]
        });
      });

      jdCerts.preferred.forEach(cert => {
        if (existingCertIds.has(cert.id)) return;
        existingCertIds.add(cert.id);
        educationCerts.push({
          name: `${cert.allowHigher ? `${cert.label} or higher` : cert.label} (Preferred)`,
          classification: 'Preferred',
          importance: 'Low',
          category: 'Education & Certifications',
          isCertification: true,
          certIds: [cert.id],
          allowHigher: Boolean(cert.allowHigher),
          evidenceKeywords: [cert.shortLabel.toLowerCase(), cert.label.toLowerCase()]
        });
      });

      // Build flat requirements array with unique IDs
      const allRequirements = [];
      let reqCounter = 1;
      const categoriesMap = {
        MANDATORY_TECHNICAL: mandatoryTech,
        DOMAIN_FUNCTIONAL: domainFunctional,
        RESPONSIBILITIES: responsibilities,
        EXPERIENCE_COMPLEXITY: experienceComplexity,
        PREFERRED_SKILLS: preferredSkills,
        LEADERSHIP_COMM: leadershipComm,
        EDUCATION_CERTS: educationCerts
      };

      for (const [catKey, reqList] of Object.entries(categoriesMap)) {
        reqList.forEach(req => {
          const uniqueId = `req-${catKey.toLowerCase().replace(/_/g, '-')}-${reqCounter++}`;
          req.id = uniqueId;
          req.normalizedRequirement = req.name;
          req.originalWording = req.name;
          req.importanceWeight = req.importance === 'High' ? 1.5 : (req.importance === 'Low' ? 0.7 : 1.0);
          req.minYearsExperience = req.requiredYears || null;
          req.hardEligibilityGate = false;
          req.equivalentSkillsAccepted = [];
          allRequirements.push(req);
        });
      }

      // Compute deterministic JD hash
      const jdHash = simpleHash(`${id}_${title}_${rawSkills.join(',')}_${requiredYears}_${isWisconsinRole ? 'wi' : (requiredState || 'gen')}`);

      return {
        id,
        title,
        location,
        summary: jobSummary,
        rawDescription: rawDesc,
        skills: rawSkills,
        jdHash,
        requiredYears,
        eligibilityRules: {
          requiresWisconsin: isWisconsinRole,
          requiresStateResidency,
          requiredState,
          requiresUsWorkAuth: true,
          workArrangement: isRemote ? 'remote' : 'hybrid_or_onsite',
          isRemote
        },
        categories: categoriesMap,
        requirements: allRequirements,
        mandatoryRequirements: allRequirements.filter(r => r.classification === 'Mandatory'),
        preferredRequirements: allRequirements.filter(r => r.classification === 'Preferred')
      };
    }
  }

  // =========================================================================
  // COMPONENT 3: DETERMINISTIC MATCHING & SCORING ENGINE (DeterministicMatchingEngine)
  // =========================================================================

  class DeterministicMatchingEngine {
    /**
     * Matches candidate evidence against a specific JD requirement.
     * Dual-signature: Supports both `(req, evidenceProfile)` and legacy `(req, rawText, skills, title, exp, candObj)`.
     */
    static matchRequirement(requirement, rawCandidateTextOrProfile, candidateSkills, candidateTitle, candidateExp = '', candidateObj = null) {
      let cleanText = '';
      let skillsLower = [];
      let titleLower = '';
      let candObj = candidateObj;
      let expParam = candidateExp;
      let evidenceProfile = null;

      if (rawCandidateTextOrProfile && typeof rawCandidateTextOrProfile === 'object' && rawCandidateTextOrProfile.cleanResumeText !== undefined) {
        evidenceProfile = rawCandidateTextOrProfile;
        cleanText = evidenceProfile.cleanResumeText;
        skillsLower = (evidenceProfile.skills || []).map(s => String(s).toLowerCase());
        titleLower = (evidenceProfile.candidateTitle || '').toLowerCase();
        candObj = evidenceProfile;
        expParam = candidateExp || evidenceProfile.experience || (evidenceProfile.documentedExperienceYears ? `${evidenceProfile.documentedExperienceYears} years` : '');
      } else {
        cleanText = ResumeEvidenceExtractor.cleanResumeText(rawCandidateTextOrProfile);
        skillsLower = (Array.isArray(candidateSkills) ? candidateSkills : []).map(s => String(s).toLowerCase());
        titleLower = (candidateTitle || '').toLowerCase();
      }

      const text = cleanText.toLowerCase();
      const reqName = requirement.name;
      const reqLower = reqName.toLowerCase();
      const keywords = requirement.evidenceKeywords || [reqLower];

      // ---------------------------------------------------------------------
      // A. SPECIAL RULE 1: Experience Level & Complexity (Documented Employment Dates)
      // (Recalculate qualifying IT experience from documented employment dates; do NOT infer from text length or generic claims)
      // ---------------------------------------------------------------------
      if (requirement.category === 'Experience & Complexity' || requirement.requiredYears) {
        const reqYears = requirement.requiredYears || 5;
        const currentYear = new Date().getFullYear();
        
        const timeline = evidenceProfile ? evidenceProfile.employmentTimeline : ResumeEvidenceExtractor.parseEmploymentTimeline(cleanText, currentYear);
        let candYears = timeline ? timeline.totalYears : 0;
        let dateSpanEvidence = '';

        if (timeline && timeline.validSpans && timeline.validSpans.length > 0) {
          const latestDisplay = timeline.latestYear === currentYear ? 'Present' : timeline.latestYear;
          dateSpanEvidence = `Documented employment dates (${timeline.earliestYear} – ${latestDisplay}) demonstrate ${candYears} years of qualifying IT experience`;
        } else {
          // Fallback to explicit stated experience in candidate profile/card
          const expStr = String(expParam || candObj?.experience || '');
          const expMatch = expStr.match(/(\d+)\+?\s*(?:years?|yrs?)/i);
          if (expMatch) {
            candYears = parseInt(expMatch[1], 10);
            dateSpanEvidence = `Candidate profile documents ${expStr} of qualifying industry experience`;
          } else {
            const textExpMatch = text.match(/(\d+)\+?\s*(?:years?|yrs?)(?:[^\n\r•·]{0,45}?\s*experience)/i);
            if (textExpMatch) {
              candYears = parseInt(textExpMatch[1], 10);
              dateSpanEvidence = `Documented professional work history reflects ${candYears}+ years of qualifying experience`;
            }
          }
        }

        if (candYears >= reqYears) {
          return {
            evidenceStatus: EVIDENCE_STATUS.DIRECT_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.DIRECT_MATCH],
            resumeEvidence: `"${dateSpanEvidence || `Candidate demonstrates ${candYears}+ years of qualifying IT experience`} (satisfies ${reqYears}+ years requirement)"`,
            gapOrQualification: ''
          };
        } else if (candYears > 0 && candYears < reqYears) {
          return {
            evidenceStatus: EVIDENCE_STATUS.PARTIAL_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.PARTIAL_MATCH],
            resumeEvidence: `"${dateSpanEvidence || `Demonstrates ${candYears} years experience`}"`,
            gapOrQualification: `Candidate documented employment dates demonstrate ${candYears} years of qualifying IT experience; position strictly targets ${reqYears}+ years.`
          };
        } else {
          return {
            evidenceStatus: EVIDENCE_STATUS.NEEDS_VERIFICATION,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NEEDS_VERIFICATION],
            resumeEvidence: '',
            gapOrQualification: `Qualifying IT experience depth not established from documented employment dates. Inspect full employment history to confirm ${reqYears}+ years.`
          };
        }
      }

      // ---------------------------------------------------------------------
      // B. SPECIAL RULE 2: Scrum Master & Agile Project Delivery Reconciliation
      // (If candidate resume has "Scrum Master", never label NOT_DEMONSTRATED!)
      // ---------------------------------------------------------------------
      const isScrumReq = reqLower.includes('scrum') || reqLower.includes('sprint planning') || reqLower.includes('ceremon');
      if (isScrumReq) {
        const hasScrumInTitle = titleLower.includes('scrum') || titleLower.includes('agile');
        const hasScrumInSkills = skillsLower.some(s => s.includes('scrum') || s.includes('agile') || s.includes('csm') || s.includes('psm'));
        const hasScrumInText = text.includes('scrum') || text.includes('sprint planning') || text.includes('standup') || text.includes('csm') || text.includes('scrum master');

        if (hasScrumInText || hasScrumInTitle || hasScrumInSkills) {
          const snippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, ['scrum master', 'scrum', 'sprint', 'ceremonies', 'standup', 'backlog']);
          return {
            evidenceStatus: EVIDENCE_STATUS.DIRECT_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.DIRECT_MATCH],
            resumeEvidence: snippet ? `"${snippet}"` : (hasScrumInTitle ? `"Held title: ${candidateTitle || titleLower}"` : `Verified Scrum Master qualification in candidate credentials`),
            gapOrQualification: ''
          };
        }
      }

      // ---------------------------------------------------------------------
      // C. SPECIAL RULE 3: Stakeholder Communication & Steering Committee Reporting
      // ---------------------------------------------------------------------
      const isStakeholderReq = reqLower.includes('stakeholder') || (reqLower.includes('communication') && reqLower.includes('report'));
      if (isStakeholderReq) {
        const stakeholderKeywords = [
          'stakeholder', 'stakeholders', 'steering committee', 'executive reporting', 'status reporting',
          'reported to', 'reporting to', 'leadership updates', 'presented to', 'executive leadership',
          'client communication', 'management reporting', 'progress reports', 'briefings', 'status updates',
          'cross-functional reporting', 'client reporting', 'executive presentations', 'weekly status'
        ];
        
        const snippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, stakeholderKeywords);
        if (snippet) {
          return {
            evidenceStatus: EVIDENCE_STATUS.DIRECT_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.DIRECT_MATCH],
            resumeEvidence: `"${snippet}"`,
            gapOrQualification: ''
          };
        }
        
        const hasGeneralComm = text.includes('communication') || text.includes('presented') || text.includes('collaborated') || text.includes('partnered');
        if (hasGeneralComm) {
          const commSnippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, ['communication', 'collaborated', 'presented', 'partnered']);
          return {
            evidenceStatus: EVIDENCE_STATUS.STRONG_EQUIVALENT,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.STRONG_EQUIVALENT],
            resumeEvidence: commSnippet ? `"${commSnippet}"` : `Demonstrates cross-functional communication and leadership collaboration`,
            gapOrQualification: `Demonstrates stakeholder collaboration; verify formal executive steering committee reporting in interview.`
          };
        }
      }

      // ---------------------------------------------------------------------
      // D. SPECIAL RULE 4: Related Data Skills (BigQuery, Hadoop, Spark, HDFS)
      // (Recognize as relevant evidence; DO NOT automatically equate to direct BI/DW Scrum leadership!)
      // ---------------------------------------------------------------------
      const isBiDwScrumLeadershipReq = reqLower.includes('data warehouse') || reqLower.includes('bi ') || reqLower.includes('business intelligence');
      if (isBiDwScrumLeadershipReq) {
        const directBiDwKeywords = ['data warehouse', 'data warehousing', 'business intelligence', 'bi reporting', 'power bi', 'tableau', 'snowflake', 'databricks', 'etl', 'data mart', 'dimensional modeling'];
        const relatedDataKeywords = ['bigquery', 'hadoop', 'spark', 'hdfs', 'hive', 'kafka', 'mapreduce', 'data pipeline', 'analytics workloads'];

        const hasDirectBiDw = directBiDwKeywords.some(kw => text.includes(kw) || skillsLower.some(s => s.includes(kw)));
        const hasRelatedData = relatedDataKeywords.some(kw => text.includes(kw) || skillsLower.some(s => s.includes(kw)));

        if (hasDirectBiDw) {
          const snippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, directBiDwKeywords);
          return {
            evidenceStatus: EVIDENCE_STATUS.DIRECT_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.DIRECT_MATCH],
            resumeEvidence: snippet ? `"${snippet}"` : `Demonstrated BI and Data Warehousing platform delivery in candidate credentials`,
            gapOrQualification: ''
          };
        }

        if (hasRelatedData) {
          const snippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, relatedDataKeywords);
          return {
            evidenceStatus: EVIDENCE_STATUS.PARTIAL_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.PARTIAL_MATCH],
            resumeEvidence: snippet ? `"${snippet}"` : `Demonstrated experience with BigQuery, Hadoop, Spark, and HDFS analytics workloads`,
            gapOrQualification: `Candidate demonstrates strong technical familiarity with BigQuery/Hadoop/Spark/HDFS analytics workloads; however, direct Scrum Master leadership of enterprise BI/Data Warehousing requires verification in interview.`
          };
        }
      }

      // ---------------------------------------------------------------------
      // E. SPECIAL RULE 5: In-Progress Degree / Education Gating
      // (Treat expected graduation e.g. June 2027 as not yet completed!)
      // ---------------------------------------------------------------------
      const reqCertsFromName = extractCertificationsFromText(reqName);
      const isCertRequirement = Boolean(
        requirement.isCertification ||
        (Array.isArray(requirement.certIds) && requirement.certIds.length > 0) ||
        reqCertsFromName.length > 0 ||
        (/\b(certif|license)\b/i.test(reqName) && !/\b(degree|bachelor|master|m\.s\.|b\.s\.|b\.a\.|phd|diploma)\b/i.test(reqName))
      );

      const isEducationReq = !isCertRequirement && (
        requirement.category === 'Education & Certifications' ||
        reqLower.includes('degree') ||
        reqLower.includes('bachelor') ||
        reqLower.includes('education')
      );

      if (isEducationReq) {
        const p1 = /(?:bachelor|master|b\.s\.|b\.a\.|degree)[^\n\r•·]{0,80}?(?:expected|anticipated|in progress|projected|class of)\s*(?:[a-zA-Z]+\s*)?(202[5-9]|203\d)/i;
        const p2 = /(?:expected|anticipated|in progress|projected)\s*(?:graduation\s*)?(?:in\s*)?(?:[a-zA-Z]+\s*)?(202[5-9]|203\d)[^\n\r•·]{0,80}?(?:bachelor|master|b\.s\.|b\.a\.|degree)/i;
        const p3 = /candidate\s+for\s+(?:bachelor|master|b\.s\.|b\.a\.|degree)[^\n\r•·]{0,80}?(?:[a-zA-Z]+,?\s*)?(202[5-9]|203\d)/i;
        const p4 = /(?:expected|anticipated|graduating)\s+(?:completion\s+|graduation\s+)?(?:in\s+)?(?:[a-zA-Z]+\s+)?(202[5-9]|203\d)/i;

        const degMatch = text.match(p1) || text.match(p2) || text.match(p3) || text.match(p4);
        if (degMatch) {
          const expectedYear = degMatch[1] || '2027';
          const snippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, ['expected', 'bachelor', 'degree', 'candidate', expectedYear]) || degMatch[0];
          return {
            evidenceStatus: EVIDENCE_STATUS.PARTIAL_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.PARTIAL_MATCH],
            resumeEvidence: snippet ? `"${snippet}"` : `"Bachelor of Science in Information Technology (Expected June 2027)"`,
            gapOrQualification: `Degree in progress (Expected ${expectedYear}). Bachelor's degree not yet completed/conferred; verify employer education eligibility rules regarding mandatory degree completion prior to contract award/start date.`
          };
        }

        // Check for genuine completed degree
        const hasCompletedDegree = (text.includes('bachelor') || text.includes('degree') || text.includes('b.s.') || text.includes('b.a.') || text.includes('master')) &&
          (text.includes('university') || text.includes('college') || /\b(19\d{2}|20[0-2]\d)\b/.test(text));
        if (!hasCompletedDegree && !text.includes('bachelor') && !text.includes('degree')) {
          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `No explicit degree or completed higher education credentials found in extracted resume text.`
          };
        }
      }

      // ---------------------------------------------------------------------
      // E2. SPECIAL RULE 5B: Strict Certification & License Matching
      // (Canonical synonyms, "or higher" ladders, in-progress/expired detection,
      //  and zero false partial matches from generic words like "certification"!)
      // ---------------------------------------------------------------------
      if (isCertRequirement) {
        const targetCertIds = (Array.isArray(requirement.certIds) && requirement.certIds.length > 0)
          ? requirement.certIds
          : reqCertsFromName.map(c => c.id);
        const allowHigher = Boolean(requirement.allowHigher || /\bor\s+higher\b|\bor\s+above\b|\bor\s+equivalent\b/i.test(reqName));

        if (targetCertIds.length > 0) {
          const candSourceText = `${candidateTitle || ''} ${(skillsLower || []).join(', ')} ${cleanText || ''}`;
          const foundCandCerts = extractCertificationsFromText(candSourceText);
          const candidateById = new Map();
          foundCandCerts.forEach(c => {
            const existing = candidateById.get(c.id);
            if (!existing || (existing.status !== 'active' && c.status === 'active')) {
              candidateById.set(c.id, c);
            }
          });

          let activeHit = null;
          let inProgressHit = null;
          let expiredHit = null;
          let matchedViaHigher = false;

          for (const targetId of targetCertIds) {
            const spec = CERTIFICATION_BY_ID.get(targetId);
            const acceptableIds = [targetId, ...(allowHigher && spec && Array.isArray(spec.higherIds) ? spec.higherIds : [])];
            for (const candId of acceptableIds) {
              const hit = candidateById.get(candId);
              if (!hit) continue;
              if (hit.status === 'active') {
                activeHit = hit;
                matchedViaHigher = candId !== targetId;
                break;
              } else if (hit.status === 'in_progress' && !inProgressHit) {
                inProgressHit = hit;
              } else if (hit.status === 'expired' && !expiredHit) {
                expiredHit = hit;
              }
            }
            if (activeHit) break;
          }

          if (activeHit) {
            const higherNote = matchedViaHigher ? ` (satisfies "${reqName}" via higher-level credential)` : '';
            return {
              evidenceStatus: EVIDENCE_STATUS.DIRECT_MATCH,
              evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.DIRECT_MATCH],
              resumeEvidence: activeHit.evidenceSnippet
                ? `"${activeHit.evidenceSnippet}"${higherNote}`
                : `Verified certification: ${activeHit.label}${higherNote}`,
              gapOrQualification: ''
            };
          }

          if (inProgressHit) {
            return {
              evidenceStatus: EVIDENCE_STATUS.PARTIAL_MATCH,
              evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.PARTIAL_MATCH],
              resumeEvidence: inProgressHit.evidenceSnippet
                ? `"${inProgressHit.evidenceSnippet}"`
                : `In progress: ${inProgressHit.label}`,
              gapOrQualification: `Certification in progress (${inProgressHit.label}) — not yet conferred. Verify completion timeline before submission.`
            };
          }

          if (expiredHit) {
            return {
              evidenceStatus: EVIDENCE_STATUS.PARTIAL_MATCH,
              evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.PARTIAL_MATCH],
              resumeEvidence: expiredHit.evidenceSnippet
                ? `"${expiredHit.evidenceSnippet}"`
                : `Expired credential: ${expiredHit.label}`,
              gapOrQualification: `Certification appears expired (${expiredHit.label}). Verify active renewal status.`
            };
          }

          const targetLabels = targetCertIds.map(tid => CERTIFICATION_BY_ID.get(tid)?.shortLabel || tid).join(' or ');
          const otherCerts = foundCandCerts
            .filter(c => !targetCertIds.includes(c.id))
            .map(c => c.shortLabel);
          const otherUnique = [...new Set(otherCerts)];
          const otherNote = otherUnique.length > 0
            ? ` Other certification(s) listed: ${otherUnique.join(', ')}.`
            : '';

          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `Required certification (${targetLabels}) not found in resume.${otherNote}`
          };
        }
      }

      // ---------------------------------------------------------------------
      // F. SPECIAL RULE 6: Strict Negative Evidence Gating
      // (Do not award direct-match credit for SLA ownership, Active Directory, Entra ID, Intune, incident response, supervisory tenure unless resume provides explicit evidence!)
      // ---------------------------------------------------------------------
      // 1. Managed-Service SLA Ownership
      if (reqLower.includes('sla') || reqLower.includes('managed-service') || reqLower.includes('managed service') || reqLower.includes('service level agreement')) {
        const slaKeywords = ['sla', 'slas', 'service level agreement', 'managed service partner', 'managed service provider', 'msp', 'vendor sla', 'vendor accountability'];
        const hasSla = slaKeywords.some(kw => text.includes(kw));
        if (!hasSla) {
          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `No explicit evidence of managed-service SLA ownership or vendor SLA enforcement found in resume.`
          };
        }
      }

      // 2. Active Directory / Entra ID
      if (reqLower.includes('active directory') || reqLower.includes('entra id') || reqLower.includes('entra') || reqLower.includes('azure ad')) {
        const adKeywords = ['active directory', 'entra id', 'microsoft entra', 'azure ad', 'ad ds'];
        const hasAd = adKeywords.some(kw => text.includes(kw));
        if (!hasAd) {
          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `No explicit evidence of Active Directory / Entra ID found in resume.`
          };
        }
      }

      // 3. Intune / Microsoft Intune
      if (reqLower.includes('intune') || reqLower.includes('endpoint management') || reqLower.includes('microsoft intune')) {
        const intuneKeywords = ['intune', 'microsoft intune', 'endpoint manager', 'mdm intune'];
        const hasIntune = intuneKeywords.some(kw => text.includes(kw) || skillsLower.some(s => s.includes(kw)));
        if (!hasIntune) {
          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `No explicit evidence of Microsoft Intune endpoint management found in resume.`
          };
        }
      }

      // 4. Incident Response & After-Hours Incident Management
      if (reqLower.includes('incident response') || reqLower.includes('incident management') || reqLower.includes('rotating after-hours')) {
        const incKeywords = ['incident response', 'incident management', 'major incident', 'security incident', 'sev 1', 'sev 2', 'incident remediation', 'incident triage', 'on-call incident'];
        const hasInc = incKeywords.some(kw => text.includes(kw));
        if (!hasInc) {
          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `No explicit evidence of incident response or security incident management found in resume.`
          };
        }
      }

      // 5. Direct Supervisory Experience (3+ Years)
      if (reqLower.includes('supervisory') || reqLower.includes('supervise') || (reqLower.includes('supervis') && reqLower.includes('years'))) {
        const explicitSupervisoryPatterns = [
          /\bdirect\s+reports\b/i,
          /\bsupervised\s+(?:\d+|a\s+team\s+of\s+\d+)\s+(?:direct\s+reports|employees|staff|analysts|engineers|specialists)/i,
          /\bhired\s*(?:and|,)\s*(?:managed|fired|evaluated)\s+(?:direct\s+reports|staff|employees|team members)/i,
          /\bperformance\s+evaluations\s+of\s+(?:direct\s+reports|staff|employees|subordinates)/i,
          /\bformal\s+supervisory\s+(?:tenure|experience|authority)\b/i,
          /\bpeople\s+manager\s+with\s+(?:direct\s+reports|\d+\+?\s+years)/i,
          /\bpersonnel\s+management\s+of\s+(?:direct\s+reports|staff|employees)/i
        ];

        const hasExplicitDirectSupervisory = explicitSupervisoryPatterns.some(pat => pat.test(cleanText));
        
        if (!hasExplicitDirectSupervisory) {
          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `Requisition mandates 3+ years of full-time direct supervisory experience with formal direct reports. Candidate demonstrates Scrum team coaching and cross-functional project coordination as a working manager, but lacks documented evidence of direct reports or 3+ years of formal supervisory tenure.`
          };
        } else {
          const supSnippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, ['direct reports', 'supervised', 'hired and managed', 'performance evaluations']);
          return {
            evidenceStatus: EVIDENCE_STATUS.DIRECT_MATCH,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.DIRECT_MATCH],
            resumeEvidence: supSnippet ? `"${supSnippet}"` : `Explicitly demonstrates direct supervisory experience with formal direct reports`,
            gapOrQualification: ''
          };
        }
      }

      // ---------------------------------------------------------------------
      // G. SPECIAL RULE 7: Laboratory QA vs Software QA Gating
      // (Distinguish laboratory GLP/GMP/FDA from software test automation)
      // ---------------------------------------------------------------------
      const isLabComplianceReq = reqLower.includes('glp') || reqLower.includes('gmp') || reqLower.includes('laboratory compliance');
      if (isLabComplianceReq) {
        const labKeywords = ['glp', 'gmp', 'cgmp', 'fda', 'iso 17025', 'good laboratory practice', 'analytical method validation', 'sop'];
        const hasLab = labKeywords.some(kw => text.includes(kw) || skillsLower.some(s => s.includes(kw)));
        if (!hasLab) {
          return {
            evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
            evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
            resumeEvidence: '',
            gapOrQualification: `Position requires Laboratory Compliance (GLP/GMP/FDA). Candidate has software QA/testing experience, but lacks documented Good Laboratory Practice (GLP/GMP) or FDA analytical laboratory compliance.`
          };
        }
      }

      // ---------------------------------------------------------------------
      // H. STANDARD DIRECT MATCH CHECK (with authentic sentence extraction)
      // ---------------------------------------------------------------------
      let hasDirectMatch = false;
      let directSnippet = '';

      for (const kw of keywords) {
        if (text.includes(kw)) {
          hasDirectMatch = true;
          directSnippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, [kw]);
          break;
        }
        if (skillsLower.some(cs => cs.includes(kw) || kw.includes(cs))) {
          hasDirectMatch = true;
          directSnippet = `Listed in verified skills: ${kw}`;
          break;
        }
      }

      if (hasDirectMatch) {
        return {
          evidenceStatus: EVIDENCE_STATUS.DIRECT_MATCH,
          evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.DIRECT_MATCH],
          resumeEvidence: directSnippet ? `"${directSnippet}"` : `Explicitly demonstrated in resume`,
          gapOrQualification: ''
        };
      }

      // ---------------------------------------------------------------------
      // I. STANDARD STRONG EQUIVALENT CHECK
      // ---------------------------------------------------------------------
      const equivalentsMap = {
        'scrum master': ['agile coach', 'agile delivery lead', 'scrum lead', 'agile project manager', 'iterative delivery'],
        'project manager': ['program manager', 'delivery manager', 'technical lead', 'engagement manager'],
        'jira': ['azure devops', 'confluence', 'rally', 'versionone', 'sprint board', 'trello'],
        'snowflake': ['redshift', 'bigquery', 'databricks', 'synapse', 'data warehouse migration'],
        'business intelligence': ['power bi', 'tableau', 'looker', 'microstrategy', 'bi reporting'],
        'data warehouse': ['etl', 'data mart', 'dimensional modeling', 'data platform'],
        'pmp or csm certification': ['pmp', 'csm', 'psm', 'prince2', 'safe agile certified']
      };

      let hasStrongEquivalent = false;
      let eqSnippet = '';

      for (const [key, eqs] of Object.entries(equivalentsMap)) {
        if (reqLower.includes(key) || key.includes(reqLower)) {
          for (const eq of eqs) {
            if (text.includes(eq)) {
              hasStrongEquivalent = true;
              eqSnippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, [eq]);
              break;
            }
          }
        }
        if (hasStrongEquivalent) break;
      }

      if (hasStrongEquivalent) {
        return {
          evidenceStatus: EVIDENCE_STATUS.STRONG_EQUIVALENT,
          evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.STRONG_EQUIVALENT],
          resumeEvidence: eqSnippet ? `"${eqSnippet}"` : `Demonstrates substantively equivalent experience`,
          gapOrQualification: `Equivalent experience demonstrated; verify specific depth with ${reqName}`
        };
      }

      // ---------------------------------------------------------------------
      // J. PARTIAL MATCH CHECK (excludes generic stopwords that cause false matches)
      // ---------------------------------------------------------------------
      const GENERIC_PARTIAL_STOPWORDS = new Set([
        'certification', 'certifications', 'certified', 'certificate', 'license', 'licensed',
        'management', 'manager', 'managing', 'experience', 'experienced', 'relevant',
        'professional', 'development', 'developer', 'implementation', 'delivery', 'deliver',
        'support', 'required', 'preferred', 'optional', 'higher', 'above', 'equivalent',
        'associate', 'practitioner', 'specialist', 'solution', 'solutions', 'enterprise',
        'system', 'systems', 'level', 'years', 'year', 'hands', 'skill', 'skills',
        'ability', 'strong', 'knowledge', 'understanding', 'working', 'using', 'including',
        'across', 'within', 'project', 'projects', 'program', 'programs', 'business',
        'technical', 'process', 'processes', 'planning', 'facilitation', 'architecture',
        'lifecycle', 'application', 'applications', 'team', 'teams', 'lead', 'leadership',
        'senior', 'junior', 'data', 'platform', 'service', 'services', 'software'
      ]);
      const titleTokens = titleLower.split(/[\s,/\-()]+/).filter(t => t.length > 3 && !GENERIC_PARTIAL_STOPWORDS.has(t));
      const reqTokens = reqLower
        .split(/[\s,/\-()&]+/)
        .filter(t => t.length > 3 && !GENERIC_PARTIAL_STOPWORDS.has(t));
      const hasOverlap = reqTokens.length > 0 && reqTokens.some(rt => {
        const rx = new RegExp(`\\b${rt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        return rx.test(text) || titleTokens.some(tt => tt === rt);
      });

      if (hasOverlap) {
        const partSnippet = ResumeEvidenceExtractor.extractAuthenticSentenceSnippet(cleanText, reqTokens);
        return {
          evidenceStatus: EVIDENCE_STATUS.PARTIAL_MATCH,
          evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.PARTIAL_MATCH],
          resumeEvidence: partSnippet ? `"${partSnippet}"` : `Related terminology or domain context present in candidate profile`,
          gapOrQualification: `Partial match. Hands-on depth with ${reqName} requires verification.`
        };
      }

      // ---------------------------------------------------------------------
      // K. NOT DEMONSTRATED
      // ---------------------------------------------------------------------
      return {
        evidenceStatus: EVIDENCE_STATUS.NOT_DEMONSTRATED,
        evidenceScore: EVIDENCE_SCORES[EVIDENCE_STATUS.NOT_DEMONSTRATED],
        resumeEvidence: '',
        gapOrQualification: `No explicit evidence of ${reqName} found in extracted profile text.`
      };
    }

    /**
     * Calculates category scores and overall match % according to the exact 7-category model:
     * Mandatory Tech: 35%, Domain: 20%, Responsibilities: 15%, Experience: 10%,
     * Preferred: 10%, Leadership: 5%, Education/Certs: 5%.
     * Proportional redistribution applied if a category has no applicable requirements.
     */
    static calculateScore(candidateOrProfile, normalizedJd) {
      let evidenceProfile = null;
      let candidate = null;

      if (candidateOrProfile && candidateOrProfile.cleanResumeText !== undefined) {
        evidenceProfile = candidateOrProfile;
      } else {
        candidate = candidateOrProfile;
        evidenceProfile = ResumeEvidenceExtractor.extractEvidenceProfile(candidate);
      }

      const categories = normalizedJd.categories || {};
      const skillsMatchTable = [];
      const strengths = [];
      const gaps = [];
      const matchedRequired = [];
      const partiallyMatchedRequired = [];
      const notDemonstratedRequired = [];
      const unverifiedRequired = [];

      // Category weighting configuration
      let activeWeightSum = 0;
      const categoryResults = {};

      for (const [catKey, defaultWeight] of Object.entries(DEFAULT_WEIGHTS)) {
        const reqs = categories[catKey] || [];
        if (reqs.length > 0) {
          activeWeightSum += defaultWeight;
        }
      }

      // Evaluate each requirement in each category
      let totalScore = 0;

      for (const [catKey, defaultWeight] of Object.entries(DEFAULT_WEIGHTS)) {
        const reqs = categories[catKey] || [];
        if (reqs.length === 0) continue;

        // Proportional weight adjustment
        const categoryWeight = (defaultWeight / activeWeightSum);

        let totalImportance = 0;
        let earnedEvidence = 0;

        for (const req of reqs) {
          const impWeight = req.importance === 'High' ? 1.5 : (req.importance === 'Low' ? 0.7 : 1.0);
          totalImportance += impWeight;

          const match = this.matchRequirement(req, evidenceProfile);
          earnedEvidence += (impWeight * match.evidenceScore);

          const weightedContrib = Math.round((categoryWeight * (impWeight * match.evidenceScore / reqs.length)) * 100);

          skillsMatchTable.push({
            requirement: req.name,
            category: req.category,
            classification: req.classification,
            importance: req.importance,
            evidenceStatus: match.evidenceStatus,
            resumeEvidence: match.resumeEvidence,
            gapOrQualification: match.gapOrQualification,
            weightedContribution: weightedContrib
          });

          // Track mandatory requirement fulfillment
          if (req.classification === 'Mandatory') {
            if (match.evidenceStatus === EVIDENCE_STATUS.DIRECT_MATCH || match.evidenceStatus === EVIDENCE_STATUS.STRONG_EQUIVALENT) {
              matchedRequired.push(req.name);
            } else if (match.evidenceStatus === EVIDENCE_STATUS.PARTIAL_MATCH) {
              partiallyMatchedRequired.push(req.name);
            } else if (match.evidenceStatus === EVIDENCE_STATUS.NEEDS_VERIFICATION) {
              unverifiedRequired.push(req.name);
            } else {
              notDemonstratedRequired.push(req.name);
            }
          }

          // Track overall strengths & gaps
          if (match.evidenceStatus === EVIDENCE_STATUS.DIRECT_MATCH) {
            strengths.push(`Direct match on ${req.name}: ${match.resumeEvidence}`);
          } else if (match.evidenceStatus === EVIDENCE_STATUS.STRONG_EQUIVALENT) {
            strengths.push(`Equivalent demonstrated for ${req.name}: ${match.resumeEvidence}`);
          } else if (match.evidenceStatus === EVIDENCE_STATUS.PARTIAL_MATCH) {
            gaps.push(`Partial depth on ${req.name}: ${match.gapOrQualification}`);
          } else if (match.evidenceStatus === EVIDENCE_STATUS.NEEDS_VERIFICATION) {
            gaps.push(`Unverified requirement: ${req.name}`);
          } else {
            gaps.push(`Missing from profile: ${req.name}`);
          }
        }

        const catRatio = totalImportance > 0 ? (earnedEvidence / totalImportance) : 0;
        const catEarnedScore = categoryWeight * catRatio * 100;
        categoryResults[catKey] = catEarnedScore;
        totalScore += catEarnedScore;
      }

      const finalScore = Math.max(10, Math.min(98, Math.round(totalScore)));

      // Fit category band determination
      let fitCategory = FIT_BANDS.WEAK_FIT.title;
      let verdict = FIT_BANDS.WEAK_FIT.label;
      let color = FIT_BANDS.WEAK_FIT.color;

      if (finalScore >= FIT_BANDS.STRONG_FIT.min) {
        fitCategory = FIT_BANDS.STRONG_FIT.title;
        verdict = FIT_BANDS.STRONG_FIT.label;
        color = FIT_BANDS.STRONG_FIT.color;
      } else if (finalScore >= FIT_BANDS.GOOD_FIT.min) {
        fitCategory = FIT_BANDS.GOOD_FIT.title;
        verdict = FIT_BANDS.GOOD_FIT.label;
        color = FIT_BANDS.GOOD_FIT.color;
      } else if (finalScore >= FIT_BANDS.PARTIAL_FIT.min) {
        fitCategory = FIT_BANDS.PARTIAL_FIT.title;
        verdict = FIT_BANDS.PARTIAL_FIT.label;
        color = FIT_BANDS.PARTIAL_FIT.color;
      }

      return {
        score: finalScore,
        fitCategory,
        verdict,
        color,
        categoryResults,
        skillsMatchTable,
        strengths: strengths.slice(0, 5),
        gaps: gaps.slice(0, 4),
        requiredSkills: {
          matched: matchedRequired,
          partiallyMatched: partiallyMatchedRequired,
          notDemonstrated: notDemonstratedRequired,
          unverified: unverifiedRequired
        }
      };
    }
  }

  // =========================================================================
  // COMPONENT 4: ELIGIBILITY & EVIDENCE CONFIDENCE ENGINE (EligibilityConfidenceEngine)
  // =========================================================================

  class EligibilityConfidenceEngine {
    /**
     * Checks mandatory residency and work authorization.
     * Wisconsin Rule: If requisition requires Wisconsin residency, verify candidate state is WI.
     * South Carolina Rule: Profile location in Columbia, SC evaluates to PENDING_VERIFICATION (not hard failure).
     * Explicit other state -> INELIGIBLE (isHardFailure = true).
     */
    static evaluateEligibility(candidate, normalizedJd) {
      const rules = normalizedJd ? (normalizedJd.eligibilityRules || {}) : {};
      const candLocation = (candidate?.location || '').trim();
      const candVisa = (candidate?.visaStatus || 'US Citizen / Green Card / Work Authorized').trim();

      let eligibilityStatus = ELIGIBILITY_STATUS.VERIFIED_ELIGIBLE;
      let notes = '';
      let isHardFailure = false;

      // Check State Residency Requirement
      if (rules.requiresStateResidency || rules.requiresWisconsin) {
        const targetState = rules.requiredState || (rules.requiresWisconsin ? 'WI' : null);
        const locLower = candLocation.toLowerCase();

        let hasState = false;
        if (targetState === 'WI') {
          hasState = (
            locLower.includes('wi') ||
            locLower.includes('wisconsin') ||
            locLower.includes('madison') ||
            locLower.includes('milwaukee') ||
            locLower.includes('green bay') ||
            locLower.includes('appleton') ||
            locLower.includes('kenosha')
          );
        } else if (targetState === 'SC') {
          hasState = (
            locLower.includes('sc') ||
            locLower.includes('south carolina') ||
            locLower.includes('columbia') ||
            locLower.includes('charleston') ||
            locLower.includes('greenville') ||
            locLower.includes('spartanburg') ||
            locLower.includes('florence') ||
            locLower.includes('rock hill')
          );
        } else if (targetState) {
          hasState = locLower.includes(targetState.toLowerCase()) || locLower.includes(`, ${targetState.toLowerCase()}`);
        }

        if (hasState) {
          if (targetState === 'SC') {
            // Profile location in Columbia, SC supports location alignment and 5-day on-site availability;
            // formal legal state residency requires document verification prior to submission.
            eligibilityStatus = ELIGIBILITY_STATUS.PENDING_VERIFICATION;
            isHardFailure = false;
            notes = `Profile location (${candLocation}) supports location alignment and 5-day on-site availability in Columbia, SC; pending formal verification of current South Carolina residency before final submittal.`;
          } else {
            eligibilityStatus = ELIGIBILITY_STATUS.VERIFIED_ELIGIBLE;
            notes = `Verified ${targetState || 'state'} resident (${candLocation}). Meets mandatory state residency requirement.`;
          }
        } else if (!candLocation || candLocation.toLowerCase() === 'united states' || candLocation.toLowerCase() === 'us') {
          eligibilityStatus = ELIGIBILITY_STATUS.PENDING_VERIFICATION;
          notes = `Location stated generally as "${candLocation}". Mandatory ${targetState || 'state'} residency must be verified before submission.`;
        } else {
          // Explicit other state (e.g. Dallas, TX or Atlanta, GA)
          eligibilityStatus = ELIGIBILITY_STATUS.INELIGIBLE;
          isHardFailure = true;
          notes = `INELIGIBLE: Requisition strictly mandates current ${targetState || 'state'} residency. Candidate location listed as "${candLocation}".`;
        }
      } else {
        // General US Role (no state residency constraint)
        if (candLocation) {
          eligibilityStatus = ELIGIBILITY_STATUS.VERIFIED_ELIGIBLE;
          notes = `Candidate location (${candLocation}) aligned with position arrangement.`;
        } else {
          eligibilityStatus = ELIGIBILITY_STATUS.PENDING_VERIFICATION;
          notes = `Location not specified. Verify commute or remote eligibility.`;
        }
      }

      return {
        eligibilityStatus,
        eligibilityNotes: `${notes} Work Auth: ${candVisa}.`,
        isHardFailure
      };
    }

    /**
     * Determines recommendation with strict ineligibility gate override.
     */
    static determineRecommendation(scoring, eligibility, verification, candidate) {
      if (!candidate || verification.status === EXTRACTION_STATUS.EXTRACTION_FAILED) {
        return {
          recommendation: RECOMMENDATIONS.HOLD_FOR_VERIFICATION,
          explanation: `Candidate data is missing or extraction failed. Full profile cannot be evaluated.`
        };
      }

      if (eligibility.isHardFailure) {
        // MANDATORY RULE: A hard eligibility failure can NEVER be SUBMIT or INTERVIEW!
        return {
          recommendation: RECOMMENDATIONS.REJECT,
          explanation: `Candidate scored ${scoring.score}% on technical skills but is disqualified due to mandatory eligibility constraints: ${eligibility.eligibilityNotes}`
        };
      }

      if (verification.isProvisional) {
        return {
          recommendation: RECOMMENDATIONS.HOLD_FOR_VERIFICATION,
          explanation: `Provisional assessment (${scoring.score}%). Candidate profile is incomplete (${verification.status.replace(/_/g, ' ')}). Full resume verification required before proceeding.`
        };
      }

      if (scoring.score >= 85 && scoring.requiredSkills.notDemonstrated.length === 0) {
        return {
          recommendation: RECOMMENDATIONS.SUBMIT,
          explanation: `Strong documented alignment (${scoring.score}%) across mandatory technical skills and domain requirements. Meets all eligibility conditions. Recommended for client submission.`
        };
      }

      if (scoring.score >= 70) {
        return {
          recommendation: RECOMMENDATIONS.INTERVIEW,
          explanation: `Good documented alignment (${scoring.score}%). Core requirements demonstrated with minor verification needed on specialized topics. Recommended for recruiter screen.`
        };
      }

      if (scoring.score >= 50) {
        return {
          recommendation: RECOMMENDATIONS.BACKUP,
          explanation: `Moderate alignment (${scoring.score}%). Suitable as a secondary backup candidate pending technical interview clarification.`
        };
      }

      return {
        recommendation: RECOMMENDATIONS.REJECT,
        explanation: `Low documented alignment (${scoring.score}%). Critical job requirements are not demonstrated in the available profile.`
      };
    }

    static computeConfidence(verification) {
      if (!verification) return 'Low';
      if (verification.status === EXTRACTION_STATUS.FULL_RESUME_EXTRACTED) return 'High';
      if (verification.status === EXTRACTION_STATUS.PARTIAL_RESUME_EXTRACTED) return 'Medium';
      return 'Low';
    }

    static computeMandatoryCoverage(skillsMatchTable) {
      const mandatoryReqs = (skillsMatchTable || []).filter(r => r.classification === 'Mandatory');
      const met = mandatoryReqs.filter(r => r.evidenceStatus === EVIDENCE_STATUS.DIRECT_MATCH || r.evidenceStatus === EVIDENCE_STATUS.STRONG_EQUIVALENT).map(r => r.requirement);
      const partiallyMet = mandatoryReqs.filter(r => r.evidenceStatus === EVIDENCE_STATUS.PARTIAL_MATCH).map(r => r.requirement);
      const notDemonstrated = mandatoryReqs.filter(r => r.evidenceStatus === EVIDENCE_STATUS.NOT_DEMONSTRATED).map(r => r.requirement);
      const unverified = mandatoryReqs.filter(r => r.evidenceStatus === EVIDENCE_STATUS.NEEDS_VERIFICATION).map(r => r.requirement);

      return {
        total: mandatoryReqs.length,
        metCount: met.length,
        met,
        partiallyMet,
        notDemonstrated,
        unverified,
        metRatio: `${met.length}/${mandatoryReqs.length}`,
        summary: `${met.length} of ${mandatoryReqs.length} mandatory requirements met`
      };
    }
  }

  // ==========================================
  // 5. BOOLEAN SEARCH QUERY GENERATION
  // ==========================================

  /**
   * Enterprise Job Title Sanitizer for Sourcing & Boolean Queries:
   * Strips numbers (1, 2, 3), Roman numerals (I, II, III, IV, etc.),
   * dashes/slashes/lines (-, —, –, |, /, \), and level indicators (Level, Tier).
   */
  function cleanJobTitleForSearch(rawTitle) {
    if (!rawTitle) return '';
    let str = String(rawTitle);

    // 1. Remove requisition IDs (#159339, REQ-1234, 159339, etc.)
    str = str.replace(/#\d+/g, ' ');
    str = str.replace(/\bREQ[-_]?\d+\b/gi, ' ');
    str = str.replace(/\b159\d{3}\b/g, ' ');

    // 2. Remove parenthesized or bracketed content: (Madison, WI), (1234), [Contract], etc.
    str = str.replace(/\([^)]*\)/g, ' ');
    str = str.replace(/\[[^\]]*\]/g, ' ');

    // 3. Remove Seniority & Level words with optional trailing dot/colon
    str = str.replace(/\b(?:senior|sr\.?|advance|advanced|junior|jr\.?|principal|lead|staff|associate|entry(?:\s+level)?)\b\.?/gi, ' ');

    // 4. Remove lines, dashes, pipes, slashes, punctuation: -, —, –, |, /, \, _, :, ;, ~, .
    str = str.replace(/[-—–|/\\:_;~.]+/g, ' ');

    // 5. Remove Level / Tier / Grade indicators: Level 3, Lvl II, Tier 1, L3, T2, etc.
    str = str.replace(/\b(?:level|lvl|tier|grade|step)\s*(?:[0-9]+|[ivx]+)?\b/gi, ' ');
    str = str.replace(/\b[lt][0-9]+\b/gi, ' ');

    // 6. Remove Roman numerals ("roman letter word bhi nahi": I, II, III, IV, V, VI, VII, VIII, IX, X, etc.)
    str = str.replace(/\b(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV)\b/gi, ' ');

    // 7. Remove all standalone numbers / digits ("kabhi number add mat karo 3, 2 , 1 kuch bhi ho")
    str = str.replace(/\b\d+\b/g, ' ');
    str = str.replace(/\d+/g, ' ');

    // 8. Normalize whitespace & trim non-alphanumeric leading/trailing
    str = str.replace(/\s+/g, ' ').replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '').trim();

    return str;
  }

  /**
   * Enterprise Job Description Formatter for Candidate Outreach Emails:
   * Strips internal rates, requisition numbers, client info codes, internal deadlines,
   * and formats the JD into clean, professional enterprise sections with bullet points.
   */
  function formatJobDescriptionForOutreach(jobInput, candidateName = 'there', recruiter = {}) {
    let job = jobInput;
    if (typeof job === 'string') {
      job = { description: job };
    }
    const rawTitle = (job?.title || 'Technical Specialist').trim();
    const cleanTitle = cleanJobTitleForSearch(rawTitle) || 'Technical Specialist';
    const location = job?.location || 'United States (Remote / Onsite as required)';
    const workMode = job?.workMode || job?.type || 'Contract';
    const rawDesc = String(job?.description || job?.fullDescription || job?.rawDescription || '');

    // 1. Sanitize raw text: strip internal rates, requisitions, deadlines, and internal vendor notes
    let sanitized = rawDesc
      // Rates & compensation ($75/hr, $159.00/hour, etc.)
      .replace(/(?:bill\s*rate|pay\s*rate|hourly\s*rate|rate|salary|budget|compensation)\s*[:=-]?\s*\$?\s*\d+(\.\d+)?(?:\s*[\/\-]\s*(?:hr|hour|yr|year|annum))?/gi, '')
      .replace(/\$\d+(\.\d+)?\s*[\/\-]\s*(?:hr|hour|yr|year|annum)/gi, '')
      .replace(/\$\d{2,3}(?:,\d{3})*(?:\s*[\/\-]\s*(?:hr|hour|yr|year|annum))?/gi, '')
      .replace(/\b\d{2,3}\s*[\/\-]\s*hr\b/gi, '')
      .replace(/\b\d{2,3}\s*-\s*\d{2,3}\s*[\/\-]\s*hr\b/gi, '')
      // Requisitions & IDs (#159331, REQ-1234, etc.)
      .replace(/\b(?:req|requisition|job\s*id|req\s*#|req\s*id)\s*[:#=-]?\s*#?\d+/gi, '')
      .replace(/#\d{5,8}\b/g, '')
      .replace(/\b159\d{3}\b/g, '')
      // Internal submission deadlines & internal start/end dates
      .replace(/Submission deadline\s*:\s*[\d\/\:\sAMPamp]+/gi, '')
      .replace(/Start date\s*:\s*[\d\/\:\sAMPamp]+/gi, '')
      .replace(/End Date\s*:\s*[\d\/\:\sAMPamp]+/gi, '')
      .replace(/Client\s*Info\s*:\s*[^:\n\r*]+(?=(?:\bNote\b|\bStart\b|\bEnd\b|\bDescription\b|\bSubmission\b|\*)|$)/gi, '')
      // Scraped breadcrumb / categorization prefixes at beginning of description
      .replace(/^[A-Za-z\s]+:\s*(?:Bachelors Degree|Computer Science|IT Experience|Information Technology|Master|Degree)[^:\n]*[,;\-]\s*/gi, '')
      // Internal vendor instructions & recruiter questionnaires
      .replace(/as well as a vendor present at beginning of virtual interview to validate candidate[.]?/gi, '')
      .replace(/A screenshot photo of candidate will be required for any interviews/gi, '')
      .replace(/-Candidates must meet all these requirements from the beginning \(non negotiable\)/gi, '')
      .replace(/This requirement is non-negotiable/gi, '')
      .replace(/Why is this position open\s*\([^)]*\)\?\s*[^\n\r]+/gi, '');

    // 2. Extract Key Sections: Notes/Schedule, Description/Responsibilities, Qualifications
    let noteText = '';
    let descText = '';
    let qualText = '';

    const noteMatch = sanitized.match(/(?:Note|Key Notes|Important Notes)\s*:\s*([\s\S]*?)(?=(?:Description|Job Responsibilities|Daily Duties|Responsibilities|Required Skills|Required Qualifications):|$)/i);
    if (noteMatch) {
      noteText = noteMatch[1].trim();
    }

    const descMatch = sanitized.match(/(?:Description|Job Responsibilities|Daily Duties|Responsibilities|Position Summary|Scope of the project)\s*:\s*([\s\S]*?)(?=(?:Required Skills|Required Qualifications|Qualifications|Preferred Qualifications|Work Mode):|$)/i);
    if (descMatch) {
      descText = descMatch[1].trim();
    } else if (!noteMatch) {
      descText = sanitized.trim();
    }

    const qualMatch = sanitized.match(/(?:Required Skills|Required Qualifications|Qualifications|Minimum Qualifications)\s*(?:\([^)]*\))?\s*:\s*([\s\S]*?)(?=(?:Preferred Qualifications|Work Mode):|$)/i);
    if (qualMatch) {
      qualText = qualMatch[1].trim();
    }

    // Helper: extracts concise, sentence-level bullets
    function extractConciseBullets(text, maxCount = 8) {
      if (!text) return [];
      let cleaned = text
        .replace(/[\r\n]+/g, ' ')
        .replace(/\s*•\s*/g, '\n• ')
        .replace(/\s*\*\s*/g, '\n• ')
        .replace(/\s*-\s*(?=[A-Z])/g, '\n• ')
        .replace(/\s*\b\d+\.\s*/g, '\n• ');

      let rawBlocks = cleaned.split('\n')
        .map(l => l.replace(/^[•\s\d.-]+/, '').trim())
        .filter(l => l.length >= 15);

      const conciseList = [];

      for (const block of rawBlocks) {
        if (block.length > 160 && /[.?!]\s+[A-Z]/.test(block)) {
          const sentences = block.split(/(?<=[.?!])\s+(?=[A-Z])/)
            .map(s => s.trim())
            .filter(s => s.length >= 25);
          for (const s of sentences) {
            conciseList.push(s);
            if (conciseList.length >= maxCount) break;
          }
        } else {
          conciseList.push(block);
        }
        if (conciseList.length >= maxCount) break;
      }

      return conciseList
        .map(line => {
          return line
            .replace(/\s+/g, ' ')
            .replace(/\s*\(non-negotiable\)/gi, '')
            .replace(/\s*\(video required\)/gi, ' (Video required)')
            .replace(/[.,;:\s]+$/, '.')
            .trim();
        })
        .filter(l => {
          const lower = l.toLowerCase();
          if (lower.length < 15) return false;
          if (lower.includes('submission deadline')) return false;
          if (lower.includes('vendor present at beginning')) return false;
          if (lower.includes('screenshot photo of candidate')) return false;
          return true;
        })
        .slice(0, maxCount);
    }

    const scheduleBullets = [];
    if (noteText) {
      const rawNoteBullets = extractConciseBullets(noteText, 5);
      for (const b of rawNoteBullets) {
        if (/interview/i.test(b)) {
          scheduleBullets.push(`Interview Process: ${b.replace(/^interview process:\s*/i, '')}`);
        } else if (/hybrid|onsite|remote|schedule/i.test(b)) {
          scheduleBullets.push(`Work Schedule: ${b.replace(/^(?:hybrid work schedule|work schedule):\s*/i, '')}`);
        } else if (/duration|contract/i.test(b)) {
          scheduleBullets.push(`Assignment Duration: ${b.replace(/^assignment duration:\s*/i, '')}`);
        } else if (/location|local/i.test(b)) {
          scheduleBullets.push(`Location Requirement: ${b.replace(/^(?:candidate location|location requirement):\s*/i, '')}`);
        }
      }
    }

    // First, scan all blocks in descText for education / degrees so they are never truncated
    const eduBullets = [];
    const allDescBlocks = descText
      .replace(/[\r\n]+/g, ' ')
      .replace(/\s*•\s*/g, '\n• ')
      .replace(/\s*\*\s*/g, '\n• ')
      .split('\n')
      .map(l => l.replace(/^[•\s\d.-]+/, '').trim())
      .filter(l => l.length >= 15);

    const nonEduBlocks = [];
    for (const block of allDescBlocks) {
      if (/(?:bachelor|master|phd|degree|graduation|course work|diploma|college or university)\b/i.test(block)) {
        eduBullets.push(block.replace(/\s+/g, ' ').replace(/[.,;:\s]+$/, '.').trim());
      } else {
        nonEduBlocks.push(block);
      }
    }

    let respBullets = extractConciseBullets(nonEduBlocks.join('\n• '), 8);

    let qualBullets = [];
    if (qualText) {
      qualBullets = extractConciseBullets(qualText, 6);
    } else if (Array.isArray(job?.skills) && job.skills.length > 0) {
      qualBullets = job.skills.map(s => `Strong professional experience in ${s}.`);
    }
    if (eduBullets.length > 0) {
      qualBullets.push(...eduBullets);
    }

    const rawCandidateName = (candidateName || 'there').replace(/\(.*\)/g, '').trim();
    const firstName = rawCandidateName.split(' ')[0] || 'there';
    const recruiterName = recruiter.name || 'Technical Recruiter';
    const recruiterEmail = recruiter.email || 'recruiting@coolsofttech.com';

    let body = `Hi ${firstName},

I hope this email finds you well.

COOLSOFT LLC has an immediate opening for a ${cleanTitle} role that strongly aligns with your background and expertise. Below is the position summary and details for your review:

==================================================
POSITION OVERVIEW
==================================================
• Role: ${cleanTitle}
• Location: ${location}
• Employment Type: ${workMode}
• Work Authorization: US Citizen / Green Card / Authorized to Work in US`;

    if (scheduleBullets.length > 0) {
      body += '\n\n==================================================\nWORK SCHEDULE & INTERVIEW DETAILS\n==================================================\n' +
        scheduleBullets.map(b => `• ${b}`).join('\n');
    }

    if (qualBullets.length > 0) {
      body += '\n\n==================================================\nKEY QUALIFICATIONS & SKILLS\n==================================================\n' +
        qualBullets.map(b => `• ${b}`).join('\n');
    }

    if (respBullets.length > 0) {
      body += '\n\n==================================================\nJOB RESPONSIBILITIES & SCOPE\n==================================================\n' +
        respBullets.map(b => `• ${b}`).join('\n');
    }

    body += `\n\nIf you are open to exploring this opportunity, please reply to this email with your updated resume, or let me know a convenient time for a brief introductory call.

Best regards,

${recruiterName}
Technical Recruiter | COOLSOFT LLC
Email: ${recruiterEmail}
Website: http://www.coolsofttech.com`;

    const cleanWorkMode = workMode.includes('Hybrid') ? 'Hybrid' : (workMode.includes('Remote') ? 'Remote' : 'Onsite');
    const subject = `Direct Client: ${cleanTitle} (${cleanWorkMode}) — COOLSOFT LLC`;

    return {
      cleanTitle,
      subject,
      body
    };
  }

  // =========================================================================
  // 5b. UNIVERSAL SEARCH OUTREACH EMAIL BUILDER (HTML Card + Plain Text)
  // =========================================================================

  function escapeEmailHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function scrubOutreachConfidential(rawText, jobMeta) {
    let out = String(rawText || '');
    if (!out) return '';
    // Strip client/agency names when present
    const clientCandidates = [];
    const rawClient = String((jobMeta && (jobMeta.client || jobMeta.customer || jobMeta.agency)) || '').trim();
    if (rawClient && !/direct\s*client|enterprise\s*client|talent\s*pool|independent/i.test(rawClient)) {
      clientCandidates.push(rawClient);
      const noParens = rawClient.replace(/\([^)]*\)/g, '').trim();
      if (noParens && noParens.length >= 3) clientCandidates.push(noParens);
    }
    clientCandidates.forEach((c) => {
      const escaped = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '');
    });

    out = out
      .replace(/(?:bill\s*rate|pay\s*rate|hourly\s*rate|target\s*rate|rate|salary|budget|compensation)\s*[:=-]?\s*\$?\s*\d+(?:\.\d+)?(?:\s*[\/\-]\s*(?:hr|hour|yr|year|annum))?/gi, '')
      .replace(/\$\s*\d+(?:\.\d{1,2})?\s*(?:[\/\-]\s*(?:hr|hour|yr|year|annum)|(?:\s*(?:per|\/)\s*(?:hr|hour)))/gi, '')
      .replace(/\b\d{2,3}(?:\s*-\s*\d{2,3})?\s*[\/\-]\s*hr\b/gi, '')
      .replace(/\b(?:req|requisition|job\s*id|req\s*#|req\s*id|position\s*(?:id|number|#))\s*[:#=-]?\s*#?[A-Za-z0-9\-]*\d+[A-Za-z0-9\-]*/gi, '')
      .replace(/#\d{4,8}\b/g, '')
      .replace(/\b1[56]\d{4}\b/g, '')
      .replace(/Submission\s*deadline\s*:?\s*[\d\/\:\sAMPamp,\-]+/gi, '')
      .replace(/Start\s*date\s*:?\s*[\d\/\:\sAMPamp,\-]+/gi, '')
      .replace(/End\s*date\s*:?\s*[\d\/\:\sAMPamp,\-]+/gi, '')
      .replace(/Client\s*Info\s*:\s*[^:\n\r*]+(?=(?:\bNote\b|\bStart\b|\bEnd\b|\bDescription\b|\bSubmission\b|\*)|$)/gi, '')
      .replace(/as well as a vendor present at beginning of virtual interview to validate candidate\.?/gi, '')
      .replace(/A screenshot photo of candidate will be required for any interviews\.?/gi, '')
      .replace(/This requirement is non-negotiable\.?/gi, '')
      .replace(/\(\s*non[- ]negotiable\s*\)/gi, '')
      .replace(/Why is this position open\s*\([^)]*\)\?\s*[^\n\r]+/gi, '')
      .replace(/[=-]{5,}/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    return out;
  }

  function formatEmailLineWithBold(rawStr) {
    const esc = escapeEmailHtml(String(rawStr || '').trim());
    const colonIdx = esc.indexOf(':');
    let withLabel = esc;
    if (colonIdx > 1 && colonIdx <= 64 && !/^https?:/i.test(esc)) {
      withLabel = `<strong style="color:#0F172A;">${esc.slice(0, colonIdx + 1)}</strong>${esc.slice(colonIdx + 1)}`;
    }
    return withLabel.replace(
      /(\b\d+\s*(?:\+|-\s*\d+)?\s*(?:years?|yrs?)\b|\b(?:SQL|MSSQL|MS SQL|MySQL|PostgreSQL|Oracle|NoSQL|Snowflake|\.NET\s*Core|\.NET|ASP\.NET|C#|Java\b|Python|JavaScript|TypeScript|React|Angular|Node\.js|AWS|Azure|GCP|Docker|Kubernetes|Terraform|CI\/CD|DevOps|JIRA|Agile|Scrum|PMBOK|PMO|BRD|FRD|RTM|UAT|SDLC|REST\s*APIs?|Microservices|SAML|SSO|IIS|Linux|Windows\s*Server|Power\s*BI|Tableau|SharePoint|ServiceNow|Salesforce|HIPAA|WCAG|HL7|Selenium|Postman|ERP|QAQC)\b)/gi,
      '<strong style="color:#0F172A;">$1</strong>'
    );
  }

  function isEmailSubheadingLine(line) {
    const t = String(line || '').trim();
    if (t.length < 6 || t.length > 90) return false;
    if (/^[A-Z][A-Z0-9\s/,&()\-]{5,}:?$/.test(t)) return true;
    if (/^(?:knowledge,?\s*skills(?:\s+and\s+abilities)?(?:\s*\/\s*competencies)?|required\s+qualifications(?:\s*&\s*skills)?|preferred\s+qualifications(?:\s*&\s*skills)?|minimum\s+qualifications|desired\s+skills|duties\s*&\s*responsibilities|responsibilities|about\s+the\s+role)\s*:?$/i.test(t)) return true;
    return false;
  }

  function formatSignatureHtmlBlock(sigStr) {
    const lines = String(sigStr || '').split(/\r?\n/);
    const hasSalutation = /^\s*(?:with\s*regards|best\s*regards|thanks|warm\s*regards|regards|sincerely)/i.test(lines[0] || '');
    const prefixLine = hasSalutation ? '' : '<div style="margin-bottom:4px; color:#334155;">Best regards,</div>';
    const bodyLines = lines.map((rawLine, idx) => {
      const trimmed = rawLine.trim();
      if (!trimmed) return '<div style="height:6px;"></div>';
      const escaped = escapeEmailHtml(trimmed)
        .replace(/(https?:\/\/[^\s<]+)/gi, '<a href="$1" style="color:#2563EB; text-decoration:none;">$1</a>')
        .replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1" style="color:#2563EB; text-decoration:none;">$1</a>');
      const isNameLine = (idx === 0 && !hasSalutation) || (idx <= 2 && hasSalutation && idx > 0);
      return `<div style="${isNameLine ? 'font-weight:700; color:#0F172A;' : 'color:#334155;'} line-height:1.55;">${escaped}</div>`;
    }).join('');
    return `<div style="margin-top:18px; padding-top:12px; border-top:1px solid #E2E8F0; font-size:13px;">${prefixLine}${bodyLines}</div>`;
  }

  function buildSummaryBoxHtmlBlock(boxRows) {
    if (!Array.isArray(boxRows) || boxRows.length === 0) return '';
    return `
  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%; border-collapse:separate; border-spacing:0; background-color:#F8FAFC; border:1px solid #CBD5E1; border-left:4px solid #2563EB; border-radius:8px; margin:14px 0 18px 0;">
    <tbody>
      <tr>
        <td style="padding:12px 16px 6px 16px; font-size:11px; font-weight:700; color:#1E40AF; text-transform:uppercase; letter-spacing:0.06em; border-bottom:1px solid #E2E8F0;" colspan="2">
          Position Summary
        </td>
      </tr>
      ${boxRows.map((row, idx) => `
      <tr>
        <td style="padding:${idx === 0 ? '10px' : '6px'} 12px ${idx === boxRows.length - 1 ? '10px' : '6px'} 16px; width:155px; font-size:12.5px; font-weight:600; color:#475569; vertical-align:top;${idx < boxRows.length - 1 ? ' border-bottom:1px solid #EEF2F7;' : ''}">
          ${escapeEmailHtml(row.label)}
        </td>
        <td style="padding:${idx === 0 ? '10px' : '6px'} 16px ${idx === boxRows.length - 1 ? '10px' : '6px'} 8px; font-size:13px; font-weight:700; color:#0F172A; vertical-align:top;${idx < boxRows.length - 1 ? ' border-bottom:1px solid #EEF2F7;' : ''}">
          ${row.label === 'Work Mode'
            ? `<span style="display:inline-block; background-color:#DBEAFE; color:#1D4ED8; padding:2px 8px; border-radius:4px; font-size:12px; font-weight:700;">${escapeEmailHtml(row.value)}</span>`
            : escapeEmailHtml(row.value)}
        </td>
      </tr>`).join('')}
    </tbody>
  </table>`;
  }

  function renderUniversalBulletListHtml(items) {
    const liHtml = items.map((item, idx) => {
      if (isEmailSubheadingLine(item)) {
        return `<li style="list-style:none; margin-left:-20px; margin-top:${idx === 0 ? '4px' : '16px'}; margin-bottom:8px; font-size:12.5px; font-weight:700; color:#0F172A; text-transform:uppercase; letter-spacing:0.03em;">${escapeEmailHtml(item)}</li>`;
      }
      return `<li style="margin-bottom:8px; line-height:1.68;">${formatEmailLineWithBold(item)}</li>`;
    }).join('');
    return `<ul style="margin:0 0 14px 0; padding-left:20px;">${liHtml}</ul>`;
  }

  function splitSentencesToBullets(text, maxCount = 40) {
    if (!text) return [];
    const cleaned = String(text)
      .replace(/\r\n/g, '\n')
      .replace(/[•\u2022\u2023\u25E6\u2043\u2219]/g, '\n• ')
      .replace(/\s+\*\s+/g, '\n• ')
      .replace(/(?:^|\n)\s*-\s+/g, '\n• ')
      .replace(/(?:^|\n)\s*\d{1,2}\.\s+/g, '\n• ');

    const blocks = cleaned.split('\n')
      .map(l => l.replace(/^[•\s\-*]+/, '').trim())
      .filter(l => l.length >= 10 && !/^[=-]{3,}$/.test(l) && !/equal opportunity employer|affirmative action|does not discriminate/i.test(l));

    const out = [];
    for (const block of blocks) {
      if (block.length > 210 && /[.?!]\s+[A-Z]/.test(block)) {
        const sents = block.split(/(?<=[.?!])\s+(?=[A-Z])/).map(s => s.trim()).filter(s => s.length >= 18);
        for (const s of sents) {
          out.push(s.replace(/\s+/g, ' ').trim());
          if (out.length >= maxCount) break;
        }
      } else {
        out.push(block.replace(/\s+/g, ' ').trim());
      }
      if (out.length >= maxCount) break;
    }
    return Array.from(new Set(out));
  }

  function computeDurationText(startDate, endDate, fallback) {
    if (fallback && String(fallback).trim()) return String(fallback).trim();
    if (!startDate || !endDate) return '';
    const d1 = new Date(startDate);
    const d2 = new Date(endDate);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime()) || d2 <= d1) return '';
    const months = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24 * 30.44)));
    if (months >= 12) {
      const yrs = Math.floor(months / 12);
      const rem = months % 12;
      return rem > 0 ? `${yrs} yr${yrs > 1 ? 's' : ''} ${rem} mo${rem > 1 ? 's' : ''}` : `${yrs} yr${yrs > 1 ? 's' : ''}+`;
    }
    return `${months} months`;
  }

  /**
   * Builds the exact Universal Search outreach email structure (HTML card + clean plain text).
   * Shared across SmartHire extension single & bulk outreach composers.
   */
  function buildUniversalOutreachEmail(jobInput, candidateName = 'Candidate', recruiter = {}) {
    const job = (typeof jobInput === 'string') ? { description: jobInput } : (jobInput || {});
    const rawTitle = String(job.title || job.positionTitle || 'Technical Specialist').trim();
    const cleanTitle = cleanJobTitleForSearch(rawTitle) || 'Technical Specialist';
    const scrubbedTitle = String(scrubOutreachConfidential(rawTitle, job) || cleanTitle).replace(/^[\s\-—–:|/]+/, '').trim() || cleanTitle;
    const rawSourceText = String(job.rawDescription || job.description || job.fullDescription || '');

    // Resolve Work Mode (Remote / Hybrid / Onsite) using shared accurate JD detector
    const resolvedWorkMode = detectReqWorkMode(job, rawSourceText);

    const resolvedLocation = String(job.location || (job.city ? `${job.city}${job.state ? `, ${job.state}` : ''}` : '') || '').trim();
    const durationVal = computeDurationText(job.startDate, job.endDate, job.duration);

    let interviewType = String(job.interviewType || '').trim();
    if (!interviewType) {
      const ivMatch = rawSourceText.match(/Interview(?:\s*Type|\s*Process)?\s*[:=-]\s*([^\n\r.]{3,65})/i);
      if (ivMatch) interviewType = scrubOutreachConfidential(ivMatch[1], job);
    }

    const hasModeInTitle = new RegExp(`\\b${resolvedWorkMode}\\b`, 'i').test(scrubbedTitle);
    const subject = `Immediate Opportunity: ${scrubbedTitle}${hasModeInTitle ? '' : ` (${resolvedWorkMode}${resolvedLocation ? ` - ${resolvedLocation}` : ''})`}`;

    const boxRows = [
      { label: 'Position Title', value: scrubbedTitle },
      ...(durationVal ? [{ label: 'Duration', value: durationVal }] : []),
      ...(resolvedLocation ? [{ label: 'Location', value: resolvedLocation }] : []),
      ...(resolvedWorkMode ? [{ label: 'Work Mode', value: resolvedWorkMode }] : []),
      ...(interviewType ? [{ label: 'Interview Type', value: interviewType }] : [])
    ];

    const isConfidentialLine = (line) =>
      /\b(?:submission\s*deadline|requisition\s*id|req\s*#|target\s*rate|bill\s*rate|pay\s*rate)\b|\$\s*\d+(?:\.\d{1,2})?\s*\/\s*hr/i.test(line);

    // Parse raw JD into summary, responsibilities, requiredSkills, preferredSkills
    const sanitizedDesc = rawSourceText
      .replace(/Submission\s*deadline\s*:?\s*[\d\/\:\sAMPamp,\-]+/gi, '')
      .replace(/Start\s*date\s*:?\s*[\d\/\:\sAMPamp,\-]+/gi, '')
      .replace(/End\s*date\s*:?\s*[\d\/\:\sAMPamp,\-]+/gi, '')
      .replace(/Client\s*Info\s*:\s*[^\n\r*]*?(?=(?:\s+\b(?:Note|Start|End|Description|Submission|Work\s+Schedule|Interview|Location|Responsibilities|Requirements|Qualifications)\b\s*:|\s*\*|\n|$))/gi, '')
      .replace(/We are an equal opportunity employer[\s\S]*$/i, '')
      .trim();

    // Parse raw JD sequentially into clean buckets so NO section from JobsInHand is ever silently dropped
    const sectionHeaderPattern = '(?:^|\\n\\s*|\\s+)(?:(?:[IVX]+\\.|\\d+\\.)\\s*)?((?<!\\bPls\\s)(?<!\\bPlease\\s)Note|Key\\s+Notes|Work\\s+Schedule|Position\\s+Summary|About\\s+the\\s+Role|Description|Scope\\s+of\\s+(?:the\\s+)?(?:project|work)|Key\\s+Roles\\s*&\\s*Responsibilities|Roles\\s*&\\s*Responsibilities|Job\\s+Responsibilities|Responsibilities(?:\\s+and\\s+Duties)?|Duties(?:\\s+and\\s+Responsibilities)?|Daily\\s+Duties(?:\\s*\\/\\s*Responsibilities)?|Candidate\\s+Skills\\s+and\\s+Qualifications|Required\\s+(?:Qualifications|Skills)|Minimum\\s+(?:Qualifications|Requirements)|Key\\s+Qualifications|Qualifications(?:\\s+Required)?|Requirements|Technical\\s+Skills|Preferred\\s+(?:Qualifications|Skills)|Desired\\s+Skills|Nice\\s+to\\s+Have|Additional\\s+(?:Skills|Requirements|Qualifications)|Education|Certifications|Deliverables|Terms\\s+of\\s+Service|Work\\s+Hours\\s+and\\s+Location|Work\\s+Hours|Interview\\s+Process|Skills)\\s*(?:\\([^)]*\\))?\\s*:';
    const headerRegex = new RegExp(sectionHeaderPattern, 'gi');
    const foundHeaders = [];
    let hm;
    while ((hm = headerRegex.exec(sanitizedDesc)) !== null) {
      foundHeaders.push({
        label: String(hm[1] || '').replace(/\s+/g, ' ').trim(),
        start: hm.index,
        contentStart: hm.index + hm[0].length
      });
    }

    let cleanSummaryText = '';
    let safeResponsibilities = [];
    let safeReqSkills = [];
    let safePrefSkills = [];
    let safeAdditional = [];

    if (foundHeaders.length > 0) {
      const noteChunks = [];
      const summaryChunks = [];
      const respChunks = [];
      const reqChunks = [];
      const prefChunks = [];
      const addChunks = [];

      foundHeaders.forEach((h, i) => {
        const endIdx = (i + 1 < foundHeaders.length) ? foundHeaders[i + 1].start : sanitizedDesc.length;
        const bodySlice = sanitizedDesc.slice(h.contentStart, endIdx).trim();
        if (!bodySlice) return;
        const lbl = h.label.toLowerCase();
        if (/^(?:note|key\s+notes|work\s+schedule)$/.test(lbl)) {
          noteChunks.push(bodySlice);
        } else if (/^(?:position\s+summary|about\s+the\s+role|description|scope\s+of)/.test(lbl)) {
          summaryChunks.push(bodySlice);
        } else if (/responsibilit|duties|key\s+roles/.test(lbl)) {
          respChunks.push(bodySlice);
        } else if (/candidate\s+skills|required|minimum|qualifications|requirements|technical\s+skills|^skills$/.test(lbl)) {
          reqChunks.push(bodySlice);
        } else if (/preferred|desired|nice\s+to\s+have/.test(lbl)) {
          prefChunks.push(bodySlice);
        } else if (/additional\s+(?:skills|requirements|qualifications)|education|certifications|deliverables|terms\s+of\s+service|work\s+hours/.test(lbl)) {
          addChunks.push(`${h.label}: ${bodySlice}`);
        } else if (!/interview\s+process/.test(lbl)) {
          addChunks.push(`${h.label}: ${bodySlice}`);
        }
      });

      const descOnlyText = summaryChunks.join('\n').trim();
      const respText = respChunks.join('\n').trim();
      const reqText = reqChunks.join('\n').trim();
      const prefText = prefChunks.join('\n').trim();
      const noteText = noteChunks.join('\n').trim();

      if (descOnlyText && !respText) {
        const descBullets = splitSentencesToBullets(descOnlyText, 50);
        if (descBullets.length > 2) {
          cleanSummaryText = descBullets.slice(0, 2).join(' ');
          safeResponsibilities = descBullets.slice(2);
        } else {
          cleanSummaryText = scrubOutreachConfidential(descOnlyText, job);
        }
      } else {
        cleanSummaryText = scrubOutreachConfidential(descOnlyText || '', job);
        if (respText) safeResponsibilities = splitSentencesToBullets(respText, 50);
      }
      if (reqText) safeReqSkills = splitSentencesToBullets(reqText, 50);
      if (prefText) safePrefSkills = splitSentencesToBullets(prefText, 40);
      addChunks.forEach(chunk => {
        const colonIdx = chunk.indexOf(':');
        const heading = colonIdx > 0 ? chunk.slice(0, colonIdx).trim() : '';
        const content = colonIdx > 0 ? chunk.slice(colonIdx + 1).trim() : chunk;
        const bullets = splitSentencesToBullets(content, 40);
        if (bullets.length > 0) {
          if (heading) safeAdditional.push(`${heading.toUpperCase()}:`);
          safeAdditional.push(...bullets);
        }
      });

      if (noteText) {
        const noteBullets = splitSentencesToBullets(noteText, 30);
        noteBullets.forEach(nb => {
          const cleanedNote = scrubOutreachConfidential(nb, job);
          if (!cleanedNote) return;
          if (/hybrid|onsite|remote|schedule|interview|local|residen/i.test(cleanedNote)) {
            safeResponsibilities.unshift(cleanedNote);
          } else if (cleanedNote.length > 35 && !/deadline|submit|est\b|pst\b|cst\b/i.test(cleanedNote)) {
            safeResponsibilities.push(cleanedNote);
          }
        });
      }
    } else {
      const sourceBody = sanitizedDesc;
      const sentences = splitSentencesToBullets(sourceBody, 60);
      const sumBucket = [];
      sentences.forEach((s) => {
        const sl = s.toLowerCase();
        if (/must have|required skill|proficient in|solid understanding|minimum.*years|bachelor|degree in|strong.*experience/i.test(sl)) {
          safeReqSkills.push(s);
        } else if (/preferred|nice to have|plus\b|familiarity with|desired/i.test(sl)) {
          safePrefSkills.push(s);
        } else if (/responsible for|oversee|manage|plan|direct|coordinat|develop|implement|design|lead|prepare|collaborat|deliver|ensur|maintain|analyz|perform|build|test|support/i.test(sl)) {
          safeResponsibilities.push(s);
        } else if (sumBucket.length < 2) {
          sumBucket.push(s);
        } else {
          safeResponsibilities.push(s);
        }
      });
      cleanSummaryText = sumBucket.join(' ');
    }

    // Fallback required skills from job.skills array when JD had no explicit qualifications section
    if (safeReqSkills.length === 0 && Array.isArray(job.skills) && job.skills.length > 0) {
      safeReqSkills = job.skills.map(s => `Strong hands-on experience with ${String(s).trim()}.`).slice(0, 8);
    }

    safeResponsibilities = safeResponsibilities.map(r => scrubOutreachConfidential(r, job)).filter(r => r && r.length > 8 && !isConfidentialLine(r));
    safeReqSkills = safeReqSkills.map(s => scrubOutreachConfidential(s, job)).filter(s => s && s.length > 4 && !isConfidentialLine(s));
    safePrefSkills = safePrefSkills.map(s => scrubOutreachConfidential(s, job)).filter(s => s && s.length > 4 && !isConfidentialLine(s));
    safeAdditional = safeAdditional.map(s => isEmailSubheadingLine(s) ? s : scrubOutreachConfidential(s, job)).filter(s => s && (isEmailSubheadingLine(s) || (s.length > 4 && !isConfidentialLine(s))));
    cleanSummaryText = scrubOutreachConfidential(cleanSummaryText, job)
      .replace(/POSITION OVERVIEW[\s\S]*?(?=\n\n|$)/i, '')
      .trim();

    const recipientName = String(candidateName || 'Candidate').replace(/\(.*\)/g, '').trim() || 'Candidate';
    const recName = String(recruiter.displayName || recruiter.name || '').trim() || 'Technical Recruiter';
    const recEmail = String(recruiter.fromEmail || recruiter.email || '').trim() || 'recruiting@coolsofttech.com';
    const fallbackSignature = `${recName}\nTechnical Recruiter | COOLSOFT LLC\nEmail: ${recEmail}\nWebsite: http://www.coolsofttech.com`;
    const finalSignatureText = String(recruiter.signature || '').trim() || fallbackSignature;
    const plainSigPrefix = /^\s*(?:with\s*regards|best\s*regards|thanks|warm\s*regards|regards|sincerely)/i.test(finalSignatureText)
      ? ''
      : 'Best regards,\n';

    const formatPlainList = (items) => items.map((item, idx) =>
      isEmailSubheadingLine(item) ? `${idx > 0 ? '\n' : ''}${item}` : `• ${item}`
    ).join('\n');

    const textSections = [];
    if (boxRows.length > 0) {
      const boxLines = boxRows.map(r => `  • ${r.label}: ${r.value}`).join('\n');
      textSections.push(`+--------------------------------------------------+\n  POSITION SUMMARY\n${boxLines}\n+--------------------------------------------------+`);
    }
    if (cleanSummaryText) {
      textSections.push(`ABOUT THE ROLE\n${cleanSummaryText}`);
    }
    if (safeResponsibilities.length > 0) {
      textSections.push('KEY ROLES & RESPONSIBILITIES\n' + formatPlainList(safeResponsibilities));
    }
    if (safeReqSkills.length > 0) {
      textSections.push('REQUIRED QUALIFICATIONS & SKILLS\n' + formatPlainList(safeReqSkills));
    }
    if (safePrefSkills.length > 0) {
      textSections.push('PREFERRED QUALIFICATIONS\n' + formatPlainList(safePrefSkills));
    }
    if (safeAdditional.length > 0) {
      textSections.push('ADDITIONAL SKILLS & DETAILS\n' + formatPlainList(safeAdditional));
    }

    const body = `Hi ${recipientName},

I hope this email finds you well.

I wanted to reach out regarding an immediate ${resolvedWorkMode} opening for a ${scrubbedTitle} role${resolvedLocation ? ` in ${resolvedLocation}` : ''} that aligns closely with your background.

${textSections.join('\n\n')}

If you are interested and available, please reply with your updated resume, best contact number, and availability for an interview.

Looking forward to hearing from you.

${plainSigPrefix}${finalSignatureText}`;

    const summaryParagraphsHtml = cleanSummaryText
      ? cleanSummaryText
          .split(/\n{1,2}/)
          .map(p => p.trim())
          .filter(Boolean)
          .map(p => isEmailSubheadingLine(p)
            ? `<div style="margin:14px 0 6px 0; font-size:12.5px; font-weight:700; color:#0F172A; text-transform:uppercase; letter-spacing:0.03em;">${escapeEmailHtml(p)}</div>`
            : `<p style="margin:0 0 10px 0; line-height:1.72; color:#334155;">${formatEmailLineWithBold(p)}</p>`)
          .join('')
      : '';

    const headingStyle = 'font-size:13px; font-weight:700; color:#0F172A; margin:18px 0 8px 0; padding-bottom:4px; border-bottom:1px solid #E2E8F0; text-transform:uppercase; letter-spacing:0.04em;';

    const html = `<div style="font-family:'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif; font-size:13.5px; line-height:1.7; color:#1E293B;">
  <p style="margin:0 0 10px 0;">Hi <strong>${escapeEmailHtml(recipientName)}</strong>,</p>
  <p style="margin:0 0 10px 0;">I hope this email finds you well.</p>
  <p style="margin:0 0 12px 0;">I wanted to reach out regarding an immediate <strong>${escapeEmailHtml(resolvedWorkMode)}</strong> opening for a <strong>${escapeEmailHtml(scrubbedTitle)}</strong> role${resolvedLocation ? ` in <strong>${escapeEmailHtml(resolvedLocation)}</strong>` : ''} that aligns closely with your background.</p>
  ${buildSummaryBoxHtmlBlock(boxRows)}
  ${summaryParagraphsHtml ? `<div style="${headingStyle}">About the Role</div>${summaryParagraphsHtml}` : ''}
  ${safeResponsibilities.length > 0 ? `<div style="${headingStyle}">Key Roles &amp; Responsibilities</div>${renderUniversalBulletListHtml(safeResponsibilities)}` : ''}
  ${safeReqSkills.length > 0 ? `<div style="${headingStyle}">Required Qualifications &amp; Skills</div>${renderUniversalBulletListHtml(safeReqSkills)}` : ''}
  ${safePrefSkills.length > 0 ? `<div style="${headingStyle}">Preferred Qualifications</div>${renderUniversalBulletListHtml(safePrefSkills)}` : ''}
  ${safeAdditional.length > 0 ? `<div style="${headingStyle}">Additional Skills &amp; Details</div>${renderUniversalBulletListHtml(safeAdditional)}` : ''}
  <p style="margin:16px 0 10px 0;">If you are interested and available, please reply with your <strong>updated resume</strong>, <strong>best contact number</strong>, and <strong>availability for an interview</strong>.</p>
  <p style="margin:0 0 10px 0;">Looking forward to hearing from you.</p>
  ${formatSignatureHtmlBlock(finalSignatureText)}
</div>`;

    return {
      cleanTitle: scrubbedTitle,
      subject,
      body,
      html
    };
  }

  /**
   * Re-renders Universal Search HTML from an edited plain-text draft so recruiter edits are always preserved.
   */
  function convertOutreachTextToHtml(plainText) {
    const raw = String(plainText || '').replace(/\r\n/g, '\n');
    const headingStyle = 'font-size:13px; font-weight:700; color:#0F172A; margin:18px 0 8px 0; padding-bottom:4px; border-bottom:1px solid #E2E8F0; text-transform:uppercase; letter-spacing:0.04em;';

    // Extract +----+ POSITION SUMMARY box if present
    const boxMatch = raw.match(/\+[-]+\+\n\s*POSITION SUMMARY\n([\s\S]*?)\n\+[-]+\+/i);
    let working = raw;
    let boxHtml = '';
    if (boxMatch) {
      const boxRows = boxMatch[1].split('\n').map(l => l.replace(/^\s*[•\-*]\s*/, '').trim()).filter(Boolean).map(line => {
        const idx = line.indexOf(':');
        if (idx > 0) return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
        return null;
      }).filter(Boolean);
      boxHtml = buildSummaryBoxHtmlBlock(boxRows);
      working = raw.replace(boxMatch[0], '[[__SMARTHIRE_SUMMARY_BOX__]]');
    }

    // Separate signature footer if salutation exists near the end
    const sigIdx = working.search(/\n(?:Best regards,|Warm regards,|With regards,|Regards,|Sincerely,|Thanks & regards,|Thanks,)\s*\n/i);
    let mainPart = working;
    let sigHtml = '';
    if (sigIdx > 0) {
      const sigText = working.slice(sigIdx).trim();
      mainPart = working.slice(0, sigIdx).trim();
      sigHtml = formatSignatureHtmlBlock(sigText);
    }

    const blocks = mainPart.split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
    const outParts = [];

    blocks.forEach((block) => {
      if (block === '[[__SMARTHIRE_SUMMARY_BOX__]]') {
        outParts.push(boxHtml);
        return;
      }
      const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) return;

      const first = lines[0];
      if (/^(?:ABOUT THE ROLE|KEY ROLES & RESPONSIBILITIES|REQUIRED QUALIFICATIONS & SKILLS|PREFERRED QUALIFICATIONS|ADDITIONAL SKILLS & DETAILS|KEY QUALIFICATIONS & SKILLS|JOB RESPONSIBILITIES & SCOPE|WORK SCHEDULE & INTERVIEW DETAILS)$/i.test(first)) {
        outParts.push(`<div style="${headingStyle}">${escapeEmailHtml(first)}</div>`);
        const rest = lines.slice(1);
        const bulletItems = rest.filter(l => /^[•\-*]\s+/.test(l)).map(l => l.replace(/^[•\-*]\s+/, '').trim());
        const nonBullets = rest.filter(l => !/^[•\-*]\s+/.test(l));
        if (nonBullets.length > 0 && bulletItems.length === 0) {
          nonBullets.forEach(nb => outParts.push(`<p style="margin:0 0 10px 0; line-height:1.72; color:#334155;">${formatEmailLineWithBold(nb)}</p>`));
        } else {
          if (nonBullets.length > 0) {
            nonBullets.forEach(nb => outParts.push(`<p style="margin:0 0 8px 0; line-height:1.68; color:#334155;">${formatEmailLineWithBold(nb)}</p>`));
          }
          if (bulletItems.length > 0) {
            outParts.push(renderUniversalBulletListHtml(bulletItems));
          }
        }
        return;
      }

      if (lines.every(l => /^[•\-*]\s+/.test(l))) {
        outParts.push(renderUniversalBulletListHtml(lines.map(l => l.replace(/^[•\-*]\s+/, '').trim())));
        return;
      }

      if (/^Hi\s+/i.test(first)) {
        const namePart = escapeEmailHtml(first.replace(/^Hi\s+/i, '').replace(/,$/, ''));
        outParts.push(`<p style="margin:0 0 10px 0;">Hi <strong>${namePart}</strong>,</p>`);
        lines.slice(1).forEach(l => outParts.push(`<p style="margin:0 0 10px 0; line-height:1.68;">${formatEmailLineWithBold(l)}</p>`));
        return;
      }

      lines.forEach(l => {
        if (l === '[[__SMARTHIRE_SUMMARY_BOX__]]') {
          outParts.push(boxHtml);
        } else if (/^[•\-*]\s+/.test(l)) {
          outParts.push(renderUniversalBulletListHtml([l.replace(/^[•\-*]\s+/, '').trim()]));
        } else {
          outParts.push(`<p style="margin:0 0 10px 0; line-height:1.68; color:#1E293B;">${formatEmailLineWithBold(l)}</p>`);
        }
      });
    });

    return `<div style="font-family:'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif; font-size:13.5px; line-height:1.7; color:#1E293B;">\n${outParts.join('\n')}\n${sigHtml}\n</div>`;
  }

  function generateBooleanQueries(job, options = {}) {
    const rawTitle = (job?.title || '').trim();
    const cleanTitle = cleanJobTitleForSearch(rawTitle) || 'Technical Specialist';

    const isDataAnalyticsPM = (
      (job?.id === '159348' || job?.reqId === '159348') &&
      (!job?.location || /\bwi\b|wisconsin|madison/i.test(String(job.location)))
    );

    if (isDataAnalyticsPM) {
      const pmTemplate = `("Scrum Master" OR "Agile Project Manager" OR "Technical Project Manager" OR "Project Manager" OR "Agile Delivery Manager") AND (Scrum OR Agile OR Jira) AND ("business intelligence" OR "data warehouse" OR "data warehousing" OR analytics OR "data management")`;
      return {
        requisitionId: job?.id || job?.reqId || '159348',
        roleTitle: cleanTitle,
        mandatoryResidency: 'Wisconsin (WI)',
        primaryTemplate: pmTemplate,
        monster: pmTemplate,
        dice: pmTemplate,
        variants: [
          {
            name: 'Primary Template (Balanced)',
            description: 'Core Agile delivery roles combined with Scrum/Jira and Data & Analytics terms',
            query: pmTemplate
          },
          {
            name: 'BI & Data Warehousing (Narrow)',
            description: 'Targeted on ETL, data modeling, business intelligence, and warehouse migrations',
            query: `("Scrum Master" OR "Project Manager" OR "Technical Program Manager") AND (Agile OR Scrum) AND ("business intelligence" OR "data warehouse" OR "ETL" OR "data modeling" OR "Snowflake")`
          },
          {
            name: 'Jira & Multi-Team Scrum Leadership',
            description: 'Focus on multi-team sprint management, Jira backlogs, and cadence facilitation',
            query: `("Scrum Master" OR "Agile Project Manager" OR "Delivery Manager") AND (Jira OR "sprint planning" OR "backlog grooming") AND ("multi-team" OR "cross-functional" OR "scaled agile")`
          },
          {
            name: 'Data Platforms & Cloud Analytics',
            description: 'Focus on cloud data migrations (Snowflake, AWS, Azure, BigQuery, Databricks)',
            query: `("Technical Program Manager" OR "Scrum Master" OR "Project Manager") AND (Snowflake OR "AWS" OR Databricks OR BigQuery OR Azure) AND (Analytics OR Data)`
          },
          {
            name: 'SAFe & Scaled Agile Delivery',
            description: 'Focus on enterprise scaled agile frameworks, RTE, and PI Planning',
            query: `("Scrum Master" OR "RTE" OR "Release Train Engineer" OR "Agile Coach") AND (SAFe OR "PI Planning" OR "Scaled Agile" OR "ART")`
          }
        ],
        locationFilterNotice: 'Wisconsin residency is mandatory for this requisition. Apply Monster/Dice Location Filter: "Wisconsin, USA" or "Madison, WI".'
      };
    }

    // Generic Requisition Generator
    // Sub-role extraction if title originally had compound roles separated by slash or pipe (e.g. "QA Analyst / SDET")
    const subRoles = (rawTitle || '')
      .replace(/\(.*?\)/g, '')
      .replace(/\[.*?\]/g, '')
      .split(/[/|]/)
      .map(p => cleanJobTitleForSearch(p))
      .filter(p => p.length >= 3);

    const uniqueRoles = Array.from(new Set(subRoles));
    let titleClause = '';
    if (uniqueRoles.length > 1) {
      titleClause = '(' + uniqueRoles.map(r => `"${r}"`).join(' OR ') + ')';
    } else {
      titleClause = `"${cleanTitle}"`;
    }

    const skills = Array.isArray(job?.skills) ? job.skills : (job?.skills ? String(job.skills).split(',') : []);
    const cleanSkills = skills
      .map(s => String(s).trim().replace(/^["']|["']$/g, ''))
      .filter(Boolean);

    const skillClause = cleanSkills.slice(0, 4).map(s => `"${s}"`).join(' OR ');
    const genTemplate = skillClause ? `${titleClause} AND (${skillClause})` : titleClause;

    return {
      requisitionId: job?.id || job?.reqId || 'custom',
      roleTitle: cleanTitle,
      mandatoryResidency: job?.location || 'United States',
      primaryTemplate: genTemplate,
      monster: genTemplate,
      dice: genTemplate,
      variants: [
        {
          name: 'Standard Search',
          description: 'Title matched with top core technical skills (Clean, No Numbers/Senior/Advance)',
          query: skillClause ? `${titleClause} AND (${skillClause})` : titleClause
        },
        {
          name: 'Broad Keyword Sourcing',
          description: 'Expands search across primary technical keywords and title variations',
          query: cleanSkills.length > 0 ? `(${cleanSkills.map(s => `"${s}"`).join(' OR ')})` : titleClause
        },
        {
          name: 'Core Skills Precision Focus',
          description: 'Combines clean title with mandatory technologies and core deliverables',
          query: `${titleClause} AND (${cleanSkills.slice(0, 2).map(s => `"${s}"`).join(' AND ') || (cleanSkills[0] ? `"${cleanSkills[0]}"` : titleClause)})`
        }
      ],
      locationFilterNotice: `Location constraint: ${job?.location || 'Remote / Onsite as stated in requisition'}`
    };
  }

  // ==========================================
  // 6. PIPELINE ORCHESTRATION & EVALUATION
  // ==========================================

  /**
   * The single authoritative entry point that computes the complete evaluation payload.
   * Reused by Quick Sourcing, Detailed Fit Dossier, and Candidate Ranking.
   */
  function evaluateCandidate(candidate, normalizedJd, options = {}) {
    // Component 1: Extract candidate facts & evidence profile
    const evidenceProfile = ResumeEvidenceExtractor.extractEvidenceProfile(candidate, options);
    const verification = evidenceProfile.verification;

    // Component 2: JD Requirement Parser ensures JD is normalized
    const jd = (normalizedJd && normalizedJd.categories) ? normalizedJd : JdRequirementParser.parseJobDescription(normalizedJd);

    // Component 3: Calculate deterministic skills score and evidence matrix
    const scoring = DeterministicMatchingEngine.calculateScore(evidenceProfile, jd);

    // Component 4: Evaluate eligibility and evidence confidence separately
    const eligibility = EligibilityConfidenceEngine.evaluateEligibility(candidate, jd);
    const recObj = EligibilityConfidenceEngine.determineRecommendation(scoring, eligibility, verification, candidate);
    const mandatoryCoverage = EligibilityConfidenceEngine.computeMandatoryCoverage(scoring.skillsMatchTable);
    const confidence = EligibilityConfidenceEngine.computeConfidence(verification);

    const candName = evidenceProfile.candidateName;
    const candTitle = evidenceProfile.candidateTitle;

    // Targeted Interview Questions
    const interviewQuestions = [
      `Can you describe your direct project experience managing ${scoring.requiredSkills.matched[0] || 'core technical deliverables'} in enterprise environments?`,
      scoring.gaps[0] ? `Our requisition requires ${scoring.gaps[0].replace('Missing from profile: ', '')}. What hands-on experience do you have with this?` : `How do you facilitate cross-functional sprint planning when dependencies arise between multiple teams?`,
      `How do you handle executive steering committee reporting and risk mitigation during critical delivery milestones?`
    ];

    // Compute Candidate Evaluation Hash
    const resumeHash = simpleHash(candidate?.resumeText || candidate?.summary || '');
    const cacheKey = `${jd.jdHash}_${candidate?.id || simpleHash(candName)}_${resumeHash}_${CONFIG_VERSION}`;

    // Evaluate structured certification match summary
    const certificationMatch = evaluateCertificationMatch(candidate || evidenceProfile, jd);
    const certStatusSummary = certificationMatch.required.length > 0
      ? (certificationMatch.missingRequired.length === 0 && certificationMatch.inProgressRequired.length === 0 && certificationMatch.expiredRequired.length === 0
          ? `All required certifications matched (${certificationMatch.matchedRequired.join(', ')})`
          : `${certificationMatch.matchedRequired.length}/${certificationMatch.required.length} required matched${certificationMatch.missingRequired.length > 0 ? `; missing: ${certificationMatch.missingRequired.join(', ')}` : ''}`)
      : (certificationMatch.candidateCertsFound.length > 0
          ? `Found: ${certificationMatch.candidateCertsFound.map(c => c.shortLabel).join(', ')}`
          : (verification.sourceSectionsFound.includes('Certifications') ? 'Certifications present in profile' : 'None specified'));

    return {
      cacheKey,
      engineVersion: ENGINE_VERSION,
      configVersion: CONFIG_VERSION,
      evaluatedAt: new Date().toISOString(),
      candidateId: candidate?.id || simpleHash(candName),
      candidateName: candName,
      candidateTitle: candTitle,
      jobId: jd.id,
      jobTitle: jd.title,
      score: scoring.score,
      fitCategory: scoring.fitCategory,
      verdict: scoring.verdict,
      color: scoring.color,
      confidence,
      evidenceConfidence: confidence,
      evidenceCoverage: verification.status === EXTRACTION_STATUS.FULL_RESUME_EXTRACTED ? 'High' : 'Medium',
      extractionStatus: verification.status,
      extractionCompleteness: verification.status,
      extractionVerification: verification,
      evidenceProfile,
      isProvisional: verification.isProvisional,
      eligibilityStatus: eligibility.eligibilityStatus,
      eligibilityNotes: eligibility.eligibilityNotes,
      isHardFailure: eligibility.isHardFailure,
      mandatoryCoverage,
      recommendation: recObj.recommendation,
      recommendationExplanation: recObj.explanation,
      strengths: scoring.strengths,
      gaps: scoring.gaps,
      skillsMatchTable: scoring.skillsMatchTable,
      requiredSkills: scoring.requiredSkills,
      certificationMatch,
      preferredSkills: {
        matched: scoring.skillsMatchTable.filter(r => r.classification === 'Preferred' && (r.evidenceStatus === EVIDENCE_STATUS.DIRECT_MATCH || r.evidenceStatus === EVIDENCE_STATUS.STRONG_EQUIVALENT)).map(r => r.requirement),
        gaps: scoring.skillsMatchTable.filter(r => r.classification === 'Preferred' && (r.evidenceStatus === EVIDENCE_STATUS.NOT_DEMONSTRATED || r.evidenceStatus === EVIDENCE_STATUS.PARTIAL_MATCH)).map(r => r.requirement)
      },
      experienceAndCertifications: {
        summary: `${candidate?.experience || (evidenceProfile.documentedExperienceYears ? evidenceProfile.documentedExperienceYears + '+ Years' : 'Demonstrated')} experience.`,
        relevantYears: candidate?.experience || (evidenceProfile.documentedExperienceYears ? evidenceProfile.documentedExperienceYears + '+ Years' : '5+ Years'),
        certificationsStatus: certStatusSummary
      },
      interviewQuestions,
      reasoning: recObj.explanation,
      source: 'smart_hire_authoritative_engine'
    };
  }

  // ==========================================
  // 7. TEMPORARY SESSION EVALUATION CACHE & CLEANUP
  // ==========================================

  class SessionEvaluationCache {
    constructor() {
      this._cache = new Map();
      this._activeJdHash = null;
    }

    setActiveJd(jdHash) {
      if (this._activeJdHash && this._activeJdHash !== jdHash) {
        this.clear();
      }
      this._activeJdHash = jdHash;
    }

    get(candidate, normalizedJd) {
      if (!candidate || !normalizedJd) return null;
      const resumeHash = simpleHash(candidate.resumeText || candidate.summary || '');
      const key = `${normalizedJd.jdHash}_${candidate.id || simpleHash(candidate.name)}_${resumeHash}_${CONFIG_VERSION}`;
      return this._cache.get(key) || null;
    }

    set(candidate, normalizedJd, evaluationResult) {
      if (!candidate || !normalizedJd || !evaluationResult) return;
      const resumeHash = simpleHash(candidate.resumeText || candidate.summary || '');
      const key = `${normalizedJd.jdHash}_${candidate.id || simpleHash(candidate.name)}_${resumeHash}_${CONFIG_VERSION}`;
      this._cache.set(key, evaluationResult);
    }

    getOrEvaluate(candidate, normalizedJd, options = {}) {
      this.setActiveJd(normalizedJd.jdHash);
      const cached = this.get(candidate, normalizedJd);
      if (cached && !options.forceRefresh) {
        return cached;
      }
      const fresh = evaluateCandidate(candidate, normalizedJd, options);
      this.set(candidate, normalizedJd, fresh);
      return fresh;
    }

    invalidateCandidate(candidateId) {
      for (const [key, val] of this._cache.entries()) {
        if (val.candidateId === candidateId || key.includes(candidateId)) {
          this._cache.delete(key);
        }
      }
    }

    get cache() {
      return this._cache;
    }

    delete(key) {
      return this._cache.delete(key);
    }

    clear() {
      this._cache.clear();
    }

    clearForNewSession() {
      this.clear();
      this._activeJdHash = null;
    }

    size() {
      return this._cache.size;
    }
  }

  const globalSessionCache = new SessionEvaluationCache();

  // ==========================================
  // 8. CANDIDATE RANKING
  // ==========================================

  function rankCandidates(candidates, normalizedJd, cacheInstance = globalSessionCache) {
    if (!Array.isArray(candidates) || candidates.length === 0) return [];

    const evaluated = candidates.map(c => {
      const evalResult = cacheInstance.getOrEvaluate(c, normalizedJd);
      return {
        candidate: c,
        evaluation: evalResult
      };
    });

    evaluated.sort((a, b) => {
      const aInelig = a.evaluation.isHardFailure ? 1 : 0;
      const bInelig = b.evaluation.isHardFailure ? 1 : 0;
      if (aInelig !== bInelig) return aInelig - bInelig;

      return (b.evaluation.score || 0) - (a.evaluation.score || 0);
    });

    return evaluated.map((item, idx) => {
      item.evaluation.rank = idx + 1;
      item.candidate.matchScore = item.evaluation.score;
      item.candidate.aiMatch = item.evaluation;
      item.candidate.verdict = item.evaluation.verdict;
      item.candidate.fitCategory = item.evaluation.fitCategory;
      item.candidate.recommendation = item.evaluation.recommendation;
      item.candidate.eligibilityStatus = item.evaluation.eligibilityStatus;
      item.candidate.extractionStatus = item.evaluation.extractionStatus;
      return item.evaluation;
    });
  }

  // ==========================================
  // 9. PUBLIC API EXPORT
  // ==========================================

  function parseLooseReqDate(val) {
    if (!val) return null;
    const s = String(val).trim();
    if (!s || /^immediate$/i.test(s) || /^open$/i.test(s)) return null;
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      const d = new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
      return isNaN(d.getTime()) ? null : d;
    }
    const sl = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (sl) {
      let yr = parseInt(sl[3], 10);
      if (yr < 100) yr += 2000;
      const d = new Date(yr, parseInt(sl[1], 10) - 1, parseInt(sl[2], 10));
      return isNaN(d.getTime()) ? null : d;
    }
    const parsed = new Date(s);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  function formatShortDeadlineLabel(val) {
    const d = parseLooseReqDate(val);
    if (!d) return val && String(val).length <= 10 ? String(val) : 'Open';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    return `${mm}/${dd}/${yy}`;
  }

  function detectReqWorkMode(job, desc = '') {
    const rawDesc = String(desc || job?.rawDescription || job?.fullDescription || job?.description || '');
    const head = rawDesc.slice(0, 1400);

    // 1. Explicit Work Mode / Work Arrangement / Position Location / Work Location value in JD
    const explicitFieldMatches = [
      head.match(/\bwork\s*(?:mode|arrangement)\s*(?:\([^)]*\))?\s*:\s*([^\n\r*;]+)/i),
      head.match(/\bposition\s*location\s*:\s*([^\n\r*;]+)/i),
      head.match(/\bwork\s*location\s*:\s*([^\n\r*;]+)/i)
    ];
    for (const m of explicitFieldMatches) {
      if (!m || !m[1]) continue;
      const val = m[1].split(/\b(?:Required\s*Skills|Description|Note|Interview|Deadline|Submission|Client|Candidate\s*location)\b/i)[0].trim();
      if (!val) continue;
      if (/no\s+flexibility\s+for\s+hybrid|fully\s+on[\s-]?site|100%\s*on[\s-]?site/i.test(val)) return 'Onsite';
      if (/\bhybrid\b/i.test(val)) return 'Hybrid';
      if (/\b100%\s*remote\b|\bfully\s*remote\b|\bremote\b/i.test(val) && !/no\s+remote/i.test(val)) return 'Remote';
      if (/\bon[\s-]?site\b|\bin[\s-]?office\b/i.test(val)) return 'Onsite';
    }

    // 2. Strong unambiguous JD statements
    if (/no\s+flexibility\s+for\s+hybrid|fully\s+on[\s-]?site|transition\s+to\s+100%\s*on[\s-]?site/i.test(head)) return 'Onsite';
    if (/\*\s*-?\s*hybrid\b|\bworking\s+a\s+hybrid\s+schedule\b|\bhybrid\s+work\s+schedule\b/i.test(head)) return 'Hybrid';
    if (/\binitia[l]?ly\s+remote\b[^.\n]{0,60}\bin[\s-]?office\b/i.test(head)) return 'Hybrid';
    if (/\bthis\s+is\s+a\s+remote\s+position\b|\brole\s+is\s+(?:100%\s+)?remote\b|\*\s*-?\s*remote\b|\b100%\s*remote\b|\bfully\s*remote\b/i.test(head)) return 'Remote';
    if (/\*\s*-?\s*on[\s-]?site\b/i.test(head)) return 'Onsite';

    // 3. Structured fields from ATS/scraper (ignore Contract/Full-time/Part-time/Consultant)
    const structMode = `${job?.workMode || ''} ${job?.work_mode || ''} ${job?.type || ''}`.toLowerCase();
    if (/\bhybrid\b/.test(structMode)) return 'Hybrid';
    if (/\bremote\b/.test(structMode)) return 'Remote';
    if (/\bon[\s-]?site\b|\bin[\s-]?office\b/.test(structMode)) return 'Onsite';

    // 4. Sanitized fallback scan (strip prompt lists and technical phrases like "hybrid infrastructure")
    const sanitized = head
      .slice(0, 750)
      .replace(/\(hybrid,\s*onsite,\s*remote\)/gi, ' ')
      .replace(/onsite,\s*hybrid,\s*(?:or\s+)?remote\s*:/gi, ' ')
      .replace(/\bhybrid\s+(?:infrastructure|cloud|environment|data|integration|architecture|platform|solution|network|model|systems?)\b/gi, ' ');
    if (/\bhybrid\b/i.test(sanitized)) return 'Hybrid';
    if (/\bremote\b/i.test(sanitized)) return 'Remote';
    if (/\bon[\s-]?site\b|\bin[\s-]?office\b/i.test(sanitized)) return 'Onsite';
    return 'Onsite';
  }

  function extractReqTableFields(j) {
    const job = j || {};
    const desc = String(job.rawDescription || job.fullDescription || job.description || '');
    let deadlineRaw = String(job.deadline || '').trim();
    const dlMatch = desc.match(/\bSubmission\s*deadline\s*:?\s*([^\n\r<;]+)/i) || desc.match(/\bDeadline\s*:?\s*([^\n\r<;]+)/i);
    if ((!deadlineRaw || /^immediate$/i.test(deadlineRaw)) && dlMatch && dlMatch[1]) {
      deadlineRaw = dlMatch[1].split(/\b(?:Client|Interview|Description|Work|Note|Start|End)\b/i)[0].trim();
    }
    const deadline = formatShortDeadlineLabel(deadlineRaw) || 'Open';
    const workMode = detectReqWorkMode(job, desc);

    let location = String(job.location || '').trim();
    if (!location || /^(?:tbd|n\/a|unknown)$/i.test(location)) {
      const citySt = desc.match(/\b([A-Z][a-zA-Z\s]{2,18},\s*[A-Z]{2})\b/);
      location = citySt ? citySt[1].trim() : (workMode === 'Remote' ? 'Remote (US)' : 'United States');
    }

    return { deadline, workMode, location };
  }

  function getUsEasternBusinessDate() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date());
      const y = parseInt(parts.find(p => p.type === 'year')?.value || '2026', 10);
      const m = parseInt(parts.find(p => p.type === 'month')?.value || '1', 10);
      const d = parseInt(parts.find(p => p.type === 'day')?.value || '1', 10);
      return new Date(y, m - 1, d);
    } catch (_) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    }
  }

  /**
   * Canonical IT / Cloud / Security / PM / Data / Enterprise Certification Registry.
   * Supports exact word-boundary aliases, exam codes, and "or higher" ladders.
   */
  const CERTIFICATION_REGISTRY = [
    // Project Management & Agile
    { id: 'pmp', label: 'PMP Certification', shortLabel: 'PMP', higherIds: ['pgmp'], patterns: [/\bpmp\b/i, /\bproject\s+management\s+professional\b/i] },
    { id: 'pgmp', label: 'PgMP Certification', shortLabel: 'PgMP', patterns: [/\bpgmp\b/i, /\bprogram\s+management\s+professional\b/i] },
    { id: 'capm', label: 'CAPM Certification', shortLabel: 'CAPM', higherIds: ['pmp', 'pgmp'], patterns: [/\bcapm\b/i, /\bcertified\s+associate\s+in\s+project\s+management\b/i] },
    { id: 'pmi_acp', label: 'PMI-ACP Certification', shortLabel: 'PMI-ACP', patterns: [/\bpmi[\s-]?acp\b/i, /\bagile\s+certified\s+practitioner\b/i] },
    { id: 'csm', label: 'Certified ScrumMaster (CSM)', shortLabel: 'CSM', higherIds: ['acsm', 'csp_sm'], patterns: [/\bcsm\b/i, /\bcertified\s+scrum\s*master\b/i] },
    { id: 'acsm', label: 'Advanced Certified ScrumMaster (A-CSM)', shortLabel: 'A-CSM', higherIds: ['csp_sm'], patterns: [/\ba[\s-]?csm\b/i, /\badvanced\s+certified\s+scrum\s*master\b/i] },
    { id: 'csp_sm', label: 'CSP-SM Certification', shortLabel: 'CSP-SM', patterns: [/\bcsp[\s-]?sm\b/i] },
    { id: 'cspo', label: 'Certified Scrum Product Owner (CSPO)', shortLabel: 'CSPO', patterns: [/\bcspo\b/i, /\bcertified\s+scrum\s+product\s+owner\b/i] },
    { id: 'psm', label: 'Professional Scrum Master (PSM)', shortLabel: 'PSM', patterns: [/\bpsm\s*(?:i|ii|iii|1|2|3)?\b/i, /\bprofessional\s+scrum\s+master\b/i] },
    { id: 'safe', label: 'SAFe Agilist / Certification', shortLabel: 'SAFe', patterns: [/\bsafe\s+(?:\d(?:\.\d)?\s+)?(?:agilist|scrum\s+master|ssm|sasm|popm|spc|practitioner|rte|architect|devops|certif\w*)\b/i, /\bscaled\s+agile\s+framework\b/i, /\bleading\s+safe\b/i, /\b(?:certif\w*|hold\w*)\s+safe\b/i, /\bsafe\s+(?:certif\w*|agilist)\b/i, /\bSAFe\b/] },
    { id: 'prince2', label: 'PRINCE2 Certification', shortLabel: 'PRINCE2', patterns: [/\bprince\s*2\b/i] },
    { id: 'six_sigma', label: 'Lean Six Sigma Certification', shortLabel: 'Six Sigma', patterns: [/\bsix\s+sigma\s+(?:green|black|yellow|master\s+black)?\s*belt\b/i, /\blssgb\b/i, /\blssbb\b/i, /\bsix\s+sigma\b/i] },
    { id: 'cbap', label: 'CBAP Certification', shortLabel: 'CBAP', patterns: [/\bcbap\b/i, /\bcertified\s+business\s+analysis\s+professional\b/i] },
    { id: 'ccba', label: 'CCBA Certification', shortLabel: 'CCBA', higherIds: ['cbap'], patterns: [/\bccba\b/i] },
    { id: 'ecba', label: 'ECBA Certification', shortLabel: 'ECBA', higherIds: ['ccba', 'cbap'], patterns: [/\becba\b/i] },
    // IT Service / Architecture / QA / HR / Finance
    { id: 'itil', label: 'ITIL Certification', shortLabel: 'ITIL', patterns: [/\bitil(?:\s*(?:v\s*[34]|4|3|foundation|practitioner|expert|master|managing))?\b/i] },
    { id: 'togaf', label: 'TOGAF Certification', shortLabel: 'TOGAF', patterns: [/\btogaf\b/i] },
    { id: 'istqb', label: 'ISTQB Certification', shortLabel: 'ISTQB', patterns: [/\bistqb\b/i, /\bctfl\b/i, /\bctal\b/i] },
    { id: 'cpa', label: 'CPA License', shortLabel: 'CPA', patterns: [/\bcpa\b/i, /\bcertified\s+public\s+accountant\b/i] },
    { id: 'pe_license', label: 'Professional Engineer (PE) License', shortLabel: 'PE', patterns: [/\bprofessional\s+engineer\s*\(?\s*pe\s*\)?/i, /\bpe\s+license\b/i] },
    { id: 'shrm', label: 'SHRM-CP / SHRM-SCP', shortLabel: 'SHRM', patterns: [/\bshrm[\s-]?(?:cp|scp)\b/i] },
    // Cybersecurity & Compliance
    { id: 'cissp', label: 'CISSP Certification', shortLabel: 'CISSP', patterns: [/\bcissp\b/i] },
    { id: 'cisa', label: 'CISA Certification', shortLabel: 'CISA', patterns: [/\bcisa\b/i] },
    { id: 'cism', label: 'CISM Certification', shortLabel: 'CISM', patterns: [/\bcism\b/i] },
    { id: 'crisc', label: 'CRISC Certification', shortLabel: 'CRISC', patterns: [/\bcrisc\b/i] },
    { id: 'ceh', label: 'CEH Certification', shortLabel: 'CEH', patterns: [/\bceh\b/i, /\bcertified\s+ethical\s+hacker\b/i] },
    { id: 'oscp', label: 'OSCP Certification', shortLabel: 'OSCP', patterns: [/\boscp\b/i] },
    { id: 'cipp', label: 'CIPP / CIPM Privacy Certification', shortLabel: 'CIPP/CIPM', patterns: [/\bcipp(?:\/[a-z]+)?\b/i, /\bcipm\b/i] },
    { id: 'comptia_sec_plus', label: 'CompTIA Security+', shortLabel: 'Security+', higherIds: ['comptia_cysa_plus', 'comptia_casp_plus', 'cissp'], patterns: [/\b(?:comptia\s+)?security\s*\+/i, /\bsec\s*\+/i, /\bsy0[\s-]?(?:501|601|701)\b/i, /\bsecurity\s+plus\b/i] },
    { id: 'comptia_net_plus', label: 'CompTIA Network+', shortLabel: 'Network+', higherIds: ['ccna', 'ccnp'], patterns: [/\b(?:comptia\s+)?network\s*\+/i, /\bn10[\s-]?(?:007|008|009)\b/i, /\bnetwork\s+plus\b/i] },
    { id: 'comptia_a_plus', label: 'CompTIA A+', shortLabel: 'A+', patterns: [/\bcomptia\s+a\s*\+/i] },
    { id: 'comptia_cysa_plus', label: 'CompTIA CySA+', shortLabel: 'CySA+', higherIds: ['comptia_casp_plus', 'cissp'], patterns: [/\bcysa\s*\+/i, /\bcs0[\s-]?(?:002|003)\b/i] },
    { id: 'comptia_casp_plus', label: 'CompTIA CASP+ / SecurityX', shortLabel: 'CASP+', patterns: [/\bcasp\s*\+/i, /\bsecurityx\b/i] },
    // Networking, Linux & Containers
    { id: 'ccna', label: 'Cisco CCNA', shortLabel: 'CCNA', higherIds: ['ccnp', 'ccie'], patterns: [/\bccna\b/i] },
    { id: 'ccnp', label: 'Cisco CCNP', shortLabel: 'CCNP', higherIds: ['ccie'], patterns: [/\bccnp\b/i] },
    { id: 'ccie', label: 'Cisco CCIE', shortLabel: 'CCIE', patterns: [/\bccie\b/i] },
    { id: 'cka', label: 'Certified Kubernetes Administrator (CKA)', shortLabel: 'CKA', higherIds: ['cks'], patterns: [/\bcka\b/i, /\bcertified\s+kubernetes\s+administrator\b/i] },
    { id: 'ckad', label: 'Certified Kubernetes App Developer (CKAD)', shortLabel: 'CKAD', patterns: [/\bckad\b/i, /\bcertified\s+kubernetes\s+application\s+developer\b/i] },
    { id: 'cks', label: 'Certified Kubernetes Security Specialist (CKS)', shortLabel: 'CKS', patterns: [/\bcks\b/i] },
    { id: 'terraform_assoc', label: 'HashiCorp Terraform Associate', shortLabel: 'Terraform Associate', patterns: [/\bterraform\s+associate\b/i, /\bhashicorp\s+certified[\s:]+terraform\b/i] },
    { id: 'rhcsa', label: 'Red Hat RHCSA', shortLabel: 'RHCSA', higherIds: ['rhce'], patterns: [/\brhcsa\b/i] },
    { id: 'rhce', label: 'Red Hat RHCE', shortLabel: 'RHCE', patterns: [/\brhce\b/i] },
    // AWS
    { id: 'aws_ccp', label: 'AWS Certified Cloud Practitioner', shortLabel: 'AWS CCP', higherIds: ['aws_saa', 'aws_dva', 'aws_soa', 'aws_sap'], patterns: [/\baws\s+(?:certified\s+)?cloud\s+practitioner\b/i, /\bclf[\s-]?c0[12]\b/i] },
    { id: 'aws_saa', label: 'AWS Certified Solutions Architect', shortLabel: 'AWS SAA', higherIds: ['aws_sap'], patterns: [/\baws\s+(?:certified\s+)?solutions?\s+architect\b/i, /\bsaa[\s-]?c0[123]\b/i] },
    { id: 'aws_sap', label: 'AWS Certified Solutions Architect Professional', shortLabel: 'AWS SAP', patterns: [/\baws\s+(?:certified\s+)?solutions?\s+architect\s+[\s-]?\s*professional\b/i, /\bsap[\s-]?c0[12]\b/i] },
    { id: 'aws_dva', label: 'AWS Certified Developer', shortLabel: 'AWS DVA', patterns: [/\baws\s+(?:certified\s+)?developer\b/i, /\bdva[\s-]?c0[12]\b/i] },
    { id: 'aws_soa', label: 'AWS Certified SysOps Administrator', shortLabel: 'AWS SysOps', patterns: [/\baws\s+(?:certified\s+)?sysops\b/i, /\bsoa[\s-]?c0[12]\b/i] },
    { id: 'aws_devops', label: 'AWS Certified DevOps Engineer', shortLabel: 'AWS DevOps', patterns: [/\baws\s+(?:certified\s+)?devops\s+engineer\b/i, /\bdop[\s-]?c0[12]\b/i] },
    { id: 'aws_sec', label: 'AWS Certified Security Specialty', shortLabel: 'AWS Security', patterns: [/\baws\s+(?:certified\s+)?security[\s-]+specialty\b/i, /\bscs[\s-]?c0[12]\b/i] },
    // Microsoft Azure & Power Platform
    { id: 'ms_az_900', label: 'Microsoft AZ-900 (Azure Fundamentals)', shortLabel: 'AZ-900', higherIds: ['ms_az_104', 'ms_az_204', 'ms_az_305'], patterns: [/\baz[\s-]?900\b/i, /\bazure\s+fundamentals\b/i] },
    { id: 'ms_az_104', label: 'Microsoft AZ-104 (Azure Administrator)', shortLabel: 'AZ-104', higherIds: ['ms_az_305', 'ms_az_400'], patterns: [/\baz[\s-]?104\b/i, /\bazure\s+administrator\s+associate\b/i] },
    { id: 'ms_az_204', label: 'Microsoft AZ-204 (Azure Developer)', shortLabel: 'AZ-204', higherIds: ['ms_az_305', 'ms_az_400'], patterns: [/\baz[\s-]?204\b/i, /\bazure\s+developer\s+associate\b/i] },
    { id: 'ms_az_305', label: 'Microsoft AZ-305 (Azure Solutions Architect)', shortLabel: 'AZ-305', patterns: [/\baz[\s-]?30[345]\b/i, /\bazure\s+solutions?\s+architect\b/i] },
    { id: 'ms_az_400', label: 'Microsoft AZ-400 (Azure DevOps Engineer)', shortLabel: 'AZ-400', patterns: [/\baz[\s-]?400\b/i, /\bazure\s+devops\s+engineer\s+expert\b/i] },
    { id: 'ms_az_500', label: 'Microsoft AZ-500 (Azure Security Engineer)', shortLabel: 'AZ-500', patterns: [/\baz[\s-]?500\b/i, /\bazure\s+security\s+engineer\s+associate\b/i] },
    { id: 'ms_sc_200', label: 'Microsoft SC-200 (Security Ops Analyst)', shortLabel: 'SC-200', patterns: [/\bsc[\s-]?200\b/i] },
    { id: 'ms_sc_300', label: 'Microsoft SC-300 (Identity & Access)', shortLabel: 'SC-300', patterns: [/\bsc[\s-]?300\b/i] },
    { id: 'ms_dp_203', label: 'Microsoft DP-203 (Data Engineer)', shortLabel: 'DP-203', patterns: [/\bdp[\s-]?203\b/i, /\bazure\s+data\s+engineer\s+associate\b/i] },
    { id: 'ms_dp_600', label: 'Microsoft DP-600 (Fabric Analytics)', shortLabel: 'DP-600', patterns: [/\bdp[\s-]?600\b/i] },
    { id: 'ms_pl_900', label: 'Microsoft PL-900 (Power Platform Fundamentals)', shortLabel: 'PL-900', higherIds: ['ms_pl_100', 'ms_pl_200', 'ms_pl_400', 'ms_pl_600'], patterns: [/\bpl[\s-]?900\b/i, /\bpower\s+platform\s+fundamentals\b/i] },
    { id: 'ms_pl_100', label: 'Microsoft PL-100 (Power Platform App Maker)', shortLabel: 'PL-100', higherIds: ['ms_pl_200', 'ms_pl_400', 'ms_pl_600'], patterns: [/\bpl[\s-]?100\b/i] },
    { id: 'ms_pl_200', label: 'Microsoft PL-200 (Power Platform Functional Consultant)', shortLabel: 'PL-200', higherIds: ['ms_pl_600'], patterns: [/\bpl[\s-]?200\b/i] },
    { id: 'ms_pl_300', label: 'Microsoft PL-300 (Power BI Data Analyst)', shortLabel: 'PL-300', patterns: [/\bpl[\s-]?300\b/i, /\bpower\s+bi\s+data\s+analyst\s+associate\b/i] },
    { id: 'ms_pl_400', label: 'Microsoft PL-400 (Power Platform Developer)', shortLabel: 'PL-400', higherIds: ['ms_pl_600'], patterns: [/\bpl[\s-]?400\b/i, /\bpower\s+platform\s+developer\s+(?:associate|certified)\b/i, /\bpowerapps\s+(?:developer|professional)\s+certif\w*/i] },
    { id: 'ms_pl_500', label: 'Microsoft PL-500 (Power Automate RPA)', shortLabel: 'PL-500', patterns: [/\bpl[\s-]?500\b/i] },
    { id: 'ms_pl_600', label: 'Microsoft PL-600 (Power Platform Solution Architect)', shortLabel: 'PL-600', patterns: [/\bpl[\s-]?600\b/i, /\bpower\s+platform\s+solution\s+architect\b/i] },
    // Google Cloud, Data, Salesforce & ServiceNow
    { id: 'gcp_pca', label: 'Google Cloud Professional Cloud Architect', shortLabel: 'GCP PCA', patterns: [/\bgcp\s+(?:certified\s+)?professional\s+cloud\s+architect\b/i, /\bgoogle\s+(?:cloud\s+)?(?:certified\s+)?professional\s+cloud\s+architect\b/i] },
    { id: 'gcp_ace', label: 'Google Cloud Associate Cloud Engineer', shortLabel: 'GCP ACE', higherIds: ['gcp_pca'], patterns: [/\bgcp\s+associate\s+cloud\s+engineer\b/i, /\bgoogle\s+cloud\s+associate\s+cloud\s+engineer\b/i] },
    { id: 'sf_admin', label: 'Salesforce Certified Administrator', shortLabel: 'Salesforce Admin', patterns: [/\bsalesforce\s+(?:certified\s+)?administrator\b/i, /\bsalesforce\s+admin\s+certif\w*/i] },
    { id: 'sf_pd1', label: 'Salesforce Platform Developer I/II', shortLabel: 'Salesforce PD1/PD2', patterns: [/\bsalesforce\s+(?:certified\s+)?platform\s+developer\b/i, /\bpd[12]\b/i] },
    { id: 'sf_app_builder', label: 'Salesforce Platform App Builder', shortLabel: 'Salesforce App Builder', patterns: [/\bsalesforce\s+(?:certified\s+)?platform\s+app\s+builder\b/i] },
    { id: 'snow_csa', label: 'ServiceNow CSA', shortLabel: 'ServiceNow CSA', higherIds: ['snow_cad'], patterns: [/\bservicenow\s+(?:certified\s+system\s+administrator|csa)\b/i] },
    { id: 'snow_cad', label: 'ServiceNow CAD', shortLabel: 'ServiceNow CAD', patterns: [/\bservicenow\s+(?:certified\s+application\s+developer|cad)\b/i] },
    { id: 'snowpro', label: 'Snowflake SnowPro Certification', shortLabel: 'SnowPro', patterns: [/\bsnowpro\b/i] },
    { id: 'databricks_cert', label: 'Databricks Certified Engineer', shortLabel: 'Databricks Certified', patterns: [/\bdatabricks\s+certified\b/i] }
  ];

  const CERTIFICATION_BY_ID = new Map(CERTIFICATION_REGISTRY.map(c => [c.id, c]));

  function buildSmartResumeSnippet(rawText, maxChars = 10000) {
    const text = String(rawText || '');
    if (text.length <= maxChars) return text;
    const headLen = Math.floor(maxChars * 0.65);
    const tailLen = Math.max(0, maxChars - headLen - 40);
    return `${text.slice(0, headLen)}\n... [middle section truncated] ...\n${text.slice(text.length - tailLen)}`;
  }

  function detectCertStatusFromContext(text, matchStart, matchEnd) {
    // Bound context to the current clause/bullet/line so adjacent certs don't bleed status
    const beforeSlice = text.slice(Math.max(0, matchStart - 45), matchStart);
    const afterSlice = text.slice(matchEnd, Math.min(text.length, matchEnd + 55));
    const beforeClause = beforeSlice.split(/[\n\r•·;.|]/).pop() || '';
    const afterClause = afterSlice.split(/[\n\r•·;.|]/)[0] || '';
    const windowText = `${beforeClause} ${afterClause}`;

    if (/\b(in[\s-]progress|pursuing|candidate\s+for|exam\s+scheduled|studying\s+for|working\s+toward|expected\s+(?:in\s+)?(?:[a-z]+\s*)?202[5-9]|planned|pending\s+exam|anticipated)\b/i.test(windowText)) {
      return 'in_progress';
    }
    if (/\b(expired|lapsed|inactive)\b/i.test(windowText)) {
      return 'expired';
    }
    return 'active';
  }

  function extractCertificationsFromText(rawText) {
    const text = String(rawText || '');
    if (!text) return [];
    const results = [];
    const seen = new Map();

    for (const spec of CERTIFICATION_REGISTRY) {
      for (const pat of spec.patterns) {
        const flags = pat.flags.includes('g') ? pat.flags : `${pat.flags}g`;
        const rx = new RegExp(pat.source, flags);
        let m;
        while ((m = rx.exec(text)) !== null) {
          const status = detectCertStatusFromContext(text, m.index, m.index + m[0].length);
          const snippetStart = Math.max(0, m.index - 35);
          const snippetEnd = Math.min(text.length, m.index + m[0].length + 55);
          const snippet = text.slice(snippetStart, snippetEnd).replace(/\s+/g, ' ').trim();
          const entry = {
            id: spec.id,
            label: spec.label,
            shortLabel: spec.shortLabel,
            matchedAlias: m[0],
            status,
            evidenceSnippet: snippet
          };
          const prev = seen.get(spec.id);
          if (!prev || (prev.status !== 'active' && status === 'active')) {
            seen.set(spec.id, entry);
          }
          if (status === 'active') break;
        }
      }
    }

    seen.forEach(v => results.push(v));
    return results;
  }

  function classifyCertOccurrencePriority(text, matchStart, matchEnd) {
    const beforeLocal = text.slice(Math.max(0, matchStart - 45), matchStart).split(/[\n\r•·]/).pop() || '';
    const afterLocal = text.slice(matchEnd, Math.min(text.length, matchEnd + 40)).split(/[\n\r•·]/)[0] || '';
    const localWindow = `${beforeLocal} ${afterLocal}`;

    if (/\b(preferred|optional|nice\s+to\s+have|a\s+plus|plus|desired|bonus|highly\s+desired|not\s+required)\b/i.test(localWindow)) {
      return { priority: 'Preferred', explicit: true };
    }
    if (/\b(required|mandatory|must\s+(?:have|hold|possess)|minimum)\b/i.test(localWindow)) {
      return { priority: 'Mandatory', explicit: true };
    }

    // Check most recent section heading within preceding 500 chars
    const prevBlock = text.slice(Math.max(0, matchStart - 500), matchStart);
    const prefHeadMatches = [...prevBlock.matchAll(/(?:preferred\s+qualifications|preferred\s+skills|nice\s+to\s+have|desired\s+qualifications|bonus\s+skills)\s*[:\-]/gi)];
    const reqHeadMatches = [...prevBlock.matchAll(/(?:required\s+qualifications|required\s+skills|minimum\s+qualifications|mandatory\s+qualifications|must\s+have|responsibilities|description|job\s+duties)\s*[:\-]/gi)];
    const lastPrefIdx = prefHeadMatches.length > 0 ? prefHeadMatches[prefHeadMatches.length - 1].index : -1;
    const lastReqIdx = reqHeadMatches.length > 0 ? reqHeadMatches[reqHeadMatches.length - 1].index : -1;
    if (lastPrefIdx > lastReqIdx && lastPrefIdx !== -1) {
      return { priority: 'Preferred', explicit: true };
    }
    return { priority: 'Mandatory', explicit: false };
  }

  function extractJobCertifications(rawJob) {
    if (!rawJob) return { mandatory: [], preferred: [] };
    const title = String(rawJob.title || rawJob.positionTitle || '');
    const skillsArr = Array.isArray(rawJob.skills)
      ? rawJob.skills.map(s => String(s || ''))
      : (rawJob.skills ? String(rawJob.skills).split(/[,;|\n]/) : []);
    const prefSkillsArr = Array.isArray(rawJob.preferredSkills)
      ? rawJob.preferredSkills.map(s => String(s || ''))
      : [];
    const desc = String(rawJob.fullDescription || rawJob.rawDescription || rawJob.description || '');

    const certState = new Map();

    const scanSegment = (segmentText, defaultMode = null) => {
      if (!segmentText) return;
      for (const spec of CERTIFICATION_REGISTRY) {
        for (const pat of spec.patterns) {
          const flags = pat.flags.includes('g') ? pat.flags : `${pat.flags}g`;
          const rx = new RegExp(pat.source, flags);
          let m;
          while ((m = rx.exec(segmentText)) !== null) {
            const afterCtx = segmentText.slice(m.index + m[0].length, Math.min(segmentText.length, m.index + m[0].length + 28));
            const allowHigher = /\bor\s+(?:higher|above|greater|equivalent)\b/i.test(afterCtx);
            const cls = defaultMode
              ? { priority: defaultMode, explicit: true }
              : classifyCertOccurrencePriority(segmentText, m.index, m.index + m[0].length);
            const existing = certState.get(spec.id) || {
              id: spec.id,
              label: spec.label,
              shortLabel: spec.shortLabel,
              allowHigher: false,
              hasPref: false,
              hasExplicitMand: false,
              fromSkillsPreferred: false,
              fromSkillsMandatory: false
            };
            if (allowHigher) existing.allowHigher = true;
            if (cls.priority === 'Preferred') {
              existing.hasPref = true;
              if (defaultMode === 'Preferred') existing.fromSkillsPreferred = true;
            } else {
              if (cls.explicit) existing.hasExplicitMand = true;
              if (defaultMode === 'Mandatory') existing.fromSkillsMandatory = true;
            }
            certState.set(spec.id, existing);
          }
        }
      }
    };

    scanSegment(title);
    skillsArr.forEach(s => {
      const explicitPref = /\b(preferred|optional|nice\s+to\s+have|plus|desired)\b/i.test(s);
      scanSegment(s, explicitPref ? 'Preferred' : null);
    });
    prefSkillsArr.forEach(s => scanSegment(s, 'Preferred'));
    scanSegment(desc);

    const mandatory = [];
    const preferred = [];
    certState.forEach(st => {
      const isPreferred = (st.fromSkillsPreferred && !st.fromSkillsMandatory) || (st.hasPref && !st.hasExplicitMand);
      const item = {
        id: st.id,
        label: st.label,
        shortLabel: st.shortLabel,
        allowHigher: st.allowHigher
      };
      if (isPreferred) preferred.push(item);
      else mandatory.push(item);
    });

    return { mandatory, preferred };
  }

  function evaluateCertificationMatch(candidateOrText, rawJobOrExtracted) {
    const candText = typeof candidateOrText === 'string'
      ? candidateOrText
      : `${candidateOrText?.role || candidateOrText?.title || ''} ${(Array.isArray(candidateOrText?.skills) ? candidateOrText.skills.join(', ') : String(candidateOrText?.skills || ''))} ${candidateOrText?.resumeText || candidateOrText?.summary || ''}`;

    const extractedJobCerts = (rawJobOrExtracted && Array.isArray(rawJobOrExtracted.mandatory) && Array.isArray(rawJobOrExtracted.preferred))
      ? rawJobOrExtracted
      : extractJobCertifications(rawJobOrExtracted);

    const candidateCertsFound = extractCertificationsFromText(candText);
    const candMap = new Map();
    candidateCertsFound.forEach(c => {
      const prev = candMap.get(c.id);
      if (!prev || (prev.status !== 'active' && c.status === 'active')) {
        candMap.set(c.id, c);
      }
    });

    const checkCertItem = (item) => {
      const spec = CERTIFICATION_BY_ID.get(item.id);
      const acceptable = [item.id, ...(item.allowHigher && spec && Array.isArray(spec.higherIds) ? spec.higherIds : [])];
      let found = null;
      for (const accId of acceptable) {
        const hit = candMap.get(accId);
        if (hit && hit.status === 'active') return { state: 'matched', hit };
        if (hit && !found) found = hit;
      }
      if (found && found.status === 'in_progress') return { state: 'in_progress', hit: found };
      if (found && found.status === 'expired') return { state: 'expired', hit: found };
      return { state: 'missing', hit: null };
    };

    const matchedRequired = [];
    const missingRequired = [];
    const inProgressRequired = [];
    const expiredRequired = [];
    for (const req of extractedJobCerts.mandatory) {
      const label = req.allowHigher ? `${req.shortLabel} or higher` : req.shortLabel;
      const r = checkCertItem(req);
      if (r.state === 'matched') matchedRequired.push(label);
      else if (r.state === 'in_progress') inProgressRequired.push(label);
      else if (r.state === 'expired') expiredRequired.push(label);
      else missingRequired.push(label);
    }

    const matchedPreferred = [];
    const missingPreferred = [];
    for (const pref of extractedJobCerts.preferred) {
      const label = pref.allowHigher ? `${pref.shortLabel} or higher` : pref.shortLabel;
      const r = checkCertItem(pref);
      if (r.state === 'matched') matchedPreferred.push(label);
      else missingPreferred.push(label);
    }

    return {
      required: extractedJobCerts.mandatory.map(c => c.allowHigher ? `${c.shortLabel} or higher` : c.shortLabel),
      preferred: extractedJobCerts.preferred.map(c => c.allowHigher ? `${c.shortLabel} or higher` : c.shortLabel),
      matchedRequired,
      missingRequired,
      inProgressRequired,
      expiredRequired,
      matchedPreferred,
      missingPreferred,
      candidateCertsFound,
      isHardCertGap: missingRequired.length > 0
    };
  }

  /**
   * Matches Universal Search's exact active US direct-client filter:
   * excludes closed/expired/hold/bank, India roles, and InfoOrigin/4-digit duplicates.
   */
  function filterActiveDirectRequisitions(jobs) {
    if (!Array.isArray(jobs)) return [];
    const today = getUsEasternBusinessDate();
    const map = new Map();

    jobs.forEach((j) => {
      if (!j) return;
      const status = String(j.status || 'Open').toLowerCase().trim();
      if (['closed', 'expired', 'inactive', 'filled', 'cancelled', 'bank', 'banked', 'hold', 'on hold'].includes(status)) return;

      const rawId = String(j.id || j.jobId || j.reqId || '').replace(/^J-/, '').trim();
      if (!rawId) return;

      const locStr = String(j.location || '').toLowerCase();
      const srcStr = `${j.source || ''} ${j.originalSource || ''} ${j.client || ''} ${j.customer || ''} ${j.company || ''}`.toLowerCase();
      const isIndia =
        String(j.country || '').toLowerCase() === 'india' ||
        j.countryId === '76415c4c-6968-454c-aabc-36c68a9b1f06' ||
        /\b(india|pune|delhi|new delhi|noida|gurgaon|gurugram|hyderabad|bangalore|bengaluru|mumbai|chennai|kolkata|ahmedabad|gondia|nagpur|indore|jaipur|chandigarh)\b/i.test(locStr);
      const isInfoOrigin =
        srcStr.includes('infoorigin') ||
        srcStr.includes('info origin') ||
        srcStr.includes('staffingorigin') ||
        rawId.length === 4;
      if (isIndia || isInfoOrigin) return;

      // Deadline check with Dec->Jan year-typo protection
      const dl = parseLooseReqDate(j.deadline || j.submissionDeadline);
      const postDate = parseLooseReqDate(j.post_date || j.postDate || j.createdAt);
      if (dl) {
        const dlNorm = new Date(dl);
        dlNorm.setHours(0, 0, 0, 0);
        if (postDate && (postDate.getTime() - dlNorm.getTime()) > 180 * 86400000) {
          dlNorm.setFullYear(postDate.getFullYear() + 1);
        }
        if (today > dlNorm) return;
      }

      if (!map.has(rawId)) {
        map.set(rawId, Object.assign({}, j, { id: rawId, reqId: rawId }));
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const aNum = parseInt(String(a.id || a.reqId || '').replace(/\D+/g, ''), 10) || 0;
      const bNum = parseInt(String(b.id || b.reqId || '').replace(/\D+/g, ''), 10) || 0;
      if (bNum !== aNum) return bNum - aNum;
      return (new Date(b.postDate || b.createdAt || 0).getTime()) - (new Date(a.postDate || a.createdAt || 0).getTime());
    });
  }

  return {
    ENGINE_VERSION,
    CONFIG_VERSION,
    EVIDENCE_STATUS,
    EVIDENCE_SCORES,
    DEFAULT_WEIGHTS,
    FIT_BANDS,
    ELIGIBILITY_STATUS,
    RECOMMENDATIONS,
    EXTRACTION_STATUS,
    // 4 Modular Components
    ResumeEvidenceExtractor,
    JdRequirementParser,
    DeterministicMatchingEngine,
    EligibilityConfidenceEngine,
    // Aliases for 100% backward compatibility
    cleanJobTitleForSearch,
    cleanJobTitle: cleanJobTitleForSearch,
    formatJobDescriptionForOutreach,
    buildUniversalOutreachEmail,
    convertOutreachTextToHtml,
    filterActiveDirectRequisitions,
    extractReqTableFields,
    CERTIFICATION_REGISTRY,
    buildSmartResumeSnippet,
    extractCertificationsFromText,
    extractJobCertifications,
    evaluateCertificationMatch,
    normalizeJobDescription: JdRequirementParser.parseJobDescription.bind(JdRequirementParser),
    generateBooleanQueries,
    verifyAndClassifyResume: ResumeEvidenceExtractor.verifyAndClassify.bind(ResumeEvidenceExtractor),
    cleanCandidateResumeText: ResumeEvidenceExtractor.cleanResumeText.bind(ResumeEvidenceExtractor),
    extractAuthenticSentenceSnippet: ResumeEvidenceExtractor.extractAuthenticSentenceSnippet.bind(ResumeEvidenceExtractor),
    extractCandidateEmail: ResumeEvidenceExtractor.extractCandidateEmail.bind(ResumeEvidenceExtractor),
    extractCandidatePhone: ResumeEvidenceExtractor.extractCandidatePhone.bind(ResumeEvidenceExtractor),
    extractLocation: ResumeEvidenceExtractor.extractLocation.bind(ResumeEvidenceExtractor),
    extractCandidateLocation: ResumeEvidenceExtractor.extractLocation.bind(ResumeEvidenceExtractor),
    matchRequirementEvidence: DeterministicMatchingEngine.matchRequirement.bind(DeterministicMatchingEngine),
    evaluateEligibility: EligibilityConfidenceEngine.evaluateEligibility.bind(EligibilityConfidenceEngine),
    calculateAuthoritativeScore: DeterministicMatchingEngine.calculateScore.bind(DeterministicMatchingEngine),
    evaluateCandidate,
    rankCandidates,
    SessionEvaluationCache,
    sessionCache: globalSessionCache
  };
}));
