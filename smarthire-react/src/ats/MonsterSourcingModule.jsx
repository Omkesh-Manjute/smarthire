import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import JobDescriptionView from '../components/JobDescriptionView'
import { parseJobDescriptionToAST, formatJobDescriptionText, scrubConfidentialClientInfo, computeDurationLabel } from '../utils/formatJobDescription'
import {
  US_LOCATION_SUGGESTIONS,
  safeSkillLabelShared,
  sanitizeCandidateSkills,
  classifyRoleFamily,
  computeCandidateRequisitionFit,
  parseLocationQuery,
  resolveJobStateInfo,
  evaluateCandidateLocationMatch,
  evaluateBooleanQueryShared,
  extractCleanRoleTitles,
  generateBooleanVariants
} from '../utils/sourcingSearchHelpers'

// Standard corporate SVG line icons adhering strictly to Rule 8 (Zero Unrequested Emojis)
export const IconMonster = ({ size = 16, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)

const IconSearch = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)

const IconStar = ({ size = 14, filled = false, color = '#64748B' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? '#F59E0B' : 'none'} stroke={filled ? '#F59E0B' : color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
)

const IconShare = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
)

const IconMail = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
)

const IconFolderPlus = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    <line x1="12" y1="11" x2="12" y2="17" />
    <line x1="9" y1="14" x2="15" y2="14" />
  </svg>
)

const IconExternalLink = ({ size = 12, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
)

const IconPrinter = ({ size = 14, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </svg>
)

const IconCopy = ({ size = 12, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
)

const IconCheck = ({ size = 12, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

const IconFileText = ({ size = 13, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
)

const IconZap = ({ size = 13, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
)

// Re-export shared skill/location/boolean helpers for backwards compatibility
export const safeSkillLabel = safeSkillLabelShared

function matchesLocationFilter(cand, rawQuery, cachedResumeText, stateWide = false, includeRelocation = false) {
  return evaluateCandidateLocationMatch(cand, rawQuery, {
    cachedResumeText,
    stateWide,
    includeRelocation
  }).matches
}

function getUsEasternToday() {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date())
    return new Date(
      parseInt(parts.find(p => p.type === 'year')?.value || '2026', 10),
      parseInt(parts.find(p => p.type === 'month')?.value || '1', 10) - 1,
      parseInt(parts.find(p => p.type === 'day')?.value || '1', 10)
    )
  } catch {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }
}

function parseReqDeadlineLocal(rawVal, job = null) {
  if (!rawVal) return null
  const s = String(rawVal).trim()
  let d = null
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  const us = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/)
  if (iso) {
    d = new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10))
  } else if (us) {
    let yr = parseInt(us[3], 10)
    if (yr < 100) yr += 2000
    d = new Date(yr, parseInt(us[1], 10) - 1, parseInt(us[2], 10))
  } else {
    const parsed = new Date(s)
    d = isNaN(parsed.getTime()) ? null : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
  }
  if (!d || isNaN(d.getTime())) return null

  // Recover vendor Dec -> Jan year-typo deadlines (e.g. "01/08/2026" on a Dec 2026 posting)
  const postRaw = job?.post_date || job?.postDate || job?.postedDate || job?.createdAt
  if (postRaw) {
    const pd = new Date(postRaw)
    if (!isNaN(pd.getTime()) && (pd.getTime() - d.getTime()) > 180 * 86400000) {
      d.setFullYear(pd.getFullYear() + 1)
    }
  }
  return d
}

// Check if a requisition is genuinely Open and Active (Filters out closed, cancelled, filled, expired, banked, on-hold jobs)
export function isJobActive(job) {
  if (!job) return false
  const s = String(job.status || job.job_status || job.state || '').toLowerCase().trim()
  if (['closed', 'bank', 'banked', 'filled', 'cancelled', 'canceled', 'expired', 'hold', 'on hold', 'inactive', 'draft', 'archived', 'completed', 'close', 'cancel'].includes(s)) return false
  if (job.active === false || job.is_active === false || job.isOpen === false) return false
  const today = getUsEasternToday()
  if (job.deadline) {
    const d = parseReqDeadlineLocal(job.deadline, job)
    if (d && d < today) return false
  }
  if (job.description && typeof job.description === 'string') {
    const m = job.description.match(/submission\s+deadline\s*:\s*(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2})/i)
    if (m) {
      const d = parseReqDeadlineLocal(m[1], job)
      if (d && d < today) return false
    }
  }
  return true
}

function cleanCandidateMojibakeText(raw = '') {
  return String(raw || '')
    .replace(/\u00c3\u00a2\u00e2\u0082\u00ac[\u00e2\u0080\u0153\u0093\u0094\u201c\u201d\u2013\u2014]?/g, ' — ')
    .replace(/\u00e2[\u0080\u20ac][\u0093\u0094\u2013\u2014]/g, ' — ')
    .replace(/\u00e2[\u0080\u20ac][\u0098\u0099\u2018\u2019]/g, "'")
    .replace(/\u00e2[\u0080\u20ac][\u009c\u009d\u201c\u201d]/g, '"')
    .replace(/\u00e2[\u0080\u20ac](?=\s|$|[^a-zA-Z0-9])/g, ' — ')
    .replace(/\u00c2[\u00b7\u00a0]?/g, ' ')
    .replace(/[\u0080-\u009f\uFFFD]/g, '')
    .replace(/\bAn\s+alyst\b/gi, 'Analyst')
    .replace(/\bDevel\s+oper\b/gi, 'Developer')
    .replace(/\bEngin\s+eer\b/gi, 'Engineer')
    .replace(/\bArchit\s+ect\b/gi, 'Architect')
    .replace(/\bManag\s+er\b/gi, 'Manager')
    .replace(/\bSpecia\s+list\b/gi, 'Specialist')
    .replace(/\bConsult\s+ant\b/gi, 'Consultant')
    .replace(/^(?:(?:re|fw|fwd)\s*:\s*)+/i, '')
    .replace(/^(?:application\s+for|applying\s+for|resume\s+for|candidate\s+for|submission\s+for)\s+/i, '')
    .replace(/\s*[—–\-]+\s*(?:Remote\s+)?(?:Contract\s+)?Opport(?:\.{1,3}|unity.*)?$/i, '')
    .replace(/\s*[—–\-]+\s*Position\s*$/i, '')
    .replace(/\.{3,}$/, '')
    .replace(/\b(Senior|Sr\.?|Lead|Principal|Junior|Jr\.?|Staff|Associate)\s+\1\b/gi, '$1')
    .replace(/\b(Senior|Sr\.?|Lead|Principal|Junior|Jr\.?|Staff|Associate)\s+\1\b/gi, '$1')
    .replace(/^[\s—–\-:]+|[\s—–\-:]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function sanitizeCandidateTitle(rawTitle = '', resumeSrc = '', cleanSkills = []) {
  const raw = cleanCandidateMojibakeText(rawTitle)
  const isNoisy = !raw || raw === 'Senior Specialist' || raw.includes('undefined') ||
    /\[object\s+object\]/i.test(raw) ||
    /^(?:india|usa|united\s+states|remote|n\/a|unknown)$/i.test(raw) ||
    /,\s*\d{5,6}$/.test(raw) ||
    /https?:\/\/|linkedin\.com|mailto:|@/i.test(raw) ||
    /^(?:linkedin|email|e-mail|phone|mobile|cell|contact|name|github|portfolio)\s*:/i.test(raw) ||
    /^[\d\s()+\-.]{7,}$/.test(raw)
  if (!isNoisy) return raw

  const src = String(resumeSrc || '').slice(0, 1200)
  const asMatch = src.match(/\b(?:experience\s+as\s+(?:a|an)\s+|working\s+as\s+(?:a|an)\s+)([A-Z][A-Za-z0-9/&\s.-]{3,48}?)(?=\s+(?:with|in|at|for|across|and|,|\.|\n|$))/i)
  if (asMatch && asMatch[1]) {
    const c = cleanCandidateMojibakeText(asMatch[1])
    if (c) return c
  }
  const roleMatch = src.match(/\b((?:Senior|Lead|Principal|Sr\.?|Jr\.?|Staff)?\s*(?:Big\s+Data\s+Engineer|Data\s+Engineer|Business\s+Systems?\s+Analyst|Senior\s+Business\s+Analyst|Business\s+Analyst|Full[\s-]*Stack\s+Developer|Software\s+Engineer|Java\s+Developer|\.NET\s+Developer|QA\s+Analyst|Scrum\s+Master|Project\s+Manager|Cloud\s+Engineer|DevOps\s+Engineer))\b/i)
  if (roleMatch && roleMatch[1]) return roleMatch[1].trim()
  return cleanSkills.length > 0 ? `${cleanSkills[0]} Specialist` : 'Technical Specialist'
}

export const evaluateBooleanQuery = evaluateBooleanQueryShared
export { extractCleanRoleTitles, generateBooleanVariants }

function formatShortDeadline(raw = '') {
  let s = String(raw || '').trim()
  if (!s) return ''
  s = s
    .replace(/\s*(?:at\s+)?\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?(?:\s*(?:CST|CDT|EST|EDT|PST|PDT|MST|MDT|UTC|IST))?\.?$/i, '')
    .replace(/\.$/, '')
    .trim()
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (iso) {
    return `${iso[2].padStart(2, '0')}/${iso[3].padStart(2, '0')}/${iso[1].slice(-2)}`
  }
  const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/)
  if (us) {
    return `${us[1].padStart(2, '0')}/${us[2].padStart(2, '0')}/${us[3].slice(-2)}`
  }
  return s
}

function detectReqWorkMode(j = {}, desc = '') {
  const head = String(desc || j.rawDescription || j.fullDescription || j.description || '').slice(0, 1400)

  const explicitFieldMatches = [
    head.match(/\bwork\s*(?:mode|arrangement)\s*(?:\([^)]*\))?\s*:\s*([^\n\r*;]+)/i),
    head.match(/\bposition\s*location\s*:\s*([^\n\r*;]+)/i),
    head.match(/\bwork\s*location\s*:\s*([^\n\r*;]+)/i)
  ]
  for (const m of explicitFieldMatches) {
    if (!m || !m[1]) continue
    const val = m[1].split(/\b(?:Required\s*Skills|Description|Note|Interview|Deadline|Submission|Client|Candidate\s*location)\b/i)[0].trim()
    if (!val) continue
    if (/no\s+flexibility\s+for\s+hybrid|fully\s+on[\s-]?site|100%\s*on[\s-]?site/i.test(val)) return 'Onsite'
    if (/\bhybrid\b/i.test(val)) return 'Hybrid'
    if (/\b100%\s*remote\b|\bfully\s*remote\b|\bremote\b/i.test(val) && !/no\s+remote/i.test(val)) return 'Remote'
    if (/\bon[\s-]?site\b|\bin[\s-]?office\b/i.test(val)) return 'Onsite'
  }

  if (/no\s+flexibility\s+for\s+hybrid|fully\s+on[\s-]?site|transition\s+to\s+100%\s*on[\s-]?site/i.test(head)) return 'Onsite'
  if (/\*\s*-?\s*hybrid\b|\bworking\s+a\s+hybrid\s+schedule\b|\bhybrid\s+work\s+schedule\b/i.test(head)) return 'Hybrid'
  if (/\binitia[l]?ly\s+remote\b[^.\n]{0,60}\bin[\s-]?office\b/i.test(head)) return 'Hybrid'
  if (/\bthis\s+is\s+a\s+remote\s+position\b|\brole\s+is\s+(?:100%\s+)?remote\b|\*\s*-?\s*remote\b|\b100%\s*remote\b|\bfully\s*remote\b/i.test(head)) return 'Remote'
  if (/\*\s*-?\s*on[\s-]?site\b/i.test(head)) return 'Onsite'

  const structMode = `${j.workMode || ''} ${j.work_mode || ''} ${j.type || ''}`.toLowerCase()
  if (/\bhybrid\b/.test(structMode)) return 'Hybrid'
  if (/\bremote\b/.test(structMode)) return 'Remote'
  if (/\bon[\s-]?site\b|\bin[\s-]?office\b/.test(structMode)) return 'Onsite'

  const sanitized = head
    .slice(0, 750)
    .replace(/\(hybrid,\s*onsite,\s*remote\)/gi, ' ')
    .replace(/onsite,\s*hybrid,\s*(?:or\s+)?remote\s*:/gi, ' ')
    .replace(/\bhybrid\s+(?:infrastructure|cloud|environment|data|integration|architecture|platform|solution|network|model|systems?)\b/gi, ' ')
  if (/\bhybrid\b/i.test(sanitized)) return 'Hybrid'
  if (/\bremote\b/i.test(sanitized)) return 'Remote'
  if (/\bon[\s-]?site\b|\bin[\s-]?office\b/i.test(sanitized)) return 'Onsite'
  return 'Onsite'
}

function extractReqTableFields(j = {}) {
  const desc = String(j.rawDescription || j.fullDescription || j.description || '')
  let deadline = String(j.deadline || '').trim()
  const dlMatch = desc.match(/\bSubmission\s*deadline\s*:?\s*([^\n\r<;]+)/i) || desc.match(/\bDeadline\s*:?\s*([^\n\r<;]+)/i)
  if ((!deadline || /^immediate$/i.test(deadline)) && dlMatch && dlMatch[1]) {
    deadline = dlMatch[1].split(/\b(?:Client|Interview|Description|Work|Note|Start|End)\b/i)[0].trim()
  }
  deadline = formatShortDeadline(deadline) || 'Open'

  const workMode = detectReqWorkMode(j, desc)

  let location = String(j.location || '').trim()
  if (!location || /^tbd|n\/a|unknown$/i.test(location)) {
    const citySt = desc.match(/\b([A-Z][a-zA-Z\s]{2,18},\s*[A-Z]{2})\b/)
    location = citySt ? citySt[1].trim() : (workMode === 'Remote' ? 'Remote (US)' : 'United States')
  }

  return { deadline, workMode, location }
}

// Default Authentic Candidates (Matching User Monster Screenshots)
const AUTHENTIC_SEED_CANDIDATES = [
  {
    id: 'cand-akula-govind',
    name: 'AKULA GOVIND',
    title: 'Senior FullStack Technical Lead Developer',
    company: 'Synchrony Financial',
    location: 'Duluth, Georgia',
    updatedRecency: '2 days ago',
    phone: '+14044571847',
    email: 'akulagovind14@gmail.com',
    source: 'Monster Sourcing',
    sourceCategory: 'monster_search',
    visaStatus: 'US Citizen',
    contractType: 'C2C / W2',
    rate: '$85/hr',
    experience: '12+ Years',
    skills: ['Microsoft C# (C Sharp)', 'Microsoft ASP.NET (Active Server Page)', 'Model View Controller', 'Angular', 'Azure Cloud', 'SQL Server'],
    currentRole: 'Senior FullStack Technical Lead Developer, Synchrony Financial',
    previousRole: 'Project#2, IDSS (Intelligent Decision Support Systems (IDSS)',
    resumeText: `AKULA GOVIND
Senior FullStack Technical Lead Developer
Duluth, Georgia, United States
Phone: +14044571847 • Email: akulagovind14@gmail.com

SUMMARY
Highly accomplished Senior FullStack Technical Lead Developer with 12+ years of enterprise engineering experience specializing in Microsoft .NET technologies, C#, ASP.NET MVC, Microservices, and cloud architectures at top US financial and enterprise clients including Synchrony Financial.

PROFESSIONAL EXPERIENCE
Senior FullStack Technical Lead Developer — Synchrony Financial (2021 – Present)
• Architected scalable microservices and modernized core transaction portals using .NET 8, C#, and ASP.NET Core Web API.
• Designed mission-critical payment settlement components handling 2.5M daily credit events with 99.99% reliability.
• Led sprint engineering reviews, offshore delivery alignment, and orchestrated automated CI/CD multi-stage releases on Microsoft Azure.
• Optimized complex SQL Server stored procedures and Redis caching layers, reducing database transaction latency by 42%.

Technical Lead & FullStack Engineer — IDSS (Intelligent Decision Support Systems) (2017 – 2021)
• Spearheaded full-stack modernization of risk assessment engines migrating legacy ASP.NET Web Forms to responsive Angular 12 and RESTful APIs.
• Engineered secure OAuth2 / OpenID Connect token authentication and SAML SSO integration for federal and banking partners.
• Mentored cross-functional development squads on TDD, clean architecture patterns, and domain-driven design principles.

CORE COMPETENCIES & TECHNICAL PROFICIENCIES
• Languages & Frameworks: C#, .NET Core, ASP.NET MVC, Entity Framework Core, Web API, TypeScript, Angular, React.
• Cloud & DevOps: Microsoft Azure (App Services, Functions, Key Vault, Blob), Docker, Kubernetes, Azure DevOps Pipelines.
• Databases & Messaging: SQL Server, PostgreSQL, Redis, Kafka, RabbitMQ.
• Methodologies: Agile Scrum, Microservices Architecture, Test-Driven Development (TDD), High-Performance Computing.`
  },
  {
    id: 'cand-prashanth-b',
    name: 'Prashanth B',
    title: '.Net Developer',
    company: 'Enterprise Client',
    location: 'Atlanta, Georgia',
    updatedRecency: '2 days ago',
    phone: '+14044571847',
    email: 'prashanth.b.dev@gmail.com',
    source: 'Job Site Portal',
    sourceCategory: 'careers_portal',
    visaStatus: 'H-1B',
    contractType: 'C2C',
    rate: '$75/hr',
    experience: '8 Years',
    skills: ['.NET Core', 'C#', 'ASP.NET Web API', 'SQL Server', 'Microservices', 'Azure'],
    currentRole: '.Net Developer, MVP Banking Project',
    previousRole: 'Software Developer, State Health Contract',
    resumeText: `PRASHANTH B
.Net Developer
Atlanta, Georgia
Phone: +14044571847 • Email: prashanth.b.dev@gmail.com

PROFESSIONAL SUMMARY
Experienced .NET Developer with 8 years of solid background designing and developing robust web applications, Web APIs, and distributed microservices using C#, .NET Core, Entity Framework, and SQL Server.

TECHNICAL SKILLS
• Programming: C#, VB.NET, SQL, JavaScript, HTML5, CSS3.
• Technologies: ASP.NET Core, Web API, Microservices, MVC, LINQ, Entity Framework.
• Cloud & Tools: Azure, Git, TFS, Postman, Visual Studio 2022.

WORK EXPERIENCE
.Net Developer — MVP Banking Project (2022 – Present)
• Modernized customer onboarding workflow utilizing ASP.NET Core Web API and Azure App Services.
• Implemented Entity Framework Core code-first migrations and optimized high-frequency financial queries.
• Collaborated closely with QA automation and product owners to maintain 95% test code coverage.

Software Developer — State Health Contract (2018 – 2022)
• Developed responsive healthcare provider portals using C#, ASP.NET MVC, and SQL Server.
• Integrated RESTful JSON endpoints and secure third-party insurance verification gateways.
• Resolved production defects and performed automated database backups and indexing.`
  },
  {
    id: 'cand-madhu-d',
    name: 'Madhu Devarapalli',
    title: 'Senior Java Full Stack Architect',
    company: 'FinTech Solutions',
    location: 'Charlotte, NC',
    updatedRecency: '1 day ago',
    phone: '+17049801234',
    email: 'madhu.devarapalli@gmail.com',
    source: 'Inbound Email',
    sourceCategory: 'email_inbox',
    visaStatus: 'US Citizen',
    contractType: 'C2C / W2',
    rate: '$90/hr',
    experience: '11 Years',
    skills: ['Java 17', 'Spring Boot', 'Microservices', 'React', 'AWS', 'Kafka'],
    currentRole: 'Lead Java Architect, FinTech Solutions',
    previousRole: 'Senior Java Developer, Global Payments',
    resumeText: `MADHU DEVARAPALLI
Senior Java Full Stack Architect
Charlotte, NC • Phone: +17049801234 • Email: madhu.devarapalli@gmail.com

SUMMARY
Enterprise Java Architect with 11 years designing mission-critical distributed systems, Spring Boot microservices, Kafka event streaming, and React frontend dashboards.`
  },
  {
    id: 'cand-srinath-b',
    name: 'Srinath B',
    title: 'Senior Business Analyst / Project Coordinator',
    company: 'HealthCare Systems',
    location: 'Columbia, South Carolina',
    updatedRecency: '3 days ago',
    phone: '+19458994176',
    email: 'srinathb1694@gmail.com',
    source: 'Mobile App',
    sourceCategory: 'mobile_app',
    visaStatus: 'Green Card',
    contractType: 'W2 / C2C',
    rate: '$70/hr',
    experience: '9 Years',
    skills: ['Business Analysis', 'BRD / FRD', 'Agile / Scrum', 'Jira', 'SQL', 'State Agency'],
    currentRole: 'Senior Business Analyst, HealthCare Systems',
    previousRole: 'IT Systems Analyst, Public Sector Project',
    resumeText: `SRINATH B
Senior Business Analyst / Project Coordinator
Columbia, SC • Phone: +19458994176 • Email: srinathb1694@gmail.com

SUMMARY
Accomplished Business Analyst with 9+ years experience eliciting requirements, authoring BRD/FRDs, and coordinating cross-functional Agile delivery teams for state health agencies.`
  },
  {
    id: 'cand-siva-n',
    name: 'Siva N',
    title: 'Lead Cloud DevOps & AWS Infrastructure Specialist',
    company: 'CloudOps Inc.',
    location: 'Austin, Texas',
    updatedRecency: '4 days ago',
    phone: '+15124009876',
    email: 'siva.n.c1ex1@contact.monster.com',
    source: 'Monster Sourcing',
    sourceCategory: 'monster_search',
    visaStatus: 'H-1B',
    contractType: 'C2C',
    rate: '$80/hr',
    experience: '10 Years',
    skills: ['AWS', 'Kubernetes (EKS)', 'Terraform', 'CI/CD Pipelines', 'Docker', 'Python'],
    currentRole: 'Lead Cloud DevOps Architect, CloudOps Inc.',
    previousRole: 'DevOps Engineer, Enterprise Cloud Services',
    resumeText: `SIVA N
Lead Cloud DevOps & AWS Infrastructure Specialist
Austin, TX • siva.n.c1ex1@contact.monster.com

SUMMARY
Cloud Infrastructure Architect with 10 years of experience managing Kubernetes clusters, Terraform infrastructure-as-code, and zero-downtime deployment pipelines.`
  }
]

export default function MonsterSourcingModule({
  currentUser,
  activeJobs = [],
  allCandidatesPool = [],
  onCandidateImported
}) {
  // ─── 1. Requisition & Requirement Selection State ──────────────────────────
  const [internalJobs, setInternalJobs] = useState([])
  const [selectedJobId, setSelectedJobId] = useState('')
  const [reqSearchQuery, setReqSearchQuery] = useState('')
  const [activeBooleanVariants, setActiveBooleanVariants] = useState([])
  const [selectedVariantId, setSelectedVariantId] = useState('variant_1')
  const [activeBooleanQuery, setActiveBooleanQuery] = useState('')
  const [copiedQueryFeedback, setCopiedQueryFeedback] = useState(false)
  const [showJdModal, setShowJdModal] = useState(false)
  const [showReqDropdown, setShowReqDropdown] = useState(false)
  const [reqModeFilter, setReqModeFilter] = useState('all') // 'all' | 'Remote' | 'Hybrid' | 'Onsite'
  const reqDropdownRef = useRef(null)

  // Live AI Match Scan + Multi-Req Suggestions & Comparison State
  const [showAiMatchModal, setShowAiMatchModal] = useState(false)
  const [isAiMatching, setIsAiMatching] = useState(false)
  const [aiMatchTargetReqId, setAiMatchTargetReqId] = useState('')
  const [aiMatchResult, setAiMatchResult] = useState(null)
  const [aiMatchCandidate, setAiMatchCandidate] = useState(null)
  const [multiReqMatches, setMultiReqMatches] = useState([])
  const [isLoadingMultiReq, setIsLoadingMultiReq] = useState(false)
  const [compareReqIds, setCompareReqIds] = useState([])
  const [showAllSuggestedReqs, setShowAllSuggestedReqs] = useState(false)

  useEffect(() => {
    if (!showReqDropdown) return
    const handleOutsideClick = (e) => {
      if (reqDropdownRef.current && !reqDropdownRef.current.contains(e.target)) {
        setShowReqDropdown(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setShowReqDropdown(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [showReqDropdown])

  // ─── 2. Search Filter Criteria State (Left Accordion) ──────────────────────
  const [filterTitle, setFilterTitle] = useState('')
  const [filterTitleMatchMode, setFilterTitleMatchMode] = useState('any') // 'any' | 'current' | 'exact'
  const [filterExcludeTitles, setFilterExcludeTitles] = useState('')
  const [filterSkills, setFilterSkills] = useState('')
  const [filterMustSkills, setFilterMustSkills] = useState('')
  const [filterExcludeSkills, setFilterExcludeSkills] = useState('')
  const [filterExpRange, setFilterExpRange] = useState('all') // 'all' | '1-3' | '4-7' | '8-10' | '11+'
  const [filterLocation, setFilterLocation] = useState('')
  const [filterRadius, setFilterRadius] = useState('30 miles')
  const [filterStateWide, setFilterStateWide] = useState(false)
  const [filterRelocation, setFilterRelocation] = useState(false)
  const [filterSource, setFilterSource] = useState('all') // all, careers_portal, mobile_app, email_inbox, monster_search, vendor_bench, manual_entry
  const [filterVisa, setFilterVisa] = useState('all')
  const [filterMaxRate, setFilterMaxRate] = useState('')
  const [useBooleanFilter, setUseBooleanFilter] = useState(true) // Apply Boolean Query directly to candidate matches
  const [isFilterCollapsed, setIsFilterCollapsed] = useState(false)
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [isSearchingLive, setIsSearchingLive] = useState(false)

  // ─── 3. Top Matches Tab State ─────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState('matches') // 'matches' | 'favorites' | 'skipped'
  const [favoriteIds, setFavoriteIds] = useState(new Set())
  const [skippedIds, setSkippedIds] = useState(new Set())
  const [selectedCandidateId, setSelectedCandidateId] = useState('cand-akula-govind')
  const [detailTab, setDetailTab] = useState('profile') // 'profile' | 'resume'

  // ─── 4. On-Demand / Lazy Resume Loading State ─────────────────────────────
  const [resumeCache, setResumeCache] = useState({})
  const [resumeMetaCache, setResumeMetaCache] = useState({})
  const [isLoadingResume, setIsLoadingResume] = useState(false)
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false)
  const [serverResumeMatchIds, setServerResumeMatchIds] = useState(null)
  const [serverBooleanMatchIds, setServerBooleanMatchIds] = useState(null)

  // ─── 5. In-App Outreach Email Modal State (Single & Bulk 1-Click) ──────────
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [outreachCandidate, setOutreachCandidate] = useState(null)
  const [bulkOutreachRecipients, setBulkOutreachRecipients] = useState([])
  const [selectedEmailIds, setSelectedEmailIds] = useState(new Set())
  const [emailedCandidateIds, setEmailedCandidateIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('smarthire_sourcing_emailed_ids') || '[]')
      return new Set(Array.isArray(saved) ? saved : [])
    } catch (_) {
      return new Set()
    }
  })
  const [bulkDeliveryChannel] = useState('personal') // Strict Yahoo / personal SMTP only
  const [bulkSendProgress, setBulkSendProgress] = useState(null)
  const bulkSendCancelRef = useRef(false)
  const [outreachSubject, setOutreachSubject] = useState('')
  const [outreachEmailBody, setOutreachEmailBody] = useState('')
  const [outreachEmailHtml, setOutreachEmailHtml] = useState('')
  const emailEditorRef = useRef(null)
  const [isSendingEmail, setIsSendingEmail] = useState(false)
  const [copiedEmailText, setCopiedEmailText] = useState(false)

  useEffect(() => {
    if (showEmailModal && emailEditorRef.current) {
      emailEditorRef.current.innerHTML = outreachEmailHtml || ''
    }
  }, [showEmailModal, outreachCandidate, bulkOutreachRecipients.length])

  // ─── 6. UI Feedback & Interactions ─────────────────────────────────────────
  const [pushedIds, setPushedIds] = useState(new Set())
  const [toastMessage, setToastMessage] = useState(null)
  const [copiedField, setCopiedField] = useState(null)

  // Active Recruiter Email + Saved Email Signature Loader
  const [savedSignature, setSavedSignature] = useState('')
  const [savedDisplayName, setSavedDisplayName] = useState('')
  const activeUserEmail = useMemo(() => {
    if (currentUser?.email) return currentUser.email.toLowerCase().trim()
    try {
      const stored = localStorage.getItem('smarthire_user')
      if (stored) {
        const u = JSON.parse(stored)
        if (u.email) return u.email.toLowerCase().trim()
      }
    } catch (e) {}
    return 'omkesh@coolsofttech.com'
  }, [currentUser])

  // Fetch all Requisitions from /api/jobs on mount
  useEffect(() => {
    fetch('/api/jobs')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : (data.jobs || [])
        if (list && list.length > 0) {
          setInternalJobs(list)
        }
      })
      .catch(err => console.warn('[UniversalSearch] Jobs fetch error:', err))
  }, [])

  // Merged All Requisitions — STRICTLY KEEP ONLY ACTIVE / OPEN REQUISITIONS & SORT DESCENDING (NEWEST FIRST)
  const activeRequisitions = useMemo(() => {
    const map = new Map()

    const ingestJob = (j) => {
      if (!j) return
      // Strict Active filter requested by user: exclude closed, banked, filled, expired
      if (!isJobActive(j)) return

      const rawId = String(j.id || j.jobId || j.reqId || '').replace(/^J-/, '').trim()
      if (!rawId) return

      // Exclude India and InfoOrigin/StaffingOrigin requisitions (keep US direct-client requisitions only)
      const locStr = String(j.location || '').toLowerCase()
      const srcStr = `${j.source || ''} ${j.originalSource || ''} ${j.client || ''} ${j.customer || ''} ${j.company || ''}`.toLowerCase()
      const isIndia =
        String(j.country || '').toLowerCase() === 'india' ||
        j.countryId === '76415c4c-6968-454c-aabc-36c68a9b1f06' ||
        /\b(india|pune|delhi|new delhi|noida|gurgaon|gurugram|hyderabad|bangalore|bengaluru|mumbai|chennai|kolkata|ahmedabad|gondia|nagpur|indore|jaipur|chandigarh)\b/i.test(locStr)
      const isInfoOrigin =
        srcStr.includes('infoorigin') ||
        srcStr.includes('info origin') ||
        srcStr.includes('staffingorigin') ||
        rawId.length === 4

      if (isIndia || isInfoOrigin) return

      const existing = map.get(rawId) || {}
      const fullDesc = j.fullDescription || j.rawDescription || j.description || existing.description || ''

      map.set(rawId, {
        ...existing,
        ...j,
        id: rawId,
        reqId: rawId,
        title: j.title || existing.title || `Requisition #${rawId}`,
        client: j.client || j.customer || existing.client || 'State Client',
        location: j.location || existing.location || 'Columbia, SC',
        workMode: j.workMode || j.type || existing.workMode || 'Hybrid / Onsite',
        billRate: j.billRate || j.payRate || j.rate || existing.billRate || '$75/hr',
        deadline: j.deadline || existing.deadline || 'Immediate',
        skills: (Array.isArray(j.skills) && j.skills.length > 0) ? j.skills.map(safeSkillLabel) : (existing.skills || []),
        description: fullDesc,
        fullDescription: fullDesc,
        rawDescription: fullDesc,
        createdAt: j.createdAt || j.created_at || existing.createdAt || ''
      })
    }

    ;(activeJobs || []).forEach(ingestJob)
    internalJobs.forEach(ingestJob)

    const list = Array.from(map.values())
    // STRICT NUMERICAL DESCENDING SORT: Newest / Highest Req # at the VERY TOP (eliminates any gap!)
    return list.sort((a, b) => {
      const aNum = parseInt(String(a.id || a.reqId || '').replace(/\D+/g, ''), 10) || 0
      const bNum = parseInt(String(b.id || b.reqId || '').replace(/\D+/g, ''), 10) || 0
      if (bNum !== aNum) return bNum - aNum
      const aDate = new Date(a.createdAt || 0).getTime()
      const bDate = new Date(b.createdAt || 0).getTime()
      return bDate - aDate
    })
  }, [activeJobs, internalJobs])

  // Filtered Requisitions matching the Quick Search Box
  const filteredActiveRequisitions = useMemo(() => {
    if (!reqSearchQuery.trim()) return activeRequisitions
    const q = reqSearchQuery.toLowerCase().trim()
    return activeRequisitions.filter(j => 
      String(j.id).toLowerCase().includes(q) ||
      (j.title && j.title.toLowerCase().includes(q)) ||
      (j.client && j.client.toLowerCase().includes(q)) ||
      (j.location && j.location.toLowerCase().includes(q)) ||
      ((j.skills || []).some(s => safeSkillLabel(s).toLowerCase().includes(q)))
    )
  }, [activeRequisitions, reqSearchQuery])

  // Currently Selected Job Object (with Complete JD)
  const currentJob = useMemo(() => {
    if (!selectedJobId) return null
    return activeRequisitions.find(j => String(j.id) === String(selectedJobId)) || null
  }, [selectedJobId, activeRequisitions])

  const currentJobStateInfo = useMemo(() => resolveJobStateInfo(currentJob), [currentJob])
  const parsedFilterLocation = useMemo(() => parseLocationQuery(filterLocation), [filterLocation])

  // ─── 7. Handle Requisition Selection (Generates Broad Boolean Variants & Resets Restrictive Locks)
  const handleSelectRequisition = useCallback((job) => {
    if (!job) return
    const jobIdStr = String(job.id || job.jobId || job.reqId || '').replace(/^J-/, '').trim()
    setSelectedJobId(jobIdStr)

    // Keep sidebar filters clear on Req switch so sidebar controls remain clean and user-driven
    setFilterTitle('')
    setFilterLocation('')
    setFilterStateWide(false)
    setFilterSkills('')
    setFilterMustSkills('')
    setSelectedEmailIds(new Set())

    const cleanSkillsList = (Array.isArray(job.skills) ? job.skills : [])
      .map(safeSkillLabel)
      .filter(Boolean)

    // Generate 3 Broad-first Boolean search query variants from requisition
    const variants = generateBooleanVariants(
      job.title,
      cleanSkillsList,
      [],
      job.location || 'Remote',
      job.rawDescription || job.fullDescription || job.description || ''
    )
    setActiveBooleanVariants(variants)
    if (variants.length > 0) {
      setSelectedVariantId(variants[0].id)
      setActiveBooleanQuery(variants[0].query)
    }

    setToastMessage(`Active Req #${jobIdStr} selected`)
    setTimeout(() => setToastMessage(null), 2500)
  }, [])

  const handleApplyStateAndRelocation = useCallback(() => {
    if (parsedFilterLocation.stateAbbr) {
      const targetDisplay = US_LOCATION_SUGGESTIONS.find(
        item => item.kind === 'State' && item.abbr.toLowerCase() === parsedFilterLocation.stateAbbr
      )?.value || filterLocation
      setFilterLocation(targetDisplay)
      setFilterStateWide(true)
      setFilterRelocation(true)
      setToastMessage(`State + Relocation active: ${targetDisplay}`)
      setTimeout(() => setToastMessage(null), 2500)
      return
    }
    if (currentJobStateInfo.stateDisplay) {
      setFilterLocation(currentJobStateInfo.stateDisplay)
      setFilterStateWide(true)
      setFilterRelocation(true)
      setToastMessage(`State + Relocation active: ${currentJobStateInfo.stateDisplay}`)
      setTimeout(() => setToastMessage(null), 2500)
      return
    }
    setFilterRelocation(true)
    setToastMessage('Open to Relocation filter enabled')
    setTimeout(() => setToastMessage(null), 2500)
  }, [parsedFilterLocation, filterLocation, currentJobStateInfo])

  // Auto-select newest active requisition once requisitions load or if selection was stale
  useEffect(() => {
    if (activeRequisitions.length > 0 && (!selectedJobId || !activeRequisitions.some(r => String(r.id) === String(selectedJobId)))) {
      handleSelectRequisition(activeRequisitions[0])
    }
  }, [activeRequisitions, selectedJobId, handleSelectRequisition])

  // Switch Active Boolean Variant
  const handleSwitchVariant = (variant) => {
    setSelectedVariantId(variant.id)
    setActiveBooleanQuery(variant.query)
    navigator.clipboard.writeText(variant.query)
    setCopiedQueryFeedback(true)
    setTimeout(() => setCopiedQueryFeedback(false), 2000)
  }

  // Copy Current Boolean Query
  const handleCopyBoolean = () => {
    if (!activeBooleanQuery) return
    navigator.clipboard.writeText(activeBooleanQuery)
    setCopiedQueryFeedback(true)
    setTimeout(() => setCopiedQueryFeedback(false), 2000)
  }

  // Insert Boolean Operator into query
  const insertBooleanOperator = (op) => {
    setActiveBooleanQuery(prev => {
      const trimmed = (prev || '').trim()
      if (!trimmed) return op.trim()
      if (op === '("...")') return `${trimmed} AND ("")`
      if (op === '( )') return `(${trimmed})`
      return `${trimmed} ${op} `
    })
  }

  // Reset Boolean Query from Current Job
  const handleResetBooleanFromJob = () => {
    if (activeBooleanVariants.length > 0) {
      setSelectedVariantId(activeBooleanVariants[0].id)
      setActiveBooleanQuery(activeBooleanVariants[0].query)
      setToastMessage('✓ Reset to core Boolean query from Requisition')
      setTimeout(() => setToastMessage(null), 2000)
    }
  }

  // ─── 8. Unified Candidate Pool Aggregation (100% Object-Safe) ──────────────
  const unifiedPool = useMemo(() => {
    const list = [...AUTHENTIC_SEED_CANDIDATES]

    try {
      const storedAll = JSON.parse(localStorage.getItem('smarthire_all_candidates') || '[]')
      const storedApps = JSON.parse(localStorage.getItem('smarthire_careers_applications') || '[]')
      const storedStream = JSON.parse(localStorage.getItem('smarthire_stream_candidates_cache') || '[]')
      
      const combined = [
        ...(Array.isArray(allCandidatesPool) ? allCandidatesPool : []),
        ...(Array.isArray(storedStream) ? storedStream : []),
        ...(Array.isArray(storedApps) ? storedApps : []),
        ...(Array.isArray(storedAll) ? storedAll : [])
      ]

      combined.forEach(c => {
        if (!c) return
        const email = (c.email || c.candidateEmail || '').trim().toLowerCase()
        const name = c.name || c.candidateName || ''
        if (!email && !name) return

        // Deduplication
        const exists = list.some(x => String(x.id) === String(c.id) || (email && x.email?.toLowerCase() === email))
        if (!exists) {
          const rawSrc = `${c.sourceCategory || ''} ${c.source || ''} ${c.origin || ''} ${c.appliedFrom || ''}`.toLowerCase()
          let resolvedSource = 'Job Site'
          let resolvedCategory = 'careers_portal'

          if (c.sourceCategory === 'monster_search' || rawSrc.includes('monster')) {
            resolvedSource = 'Monster'
            resolvedCategory = 'monster_search'
          } else if (c.sourceCategory === 'dice_search' || rawSrc.includes('dice')) {
            resolvedSource = 'Dice'
            resolvedCategory = 'dice_search'
          } else if (c.sourceCategory === 'extension_sourced' || rawSrc.includes('extension') || rawSrc.includes('direct sourcing')) {
            resolvedSource = 'Monster'
            resolvedCategory = 'monster_search'
          } else if (c.sourceCategory === 'vendor_bench' || rawSrc.includes('bench') || rawSrc.includes('vendor') || rawSrc.includes('hotlist')) {
            resolvedSource = 'Bench'
            resolvedCategory = 'vendor_bench'
          } else if (c.sourceCategory === 'careers_portal' || rawSrc.includes('career') || rawSrc.includes('job site')) {
            resolvedSource = 'Job Site'
            resolvedCategory = 'careers_portal'
          } else if (c.sourceCategory === 'email_inbox' || c.sourceCategory === 'email_spam' || rawSrc.includes('spam') || rawSrc.includes('inbox') || rawSrc.includes('email') || rawSrc.includes('yahoo')) {
            resolvedSource = 'Email'
            resolvedCategory = 'email_inbox'
          } else if (c.sourceCategory === 'manual_entry' || rawSrc.includes('manual')) {
            resolvedSource = 'Manual'
            resolvedCategory = 'manual_entry'
          } else if (c.sourceCategory === 'mobile_app' || rawSrc.includes('mobile')) {
            resolvedSource = 'Mobile'
            resolvedCategory = 'mobile_app'
          }

          // Bulletproof normalization of skills array to ensure 0% objects and strip cross-role tag pollution
          const rawSkills = c.skills || c.candidateSkills || []
          const rawCleanSkills = Array.isArray(rawSkills)
            ? rawSkills.map(safeSkillLabel).filter(Boolean)
            : (typeof rawSkills === 'string' ? rawSkills.split(/[,;|]/).map(s => s.trim()).filter(Boolean) : ['Software Engineering'])

          const cleanTitle = sanitizeCandidateTitle(c.role || c.jobTitle, `${c.summary || ''} ${c.resumeSnippet || ''} ${c.resumeText || ''}`, rawCleanSkills)
          const cleanSkills = sanitizeCandidateSkills(rawCleanSkills, cleanTitle)

          list.push({
            id: String(c.id || c.candidateId || `cand-${Date.now()}-${Math.random().toString(36).substring(7)}`),
            name: name || email.split('@')[0],
            title: cleanTitle,
            company: c.client || c.matchedJobClient || 'Independent Enterprise',
            location: c.location || c.currentLocation || 'United States',
            updatedRecency: c.assignedOn || 'Recent',
            phone: c.phone || c.candidatePhone || '—',
            email: email || '—',
            source: resolvedSource,
            sourceCategory: resolvedCategory,
            visaStatus: c.visaStatus || 'US Citizen',
            contractType: c.contractType || c.payRateType || 'C2C',
            rate: c.payRate || c.expectedRate || '$75/hr',
            experience: c.experience || '6+ Years',
            skills: cleanSkills.length > 0 ? cleanSkills : ['Enterprise Architecture', 'Systems Design'],
            currentRole: `${cleanTitle}, ${c.client || 'Enterprise'}`,
            previousRole: 'Senior Contributor',
            summary: c.summary || '',
            relocation: c.relocation ?? c.openToRelocation ?? false,
            relocationExplicit: c.relocation ?? c.openToRelocation ?? c.willingToRelocate ?? null,
            resumeSnippet: c.resumeSnippet || '',
            resumeFileUrl: c.resumeFileUrl || c.resume_file || c.file?.local_path || c.documents?.resume?.storageUrl || '',
            attachmentName: c.attachmentName || c.resumeFileName || c.file?.original_name || c.documents?.resume?.fileName || '',
            resumeText: c.resumeText || null
          })
        }
      })
    } catch (e) {
      console.warn('[UniversalSearch] Unified pool aggregation error:', e)
    }

    return list
  }, [allCandidatesPool])

  // Server-backed full-text resume search for Location (State + Relocation), Skills, AND Boolean Query
  useEffect(() => {
    const loc = filterLocation.trim()
    const sk = filterSkills.trim()
    const msk = filterMustSkills.trim()
    const boolQ = (useBooleanFilter && activeBooleanQuery.trim()) ? activeBooleanQuery.trim() : ''
    if (loc.length < 2 && !filterRelocation && sk.length < 2 && msk.length < 2 && boolQ.length < 2) {
      setServerResumeMatchIds(null)
      setServerBooleanMatchIds(null)
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams()
        if (loc) params.set('location', loc)
        if (filterStateWide) params.set('stateWide', '1')
        if (filterRelocation) params.set('includeRelocation', '1')
        if (sk) params.set('skills', sk)
        if (msk) params.set('mustSkills', msk)
        if (boolQ) params.set('boolean', boolQ)
        const res = await fetch(`/api/recruiter/search-resumes?${params.toString()}`)
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled && data && data.success) {
          if (loc || filterRelocation || sk || msk) {
            setServerResumeMatchIds(Array.isArray(data.matchingIds) ? new Set(data.matchingIds.map(String)) : new Set())
          } else {
            setServerResumeMatchIds(null)
          }
          if (boolQ) {
            setServerBooleanMatchIds(Array.isArray(data.booleanIds) ? new Set(data.booleanIds.map(String)) : new Set())
          } else {
            setServerBooleanMatchIds(null)
          }
        }
      } catch (_) {}
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [filterLocation, filterStateWide, filterRelocation, filterSkills, filterMustSkills, useBooleanFilter, activeBooleanQuery])

  // Instant US City & State Autocomplete Suggestions
  const locationSuggestions = useMemo(() => {
    const q = filterLocation.toLowerCase().trim()
    if (!q) {
      return US_LOCATION_SUGGESTIONS.filter(item =>
        item.kind === 'Work Mode' ||
        ['Raleigh, NC', 'Charlotte, NC', 'Atlanta, GA', 'Dallas, TX', 'Austin, TX', 'Richmond, VA', 'Columbia, SC', 'Madison, WI', 'New York, NY'].includes(item.label)
      )
    }
    const cleanQ = q.replace(/[()]/g, '').trim()
    const exactStateMatches = []
    const prefixMatches = []
    const partialMatches = []

    for (const item of US_LOCATION_SUGGESTIONS) {
      const labelL = item.label.toLowerCase()
      const abbrL = (item.abbr || '').toLowerCase()
      const stateL = (item.stateName || '').toLowerCase()

      if (abbrL === cleanQ || stateL === cleanQ) {
        exactStateMatches.push(item)
      } else if (labelL.startsWith(cleanQ) || stateL.startsWith(cleanQ)) {
        prefixMatches.push(item)
      } else if (labelL.includes(cleanQ) || abbrL.startsWith(cleanQ)) {
        partialMatches.push(item)
      }
    }
    return [...exactStateMatches, ...prefixMatches, ...partialMatches].slice(0, 12)
  }, [filterLocation])

  // ─── 9. Filtered Candidate List (Boolean Search + Live Sidebar Filters) ───
  const sidebarFilteredPool = useMemo(() => {
    return unifiedPool.filter(c => {
      const cachedOrSnippetResume = resumeCache[c.id] || c.resumeText || c.resumeSnippet || c.summary || ''

      // 1. Title Filter & Title Match Mode
      if (filterTitle.trim()) {
        const titleLower = filterTitle.toLowerCase().trim()
        const candTitle = (c.title || '').toLowerCase()
        const candCurrentRole = (c.currentRole || '').toLowerCase()
        const candSkills = (c.skills || []).map(safeSkillLabel).join(' ').toLowerCase()

        if (filterTitleMatchMode === 'exact') {
          if (!candTitle.includes(titleLower)) return false
        } else if (filterTitleMatchMode === 'current') {
          if (!candCurrentRole.includes(titleLower) && !candTitle.includes(titleLower)) return false
        } else {
          const tokens = titleLower.split(/[\s,/-]+/).filter(w => w.length >= 2)
          const matchesWhole = candTitle.includes(titleLower) || candCurrentRole.includes(titleLower) || candSkills.includes(titleLower)
          const matchesTokens = tokens.length > 0 && tokens.every(t => candTitle.includes(t) || candCurrentRole.includes(t) || candSkills.includes(t))
          if (!matchesWhole && !matchesTokens) return false
        }
      }

      // 2. Exclude Titles
      if (filterExcludeTitles.trim()) {
        const exTokens = filterExcludeTitles.toLowerCase().split(/[,|;]+/).map(s => s.trim()).filter(Boolean)
        const candTitle = (c.title || '').toLowerCase()
        const candCurrent = (c.currentRole || '').toLowerCase()
        if (exTokens.some(ex => candTitle.includes(ex) || candCurrent.includes(ex))) return false
      }

      // 3. Must-Have Mandatory Skills (AND — searches skills, title, snippet, full resume + server index)
      if (filterMustSkills.trim()) {
        const mustTokens = filterMustSkills.toLowerCase().split(/[,|;]+/).map(s => s.trim()).filter(Boolean)
        const candText = ((c.skills || []).map(safeSkillLabel).join(' ') + ' ' + (c.title || '') + ' ' + cachedOrSnippetResume).toLowerCase()
        const clientMatchesMust = mustTokens.every(t => candText.includes(t))
        const serverMatchesMust = serverResumeMatchIds && serverResumeMatchIds.has(String(c.id))
        if (!clientMatchesMust && !serverMatchesMust) return false
      }

      // 4. Skills / Keywords Filter (OR / Fuzzy across skills, title, full resume + server index)
      if (filterSkills.trim()) {
        const skillQuery = filterSkills.toLowerCase().trim()
        const candText = ((c.skills || []).map(safeSkillLabel).join(' ') + ' ' + (c.title || '') + ' ' + (c.currentRole || '') + ' ' + cachedOrSnippetResume).toLowerCase()
        const tokens = skillQuery.split(/[,;\n]+/).map(t => t.trim()).filter(Boolean)
        const clientMatchesSkill = tokens.length === 0 || tokens.some(t => candText.includes(t))
        const serverMatchesSkill = serverResumeMatchIds && serverResumeMatchIds.has(String(c.id))
        if (!clientMatchesSkill && !serverMatchesSkill) return false
      }

      // 5. Excluded Skills (NOT)
      if (filterExcludeSkills.trim()) {
        const exTokens = filterExcludeSkills.toLowerCase().split(/[,|;]+/).map(s => s.trim()).filter(Boolean)
        const candSkillsStr = ((c.skills || []).map(safeSkillLabel).join(' ') + ' ' + cachedOrSnippetResume).toLowerCase()
        if (exTokens.some(t => candSkillsStr.includes(t))) return false
      }

      // 6. Experience Range Filter (safe first-number extraction: "5-7 years" -> 5)
      if (filterExpRange !== 'all') {
        const expMatch = String(c.experience || '').match(/\d+/)
        const expNum = expMatch ? parseInt(expMatch[0], 10) : 5
        if (filterExpRange === '1-3' && (expNum < 1 || expNum > 3)) return false
        if (filterExpRange === '4-7' && (expNum < 4 || expNum > 7)) return false
        if (filterExpRange === '8-10' && (expNum < 8 || expNum > 10)) return false
        if (filterExpRange === '11+' && expNum < 11) return false
      }

      // 7 & 8. Location + State-Wide + Open to Relocation Filter
      if (filterLocation.trim() || filterRelocation) {
        const clientMatchesLoc = matchesLocationFilter(c, filterLocation, resumeCache[c.id], filterStateWide, filterRelocation)
        const serverMatchesLoc = serverResumeMatchIds && serverResumeMatchIds.has(String(c.id))
        if (!clientMatchesLoc && !serverMatchesLoc) return false
      }

      // 9. Source / Channel Filter
      if (filterSource !== 'all') {
        const srcLower = String(c.source || '').toLowerCase()
        const cat = String(c.sourceCategory || '').toLowerCase()
        if (filterSource === 'careers_portal' && cat !== 'careers_portal' && !srcLower.includes('job site') && !srcLower.includes('career')) return false
        if (filterSource === 'mobile_app' && cat !== 'mobile_app' && !srcLower.includes('mobile')) return false
        if (filterSource === 'email_inbox' && cat !== 'email_inbox' && cat !== 'email_spam' && !srcLower.includes('email') && !srcLower.includes('inbox') && !srcLower.includes('spam')) return false
        if (filterSource === 'manual_entry' && cat !== 'manual_entry' && !srcLower.includes('manual')) return false
        if (filterSource === 'monster_search' && cat !== 'monster_search' && cat !== 'dice_search' && cat !== 'extension_sourced' && !srcLower.includes('monster') && !srcLower.includes('dice') && !srcLower.includes('extension')) return false
        if (filterSource === 'vendor_bench' && cat !== 'vendor_bench' && !srcLower.includes('bench') && !srcLower.includes('vendor') && !srcLower.includes('hotlist')) return false
      }

      // 10. Visa Filter (normalized matching across H1B/OPT/USC/GC/EAD)
      if (filterVisa !== 'all') {
        const vTarget = filterVisa.toLowerCase()
        const candVisa = (c.visaStatus || '').toLowerCase()
        if (vTarget === 'h-1b') {
          if (!candVisa.includes('h-1b') && !candVisa.includes('h1b')) return false
        } else if (vTarget === 'opt/cpt') {
          if (!candVisa.includes('opt') && !candVisa.includes('cpt')) return false
        } else if (vTarget === 'us citizen') {
          if (!candVisa.includes('citizen') && !candVisa.includes('usc')) return false
        } else if (vTarget === 'green card') {
          if (!candVisa.includes('green') && !candVisa.includes('gc') && !candVisa.includes('permanent')) return false
        } else if (!candVisa.includes(vTarget)) {
          return false
        }
      }

      // 11. Max Desired Rate ($/hr)
      if (filterMaxRate.trim()) {
        const maxVal = parseInt(filterMaxRate.replace(/\D+/g, ''), 10)
        if (maxVal && !isNaN(maxVal)) {
          const candRate = parseInt(String(c.rate || '').replace(/\D+/g, ''), 10) || 0
          if (candRate > 0 && candRate > maxVal) return false
        }
      }

      // 12. Tabs: Matches vs Favorites vs Skipped
      if (activeTab === 'favorites' && !favoriteIds.has(c.id)) return false
      if (activeTab === 'skipped' && !skippedIds.has(c.id)) return false
      if (activeTab === 'matches' && skippedIds.has(c.id)) return false

      return true
    })
  }, [
    unifiedPool,
    filterTitle,
    filterTitleMatchMode,
    filterExcludeTitles,
    filterMustSkills,
    filterSkills,
    filterExcludeSkills,
    filterExpRange,
    filterLocation,
    filterStateWide,
    filterRelocation,
    filterSource,
    filterVisa,
    filterMaxRate,
    activeTab,
    favoriteIds,
    skippedIds,
    resumeCache,
    serverResumeMatchIds
  ])

  const filteredCandidates = useMemo(() => {
    const queryFamily = activeBooleanQuery.trim() ? classifyRoleFamily(activeBooleanQuery) : 'general'

    return sidebarFilteredPool.map(c => {
      let matchScore = 58
      const titleTokens = filterTitle.toLowerCase().split(/[\s,/-]+/).filter(w => w.length >= 2)
      const skillTokens = filterSkills.toLowerCase().split(/[\s,/-]+/).filter(w => w.length >= 2)

      const candTitleLower = (c.title || '').toLowerCase()
      const candSkillsStr = (c.skills || []).map(safeSkillLabel).join(' ').toLowerCase()
      const enrichedCand = { ...c, resumeText: c.resumeText || resumeCache[c.id] || c.resumeSnippet || '' }

      titleTokens.forEach(token => {
        if (candTitleLower.includes(token)) matchScore += 10
        else if (candSkillsStr.includes(token)) matchScore += 5
      })

      skillTokens.forEach(token => {
        if (candSkillsStr.includes(token)) matchScore += 8
        else if (candTitleLower.includes(token)) matchScore += 4
      })

      const matchedBoolClient = activeBooleanQuery.trim() && evaluateBooleanQuery(activeBooleanQuery, enrichedCand)
      const matchedBoolServer = serverBooleanMatchIds && serverBooleanMatchIds.has(String(c.id))
      if (matchedBoolClient || matchedBoolServer) {
        matchScore += 10
      }

      // Requisition Role-Family Alignment & Skill Overlap (surfaces exact Business Analysts first, gates mismatches)
      const reqFit = currentJob ? computeCandidateRequisitionFit(enrichedCand, currentJob, resumeCache[c.id]) : null
      if (reqFit) {
        matchScore += reqFit.scoreBoost
      }

      // Location Tier Priority & Badge (Local > In-State > Open to Relocate > Remote / US)
      let _locationTier = 'all'
      let _locationBadge = ''
      if (filterLocation.trim() || filterRelocation) {
        const locEval = evaluateCandidateLocationMatch(enrichedCand, filterLocation, {
          cachedResumeText: resumeCache[c.id],
          stateWide: filterStateWide,
          includeRelocation: filterRelocation
        })
        _locationTier = locEval.tier
        _locationBadge = locEval.label
        if (_locationTier === 'local') matchScore += 14
        else if (_locationTier === 'state') matchScore += 11
        else if (_locationTier === 'relocation') matchScore += 7
        else if (_locationTier === 'remote_us') matchScore += 3
      } else if (currentJobStateInfo.stateAbbr) {
        const reqLocEval = evaluateCandidateLocationMatch(enrichedCand, currentJobStateInfo.stateDisplay, {
          cachedResumeText: resumeCache[c.id],
          stateWide: true,
          includeRelocation: false
        })
        if (reqLocEval.matches) {
          _locationTier = reqLocEval.tier
          _locationBadge = reqLocEval.label
          matchScore += 8
        }
      }

      const isReqScopedBoolean = Boolean(
        useBooleanFilter &&
        activeBooleanQuery.trim() &&
        currentJob &&
        !filterTitle.trim() &&
        reqFit &&
        reqFit.reqFamily !== 'general' &&
        (queryFamily === reqFit.reqFamily || activeBooleanVariants.some(v => v.query.trim() === activeBooleanQuery.trim()))
      )

      return {
        ...c,
        _matchesBoolean: Boolean(matchedBoolClient || matchedBoolServer),
        _isReqRoleMismatch: Boolean(isReqScopedBoolean && reqFit?.isRoleMismatch),
        _roleFit: reqFit?.roleFit || 'neutral',
        _locationTier,
        _locationBadge,
        matchScore: Math.min(99, Math.max(45, matchScore))
      }
    }).filter(c => {
      if (useBooleanFilter && activeBooleanQuery.trim()) {
        if (!c._matchesBoolean) return false
        if (c._isReqRoleMismatch) return false
      }
      return true
    }).sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
  }, [sidebarFilteredPool, useBooleanFilter, activeBooleanQuery, activeBooleanVariants, filterTitle, filterSkills, filterLocation, filterStateWide, filterRelocation, currentJob, currentJobStateInfo, resumeCache, serverBooleanMatchIds])

  // Strictly respect Boolean queries: NEVER silently dump unrelated roles (e.g. Data Engineers on a BA search)
  const displayCandidates = useMemo(() => {
    return filteredCandidates
  }, [filteredCandidates])

  const isValidCandidateEmail = useCallback((email) => {
    const clean = String(email || '').trim()
    return Boolean(clean && clean !== '—' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean))
  }, [])

  const emailableDisplayCandidates = useMemo(() => {
    const seen = new Set()
    const list = []
    for (const c of displayCandidates) {
      if (!isValidCandidateEmail(c?.email)) continue
      const em = String(c.email).trim().toLowerCase()
      if (seen.has(em)) continue
      seen.add(em)
      list.push(c)
    }
    return list
  }, [displayCandidates, isValidCandidateEmail])

  const selectedEmailableCandidates = useMemo(() => {
    return emailableDisplayCandidates.filter(c => selectedEmailIds.has(c.id))
  }, [emailableDisplayCandidates, selectedEmailIds])

  const allEmailableSelected = useMemo(() => {
    return emailableDisplayCandidates.length > 0 && selectedEmailableCandidates.length === emailableDisplayCandidates.length
  }, [emailableDisplayCandidates, selectedEmailableCandidates])

  const toggleCandidateSelect = useCallback((candId, e) => {
    if (e) e.stopPropagation()
    setSelectedEmailIds(prev => {
      const next = new Set(prev)
      if (next.has(candId)) next.delete(candId)
      else next.add(candId)
      return next
    })
  }, [])

  const toggleSelectAllEmailable = useCallback(() => {
    setSelectedEmailIds(prev => {
      if (emailableDisplayCandidates.length > 0 && emailableDisplayCandidates.every(c => prev.has(c.id))) {
        return new Set()
      }
      return new Set(emailableDisplayCandidates.map(c => c.id))
    })
  }, [emailableDisplayCandidates])

  // Active Selected Candidate
  const selectedCandidate = useMemo(() => {
    if (!displayCandidates || displayCandidates.length === 0) return null
    return displayCandidates.find(c => String(c.id) === String(selectedCandidateId)) || displayCandidates[0]
  }, [displayCandidates, selectedCandidateId])

  // Automatically select first candidate when candidate list updates
  useEffect(() => {
    if (displayCandidates.length > 0) {
      const exists = displayCandidates.some(c => String(c.id) === String(selectedCandidateId))
      if (!exists) {
        setSelectedCandidateId(displayCandidates[0].id)
      }
    }
  }, [displayCandidates, selectedCandidateId])

  // Pagination / Window limit for smooth rendering
  const [visibleCount, setVisibleCount] = useState(30)
  useEffect(() => {
    setVisibleCount(30)
  }, [
    selectedJobId,
    activeBooleanQuery,
    useBooleanFilter,
    filterTitle,
    filterTitleMatchMode,
    filterSkills,
    filterMustSkills,
    filterExcludeTitles,
    filterExcludeSkills,
    filterExpRange,
    filterLocation,
    filterStateWide,
    filterRelocation,
    filterSource,
    filterVisa,
    filterMaxRate,
    activeTab
  ])

  // ─── 10. Lazy / On-Demand Real Resume Fetcher (Calls /api/candidates/:id/resume — ZERO Fake Demo Text) ─
  const loadResumeOnDemand = useCallback(async (candidate) => {
    if (!candidate) return

    if (Object.prototype.hasOwnProperty.call(resumeCache, candidate.id)) return

    if (candidate.resumeText && candidate.resumeText.trim().length > 80) {
      setResumeCache(prev => ({ ...prev, [candidate.id]: candidate.resumeText.trim() }))
      return
    }

    setIsLoadingResume(true)
    try {
      const token = localStorage.getItem('smarthire_token') || localStorage.getItem('token') || ''
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        'x-recruiter-email': activeUserEmail
      }
      const emailParam = candidate.email && candidate.email !== '—' ? `?email=${encodeURIComponent(candidate.email)}` : ''
      const res = await fetch(`/api/candidates/${encodeURIComponent(candidate.id)}/resume${emailParam}`, { headers })

      if (res.ok) {
        const data = await res.json()
        if (data && data.success) {
          const fileUrl = data.resumeFileUrl || data.file?.local_path || data.documents?.resume?.storageUrl || candidate.resumeFileUrl || ''
          const fileName = data.file?.original_name || data.documents?.resume?.fileName || candidate.attachmentName || ''
          setResumeMetaCache(prev => ({ ...prev, [candidate.id]: { resumeFileUrl: fileUrl, fileName } }))
          const realText = String(data.resumeText || data.summary || '').trim()
          setResumeCache(prev => ({ ...prev, [candidate.id]: realText }))
          setIsLoadingResume(false)
          return
        }
      }

      // Secondary fallback to candidate detail record (no synthetic generation)
      const fallbackRes = await fetch(`/api/candidates/${encodeURIComponent(candidate.id)}`, { headers })
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json()
        const candRec = fallbackData?.candidate
        if (candRec) {
          const fileUrl = candRec.resumeFileUrl || candRec.resume_file || candRec.file?.local_path || candidate.resumeFileUrl || ''
          const fileName = candRec.file?.original_name || candRec.resumeFileName || candidate.attachmentName || ''
          setResumeMetaCache(prev => ({ ...prev, [candidate.id]: { resumeFileUrl: fileUrl, fileName } }))
          const realText = String(candRec.resumeText || candRec.resume_text || candRec.summary || '').trim()
          setResumeCache(prev => ({ ...prev, [candidate.id]: realText }))
          setIsLoadingResume(false)
          return
        }
      }
    } catch (err) {
      console.warn('[UniversalSearch] On-demand resume fetch failed:', err)
    }

    setResumeCache(prev => ({ ...prev, [candidate.id]: String(candidate.resumeSnippet || candidate.summary || '').trim() }))
    setIsLoadingResume(false)
  }, [resumeCache, activeUserEmail])

  // Trigger on-demand resume fetch whenever selected candidate changes or resume tab is opened
  useEffect(() => {
    if (selectedCandidate) {
      loadResumeOnDemand(selectedCandidate)
    }
  }, [selectedCandidate, detailTab, loadResumeOnDemand])

  // Select Candidate Handler
  const handleSelectCandidate = (cand) => {
    if (!cand) return
    setSelectedCandidateId(cand.id)
    loadResumeOnDemand(cand)
  }

  // Favorite toggle
  const toggleFavorite = (id, e) => {
    if (e) e.stopPropagation()
    setFavoriteIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Live Update / Search Button Handler
  const handleTriggerSearch = () => {
    setIsSearchingLive(true)
    setTimeout(() => {
      setIsSearchingLive(false)
      setToastMessage(`Search filters applied (${displayCandidates.length} candidates)`)
      setTimeout(() => setToastMessage(null), 2500)
    }, 200)
  }

  // Push to ATS Requisition Pipeline (supports currentJob or any suggested req)
  const handlePushToPipeline = (cand, overrideJob = null) => {
    if (!cand) return
    const targetJob = overrideJob || currentJob
    const reqKey = targetJob?.id ? String(targetJob.id) : ''
    setPushedIds(prev => {
      const next = new Set(prev)
      next.add(cand.id)
      if (reqKey) next.add(`${cand.id}::${reqKey}`)
      return next
    })

    const newPipelineObj = {
      id: cand.id,
      candidateId: cand.id,
      name: cand.name,
      email: cand.email,
      phone: cand.phone,
      role: cand.title,
      jobTitle: cand.title,
      targetReqId: reqKey || cand.targetReqId || '',
      matchedJobTitle: targetJob?.title || cand.matchedJobTitle || '',
      matchedJobClient: targetJob?.client || cand.matchedJobClient || '',
      payRate: cand.rate,
      payRateType: cand.contractType || 'C2C',
      status: 'Int-SubmittedToManager',
      source: cand.source,
      sourceCategory: cand.sourceCategory,
      assignedBy: currentUser?.name || 'SmartHire Universal Search',
      assignedOn: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      skills: cand.skills.map(safeSkillLabel),
      pushedToJobsInHand: true,
      timestamp: Date.now()
    }

    try {
      const allCands = JSON.parse(localStorage.getItem('smarthire_all_candidates') || '[]')
      localStorage.setItem('smarthire_all_candidates', JSON.stringify([newPipelineObj, ...allCands.filter(x => x.id !== cand.id)]))
    } catch (e) {}

    if (onCandidateImported) onCandidateImported(newPipelineObj)

    setToastMessage(`✓ ${cand.name} pushed to ${reqKey ? `Req #${reqKey} Pipeline` : 'ATS Requisition Pipeline'}!`)
    setTimeout(() => setToastMessage(null), 3000)
  }

  // Run Real-Time Live AI Match Scan + Automatic Cross-Requisition Scan (Suggests Best Open Reqs & 2-3 Req Comparison)
  const handleRunAiMatch = async (cand, customReqId = null) => {
    if (!cand) return
    const targetReq = customReqId || selectedJobId || activeRequisitions[0]?.id || ''
    const cleanTargetReq = String(targetReq).replace(/^J-/, '').replace(/^REQ-/, '').trim()
    setAiMatchCandidate(cand)
    setAiMatchTargetReqId(cleanTargetReq)
    setShowAiMatchModal(true)
    setIsAiMatching(true)
    setAiMatchResult(null)
    setIsLoadingMultiReq(true)

    try {
      // Ensure full resume text is available before running AI + multi-req scans
      let fullResumeText = resumeCache[cand.id] || cand.resumeText || ''
      if (!fullResumeText || fullResumeText.trim().length < 80) {
        try {
          const emailParam = cand.email && cand.email !== '—' ? `?email=${encodeURIComponent(cand.email)}` : ''
          const rRes = await fetch(`/api/candidates/${encodeURIComponent(cand.id)}/resume${emailParam}`)
          if (rRes.ok) {
            const rData = await rRes.json()
            if (rData?.success && rData.resumeText) {
              fullResumeText = rData.resumeText
              setResumeCache(prev => ({ ...prev, [cand.id]: fullResumeText }))
            }
          }
        } catch (_) {}
      }

      const matchedJob = activeRequisitions.find(j => String(j.id).replace(/^J-/, '') === cleanTargetReq) || currentJob || activeRequisitions[0]
      const cleanSkillsArr = (cand.skills || []).map(safeSkillLabel).filter(Boolean)
      const resumePayload = fullResumeText || cand.resumeSnippet || cand.summary || ''

      const [singleSettled, multiSettled] = await Promise.allSettled([
        fetch('/api/candidates/live-ai-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            candidateId: cand.id,
            candidateName: cand.name,
            candidateRole: cand.title || cleanSkillsArr[0] || 'Technical Specialist',
            candidateSkills: cleanSkillsArr,
            candidateExperience: cand.experience || '5+ Years',
            candidateLocation: cand.location || 'United States',
            candidateResumeText: resumePayload,
            reqId: matchedJob?.id || cleanTargetReq,
            jobTitle: matchedJob?.title || '',
            jobSkills: matchedJob?.skills || [],
            jobDescription: matchedJob?.fullDescription || matchedJob?.rawDescription || matchedJob?.description || ''
          })
        }).then(r => r.json()),
        fetch('/api/candidates/multi-req-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            candidateId: cand.id,
            candidateEmail: cand.email && cand.email !== '—' ? cand.email : '',
            candidateName: cand.name,
            candidateRole: cand.title || cleanSkillsArr[0] || 'Technical Specialist',
            candidateSkills: cleanSkillsArr,
            candidateExperience: cand.experience || '5+ Years',
            candidateLocation: cand.location || 'United States',
            candidateResumeText: resumePayload
          })
        }).then(r => r.json())
      ])

      const data = singleSettled.status === 'fulfilled' ? singleSettled.value : null
      const multiData = multiSettled.status === 'fulfilled' ? multiSettled.value : null

      if (multiData?.success && Array.isArray(multiData.matches)) {
        setMultiReqMatches(multiData.matches)
        setCompareReqIds(prev => {
          const validSet = new Set(multiData.matches.map(m => String(m.reqId)))
          const kept = prev.filter(id => validSet.has(String(id)))
          if (kept.length >= 2) return kept.slice(0, 3)
          return cleanTargetReq && validSet.has(cleanTargetReq) ? [cleanTargetReq] : (multiData.matches[0] ? [String(multiData.matches[0].reqId)] : [])
        })
      }
      setIsLoadingMultiReq(false)

      const raw = data?.matchResult || data?.match
      if (data?.success && raw) {
        const reqMatched = raw.matchingRequiredSkills || raw.matchingSkills || []
        const reqMissing = raw.missingRequiredSkills || raw.missingSkills || []
        const prefMatched = raw.matchingPreferredSkills || raw.preferredSkills || []
        setAiMatchResult({
          jobId: matchedJob?.id || cleanTargetReq,
          jobTitle: matchedJob?.title || raw.jobTitle || 'Target Requisition',
          score: raw.matchScore ?? raw.score ?? 75,
          verdict: raw.aiVerdict || raw.verdict || 'Match Evaluated',
          summary: raw.aiSummary || raw.summary || 'AI resume evaluation completed against the selected requisition.',
          source: (raw.model && raw.model.includes('SmartHire')) ? 'live_llm' : (raw.source || 'hybrid_rule_engine'),
          matchingSkills: reqMatched,
          missingSkills: reqMissing,
          preferredSkills: prefMatched,
          certificationMatch: raw.certificationMatch || null,
          strengths: raw.keyStrengths || raw.strengths || [],
          riskFactors: raw.riskFactors || [],
          screeningQuestions: raw.interviewQuestions || raw.screeningQuestions || [],
          dimensions: raw.dimensions || {
            titleMatch: {
              score: raw.titleMatchStatus === 'exact' ? 25 : (raw.titleMatchStatus === 'adjacent' ? 18 : 10),
              verdict: raw.titleMatchLabel || (raw.titleMatchStatus === 'exact' ? 'Aligned Role' : 'Adjacent Role')
            },
            requiredSkills: {
              matchedCount: reqMatched.length,
              totalCount: (reqMatched.length + reqMissing.length) || 5,
              score: Math.round((reqMatched.length / Math.max(1, reqMatched.length + reqMissing.length)) * 35) || 20
            },
            preferredSkills: {
              matching: prefMatched,
              score: Math.min(10, (prefMatched.length * 3) + 2)
            },
            location: {
              verdict: raw.stateMatchLabel || 'US Resident',
              candidateState: cand.location || 'US'
            },
            experience: {
              candidateYears: cand.experience || '5+ Years',
              verdict: raw.expMatchLabel || 'Verified Seniority'
            }
          }
        })
      } else {
        setToastMessage(data?.message || 'Could not complete AI Match scan.')
        setTimeout(() => setToastMessage(null), 3500)
      }
    } catch (err) {
      setToastMessage('AI Match error: ' + err.message)
      setTimeout(() => setToastMessage(null), 3500)
    } finally {
      setIsAiMatching(false)
      setIsLoadingMultiReq(false)
    }
  }

  const toggleCompareReqId = (reqId) => {
    const cleanId = String(reqId || '').replace(/^J-/, '').replace(/^REQ-/, '').trim()
    if (!cleanId) return
    setCompareReqIds(prev => {
      if (prev.includes(cleanId)) {
        return prev.filter(id => id !== cleanId)
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), cleanId]
      }
      return [...prev, cleanId]
    })
  }

  // Copy text helper
  const handleCopyText = (text, fieldName) => {
    if (!text || text === '—') return
    navigator.clipboard.writeText(text)
    setCopiedField(fieldName)
    setTimeout(() => setCopiedField(null), 2000)
  }

  // Load recruiter's full saved signature from backend email configuration
  useEffect(() => {
    if (!activeUserEmail) return
    let cancelled = false
    fetch(`/api/recruiter/email-config?email=${encodeURIComponent(activeUserEmail)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!cancelled && data && data.success && data.config) {
          if (data.config.signature !== undefined) setSavedSignature(String(data.config.signature || '').trim())
          if (data.config.displayName) setSavedDisplayName(String(data.config.displayName || '').trim())
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [activeUserEmail])

  // ─── 11. Shared Outreach Email Draft Builder + Single & Bulk Modal Openers ──
  const buildOutreachDraft = async ({ recipientName = 'Candidate', targetJob = currentJob }) => {
    const rawTitle = targetJob?.title || outreachCandidate?.title || 'Technical Specialist'
    const targetTitle = String(rawTitle).trim()
    // Prefer rawDescription when available so AST parses cleanly from original source without double overview blocks
    const rawSourceText = targetJob?.rawDescription || targetJob?.description || targetJob?.fullDescription || ''
    const ast = parseJobDescriptionToAST(rawSourceText, targetJob || {})

    // Fetch saved recruiter signature on demand if not yet loaded
    let effectiveSignature = savedSignature
    let effectiveDisplayName = savedDisplayName
    if (!effectiveSignature && activeUserEmail) {
      try {
        const sigRes = await fetch(`/api/recruiter/email-config?email=${encodeURIComponent(activeUserEmail)}`)
        if (sigRes.ok) {
          const sigData = await sigRes.json()
          if (sigData?.success && sigData?.config) {
            effectiveSignature = String(sigData.config.signature || '').trim()
            effectiveDisplayName = String(sigData.config.displayName || '').trim()
            if (effectiveSignature) setSavedSignature(effectiveSignature)
            if (effectiveDisplayName) setSavedDisplayName(effectiveDisplayName)
          }
        }
      } catch (_) {}
    }

    // Resolve clear work arrangement (Remote / Hybrid / Onsite) for Subject Line
    const rawModeText = `${targetJob?.workMode || ''} ${ast?.meta?.workMode || ''} ${rawSourceText}`.toLowerCase()
    let resolvedWorkMode = ast?.meta?.workMode || targetJob?.workMode || 'Onsite'
    if (/\bremote\b/i.test(targetJob?.workMode || '') || /\b100%\s*remote\b|\bfully\s*remote\b/i.test(rawModeText)) {
      resolvedWorkMode = 'Remote'
    } else if (/\bhybrid\b/i.test(rawModeText)) {
      resolvedWorkMode = 'Hybrid'
    } else if (/\bonsite\b|\bon-site\b|\bin-office\b|\bin\s*office\b/i.test(rawModeText)) {
      resolvedWorkMode = 'Onsite'
    } else if (['contract', 'full-time', 'c2c', 'w2'].includes(String(resolvedWorkMode).toLowerCase())) {
      resolvedWorkMode = 'Onsite'
    }

    const resolvedLocation = ast?.meta?.location || targetJob?.location || ''
    const escapeHtml = (str = '') => String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

    const scrub = (txt = '') => scrubConfidentialClientInfo(txt, targetJob || {})
    const scrubbedTitle = scrub(targetTitle)
    const hasModeInTitle = new RegExp(`\\b${resolvedWorkMode}\\b`, 'i').test(scrubbedTitle)
    const subject = `Immediate Opportunity: ${scrubbedTitle}${hasModeInTitle ? '' : ` (${resolvedWorkMode}${resolvedLocation ? ` - ${resolvedLocation}` : ''})`}`

    const durationVal = ast?.specifications?.find(s => /^duration$/i.test(s.label))?.value ||
      computeDurationLabel(ast?.meta?.startDate || targetJob?.startDate, ast?.meta?.endDate || targetJob?.endDate, targetJob?.duration)

    const boxRows = [
      { label: 'Position Title', value: scrubbedTitle },
      ...(durationVal ? [{ label: 'Duration', value: durationVal }] : []),
      ...(resolvedLocation ? [{ label: 'Location', value: resolvedLocation }] : []),
      ...(resolvedWorkMode ? [{ label: 'Work Mode', value: resolvedWorkMode }] : []),
      ...(ast?.meta?.interviewType ? [{ label: 'Interview Type', value: scrub(ast.meta.interviewType) }] : [])
    ]

    const isConfidentialLine = (line = '') =>
      /\b(?:submission\s*deadline|requisition\s*id|req\s*#|target\s*rate|bill\s*rate|pay\s*rate)\b|\$\s*\d+(?:\.\d{1,2})?\s*\/\s*hr/i.test(line)

    const safeResponsibilities = (ast.responsibilities || [])
      .map(r => scrub(r))
      .filter(r => r && r.length > 5 && !isConfidentialLine(r))

    const safeReqSkills = (ast.requiredSkills || [])
      .map(s => scrub(s))
      .filter(s => s && s.length > 2 && !isConfidentialLine(s))

    const safePrefSkills = (ast.preferredSkills || [])
      .map(s => scrub(s))
      .filter(s => s && s.length > 2 && !isConfidentialLine(s))

    const cleanSummaryText = scrub(
      String(ast.summary || '')
        .replace(/POSITION OVERVIEW[\s\S]*?(?=\n\n|$)/i, '')
        .trim()
    )

    const isEmailSubheadingLine = (line = '') => {
      const t = String(line || '').trim()
      if (t.length < 6 || t.length > 90) return false
      if (/^[A-Z][A-Z0-9\s/,&()\-]{5,}:?$/.test(t)) return true
      if (/^(?:knowledge,?\s*skills(?:\s+and\s+abilities)?(?:\s*\/\s*competencies)?|required\s+qualifications(?:\s*&\s*skills)?|preferred\s+qualifications(?:\s*&\s*skills)?|minimum\s+qualifications|desired\s+skills|duties\s*&\s*responsibilities|responsibilities)\s*:?$/i.test(t)) return true
      return false
    }

    const recName = effectiveDisplayName || String(currentUser?.name || '').trim() || 'Omkesh Manjute'
    const fallbackSignature = `Best regards,\n${recName}\n${activeUserEmail}`
    const finalSignatureText = effectiveSignature || fallbackSignature

    const formatSignatureHtml = (sigStr = '') => {
      const lines = String(sigStr || '').split(/\r?\n/)
      const hasSalutation = /^\s*(?:with\s*regards|best\s*regards|thanks|warm\s*regards|regards|sincerely)/i.test(lines[0] || '')
      const prefixLine = hasSalutation ? '' : '<div style="margin-bottom:4px; color:#334155;">Best regards,</div>'
      const bodyLines = lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim()
        if (!trimmed) return '<div style="height:6px;"></div>'
        let escaped = escapeHtml(trimmed)
          .replace(/(https?:\/\/[^\s<]+)/gi, '<a href="$1" style="color:#2563EB; text-decoration:none;">$1</a>')
          .replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '<a href="mailto:$1" style="color:#2563EB; text-decoration:none;">$1</a>')
        const isNameLine = (idx === 0 && !hasSalutation) || (idx <= 2 && hasSalutation && idx > 0)
        return `<div style="${isNameLine ? 'font-weight:700; color:#0F172A;' : 'color:#334155;'} line-height:1.55;">${escaped}</div>`
      }).join('')
      return `<div style="margin-top:18px; padding-top:12px; border-top:1px solid #E2E8F0; font-size:13px;">${prefixLine}${bodyLines}</div>`
    }

    const formatPlainList = (items = []) => items.map((item, idx) =>
      isEmailSubheadingLine(item) ? `${idx > 0 ? '\n' : ''}${item}` : `• ${item}`
    ).join('\n')

    const textSections = []
    if (boxRows.length > 0) {
      const boxLines = boxRows.map(r => `  • ${r.label}: ${r.value}`).join('\n')
      textSections.push(`+--------------------------------------------------+\n  POSITION SUMMARY\n${boxLines}\n+--------------------------------------------------+`)
    }
    if (cleanSummaryText) {
      textSections.push(`ABOUT THE ROLE\n${cleanSummaryText}`)
    }
    if (safeResponsibilities.length > 0) {
      textSections.push('KEY ROLES & RESPONSIBILITIES\n' + formatPlainList(safeResponsibilities))
    }
    if (safeReqSkills.length > 0) {
      textSections.push('REQUIRED QUALIFICATIONS & SKILLS\n' + formatPlainList(safeReqSkills))
    }
    if (safePrefSkills.length > 0) {
      textSections.push('PREFERRED QUALIFICATIONS\n' + formatPlainList(safePrefSkills))
    }

    const plainSignaturePrefix = /^\s*(?:with\s*regards|best\s*regards|thanks|warm\s*regards|regards|sincerely)/i.test(finalSignatureText)
      ? ''
      : 'Best regards,\n'

    const draftedBody = `Hi ${recipientName},

I hope this email finds you well.

I wanted to reach out regarding an immediate ${resolvedWorkMode} opening for a ${scrubbedTitle} role${resolvedLocation ? ` in ${resolvedLocation}` : ''} that aligns closely with your background.

${textSections.join('\n\n')}

If you are interested and available, please reply with your updated resume, best contact number, and availability for an interview.

Looking forward to hearing from you.

${plainSignaturePrefix}${finalSignatureText}`

    const formatEmailLineHtml = (rawStr = '') => {
      const esc = escapeHtml(rawStr.trim())
      const colonIdx = esc.indexOf(':')
      let withLabel = esc
      if (colonIdx > 1 && colonIdx <= 64 && !/^https?:/i.test(esc)) {
        withLabel = `<strong style="color:#0F172A;">${esc.slice(0, colonIdx + 1)}</strong>${esc.slice(colonIdx + 1)}`
      }
      return withLabel.replace(
        /(\b\d+\s*(?:\+|-\s*\d+)?\s*(?:years?|yrs?)\b|\b(?:SQL|MSSQL|MS SQL|MySQL|PostgreSQL|Oracle|NoSQL|Snowflake|\.NET\s*Core|\.NET|ASP\.NET|C#|Java\b|Python|JavaScript|TypeScript|React|Angular|Node\.js|AWS|Azure|GCP|Docker|Kubernetes|Terraform|CI\/CD|DevOps|JIRA|Agile|Scrum|PMBOK|PMO|BRD|FRD|RTM|UAT|SDLC|REST\s*APIs?|Microservices|SAML|SSO|IIS|Linux|Windows\s*Server|Power\s*BI|Tableau|SharePoint|ServiceNow|Salesforce|HIPAA|WCAG|HL7|Selenium|Postman)\b)/gi,
        '<strong style="color:#0F172A;">$1</strong>'
      )
    }

    const renderEmailBulletListHtml = (items = []) => {
      const liHtml = items.map((item, idx) => {
        if (isEmailSubheadingLine(item)) {
          return `<li style="list-style:none; margin-left:-20px; margin-top:${idx === 0 ? '4px' : '16px'}; margin-bottom:8px; font-size:12.5px; font-weight:700; color:#0F172A; text-transform:uppercase; letter-spacing:0.03em;">${escapeHtml(item)}</li>`
        }
        return `<li style="margin-bottom:8px; line-height:1.68;">${formatEmailLineHtml(item)}</li>`
      }).join('')
      return `<ul style="margin:0 0 14px 0; padding-left:20px;">${liHtml}</ul>`
    }

    const summaryParagraphsHtml = cleanSummaryText
      ? cleanSummaryText
          .replace(/\s+(?=(?:KNOWLEDGE,\s*SKILLS\s+AND\s+ABILITIES(?:\s*\/\s*COMPETENCIES)?|REQUIRED\s+QUALIFICATIONS(?:\s*&\s*SKILLS)?|PREFERRED\s+QUALIFICATIONS|CORE\s+RESPONSIBILITIES|PROJECT\s+OVERVIEW)\s*:?)/g, '\n\n')
          .split(/\n{1,2}/)
          .map(p => p.trim())
          .filter(Boolean)
          .map(p => {
            if (isEmailSubheadingLine(p)) {
              return `<div style="margin:14px 0 6px 0; font-size:12.5px; font-weight:700; color:#0F172A; text-transform:uppercase; letter-spacing:0.03em;">${escapeHtml(p)}</div>`
            }
            return `<p style="margin:0 0 10px 0; line-height:1.72; color:#334155;">${formatEmailLineHtml(p)}</p>`
          })
          .join('')
      : ''

    const summaryBoxHtml = boxRows.length > 0 ? `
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
          ${escapeHtml(row.label)}
        </td>
        <td style="padding:${idx === 0 ? '10px' : '6px'} 16px ${idx === boxRows.length - 1 ? '10px' : '6px'} 8px; font-size:13px; font-weight:700; color:#0F172A; vertical-align:top;${idx < boxRows.length - 1 ? ' border-bottom:1px solid #EEF2F7;' : ''}">
          ${row.label === 'Work Mode'
            ? `<span style="display:inline-block; background-color:#DBEAFE; color:#1D4ED8; padding:2px 8px; border-radius:4px; font-size:12px; font-weight:700;">${escapeHtml(row.value)}</span>`
            : escapeHtml(row.value)}
        </td>
      </tr>`).join('')}
    </tbody>
  </table>` : ''

    const headingStyle = 'font-size:13px; font-weight:700; color:#0F172A; margin:18px 0 8px 0; padding-bottom:4px; border-bottom:1px solid #E2E8F0; text-transform:uppercase; letter-spacing:0.04em;'

    const draftedHtml = `<div style="font-family:'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif; font-size:13.5px; line-height:1.7; color:#1E293B;">
  <p style="margin:0 0 10px 0;">Hi <strong>${escapeHtml(recipientName)}</strong>,</p>
  <p style="margin:0 0 10px 0;">I hope this email finds you well.</p>
  <p style="margin:0 0 12px 0;">I wanted to reach out regarding an immediate <strong>${escapeHtml(resolvedWorkMode)}</strong> opening for a <strong>${escapeHtml(scrubbedTitle)}</strong> role${resolvedLocation ? ` in <strong>${escapeHtml(resolvedLocation)}</strong>` : ''} that aligns closely with your background.</p>
  ${summaryBoxHtml}
  ${summaryParagraphsHtml ? `<div style="${headingStyle}">About the Role</div>${summaryParagraphsHtml}` : ''}
  ${safeResponsibilities.length > 0 ? `<div style="${headingStyle}">Key Roles &amp; Responsibilities</div>${renderEmailBulletListHtml(safeResponsibilities)}` : ''}
  ${safeReqSkills.length > 0 ? `<div style="${headingStyle}">Required Qualifications &amp; Skills</div>${renderEmailBulletListHtml(safeReqSkills)}` : ''}
  ${safePrefSkills.length > 0 ? `<div style="${headingStyle}">Preferred Qualifications</div>${renderEmailBulletListHtml(safePrefSkills)}` : ''}
  <p style="margin:16px 0 10px 0;">If you are interested and available, please reply with your <strong>updated resume</strong>, <strong>best contact number</strong>, and <strong>availability for an interview</strong>.</p>
  <p style="margin:0 0 10px 0;">Looking forward to hearing from you.</p>
  ${formatSignatureHtml(finalSignatureText)}
</div>`

    return { subject, draftedBody, draftedHtml }
  }

  const handleOpenEmailModal = async (cand, overrideJob = null) => {
    if (!cand) return
    const targetJob = overrideJob || currentJob || { title: cand.title || 'Technical Specialist' }
    setBulkOutreachRecipients([])
    setBulkSendProgress(null)
    setOutreachCandidate(cand)

    const { subject, draftedBody, draftedHtml } = await buildOutreachDraft({
      recipientName: cand.name,
      targetJob
    })
    setOutreachSubject(subject)
    setOutreachEmailBody(draftedBody)
    setOutreachEmailHtml(draftedHtml)
    setShowEmailModal(true)
    setTimeout(() => {
      if (emailEditorRef.current) {
        emailEditorRef.current.innerHTML = draftedHtml
      }
    }, 0)
  }

  const handleOpenBulkEmailModal = async (overrideList = null) => {
    const rawPool = Array.isArray(overrideList)
      ? overrideList
      : (selectedEmailableCandidates.length > 0 ? selectedEmailableCandidates : emailableDisplayCandidates)
    const recipients = rawPool.filter(c => isValidCandidateEmail(c?.email))
    if (recipients.length === 0) {
      setToastMessage('No candidates with valid email addresses selected.')
      setTimeout(() => setToastMessage(null), 2500)
      return
    }
    if (selectedEmailIds.size === 0) {
      setSelectedEmailIds(new Set(recipients.map(c => c.id)))
    }
    setBulkOutreachRecipients(recipients)
    setBulkSendProgress(null)
    bulkSendCancelRef.current = false
    setOutreachCandidate(recipients[0])

    const targetJob = currentJob || { title: recipients[0]?.title || 'Technical Specialist' }
    const { subject, draftedBody, draftedHtml } = await buildOutreachDraft({
      recipientName: '{{CANDIDATE_NAME}}',
      targetJob
    })
    setOutreachSubject(subject)
    setOutreachEmailBody(draftedBody)
    setOutreachEmailHtml(draftedHtml)
    setShowEmailModal(true)
    setTimeout(() => {
      if (emailEditorRef.current) {
        emailEditorRef.current.innerHTML = draftedHtml
      }
    }, 0)
  }

  // Send Direct Outreach Email Handler (Supports Both Single & Chunked Bulk Dispatch)
  const handleSendOutreachEmail = async () => {
    const latestText = emailEditorRef.current ? emailEditorRef.current.innerText : outreachEmailBody
    const latestHtml = emailEditorRef.current ? emailEditorRef.current.innerHTML : outreachEmailHtml
    if (!latestText && !latestHtml) return

    // Bulk multi-candidate dispatch in safe Yahoo chunks of 5 with gentle inter-chunk pacing
    if (bulkOutreachRecipients.length > 0) {
      const recipientsToSend = bulkOutreachRecipients.filter(r => isValidCandidateEmail(r?.email))
      if (recipientsToSend.length === 0) return

      setIsSendingEmail(true)
      bulkSendCancelRef.current = false
      const chunkSize = 5
      let totalSent = 0
      let totalFailed = 0
      let lastError = ''
      const channelCounts = {}
      setBulkSendProgress({ total: recipientsToSend.length, sent: 0, failed: 0, done: false, cancelled: false, channelCounts: {} })

      try {
        for (let i = 0; i < recipientsToSend.length; i += chunkSize) {
          if (bulkSendCancelRef.current) {
            setBulkSendProgress(prev => prev ? { ...prev, done: true, cancelled: true } : prev)
            break
          }
          if (i > 0) {
            await new Promise(resolve => setTimeout(resolve, 1800))
            if (bulkSendCancelRef.current) {
              setBulkSendProgress(prev => prev ? { ...prev, done: true, cancelled: true } : prev)
              break
            }
          }
          const chunk = recipientsToSend.slice(i, i + chunkSize).map(c => ({
            id: c.id,
            name: c.name || 'Candidate',
            email: String(c.email).trim()
          }))

          const res = await fetch('/api/recruiter/monster/send-bulk-outreach', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-recruiter-email': activeUserEmail
            },
            body: JSON.stringify({
              recipients: chunk,
              subject: outreachSubject,
              emailBody: latestText,
              emailHtml: latestHtml,
              fromEmail: activeUserEmail,
              deliveryChannel: 'personal'
            })
          })

          const data = await res.json().catch(() => ({}))
          const sentNow = Number(data?.sentCount || 0)
          const failedNow = Number(data?.failedCount || (sentNow === 0 ? chunk.length : 0))
          totalSent += sentNow
          totalFailed += failedNow
          if (!data?.success && data?.error) lastError = data.error
          if (data?.channelCounts && typeof data.channelCounts === 'object') {
            for (const [ch, cnt] of Object.entries(data.channelCounts)) {
              channelCounts[ch] = (channelCounts[ch] || 0) + Number(cnt || 0)
            }
          }

          if (Array.isArray(data?.deliveredIds) && data.deliveredIds.length > 0) {
            setEmailedCandidateIds(prev => {
              const next = new Set(prev)
              data.deliveredIds.forEach(id => next.add(id))
              try {
                localStorage.setItem('smarthire_sourcing_emailed_ids', JSON.stringify(Array.from(next).slice(-500)))
              } catch (_) {}
              return next
            })
          }

          setBulkSendProgress({
            total: recipientsToSend.length,
            sent: totalSent,
            failed: totalFailed,
            done: i + chunkSize >= recipientsToSend.length,
            cancelled: false,
            channelCounts: { ...channelCounts }
          })
        }

        if (!bulkSendCancelRef.current) {
          setBulkSendProgress({
            total: recipientsToSend.length,
            sent: totalSent,
            failed: totalFailed,
            done: true,
            cancelled: false,
            channelCounts: { ...channelCounts }
          })
          const channelSummary = Object.entries(channelCounts).map(([ch, n]) => `${n} via ${ch}`).join(', ')
          setToastMessage(
            totalSent > 0
              ? `Delivered ${totalSent}/${recipientsToSend.length} (${channelSummary || 'SMTP'})${totalFailed > 0 ? ` · ${totalFailed} failed` : ''}.`
              : (lastError || 'Bulk SMTP delivery failed. Check Settings -> Email Configuration.')
          )
          if (totalSent > 0 && totalFailed === 0) {
            setSelectedEmailIds(new Set())
          }
        } else {
          setToastMessage(`Bulk send stopped (${totalSent} delivered before cancel).`)
        }
      } catch (err) {
        setToastMessage('Server error during bulk email dispatch.')
      } finally {
        setIsSendingEmail(false)
        setTimeout(() => setToastMessage(null), 5000)
      }
      return
    }

    // Single candidate dispatch
    if (!outreachCandidate) return
    setIsSendingEmail(true)
    try {
      const res = await fetch('/api/recruiter/monster/send-outreach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-recruiter-email': activeUserEmail
        },
        body: JSON.stringify({
          toEmail: outreachCandidate.email,
          candidateName: outreachCandidate.name,
          subject: outreachSubject,
          emailBody: latestText,
          emailHtml: latestHtml,
          fromEmail: activeUserEmail
        })
      })

      const data = await res.json()
      if (data && data.success) {
        setEmailedCandidateIds(prev => new Set(prev).add(outreachCandidate.id))
        setToastMessage(data.message || `Outreach email delivered to ${outreachCandidate.name} (${outreachCandidate.email}).`)
        setShowEmailModal(false)
      } else {
        setToastMessage(data.error || 'SMTP delivery failed. Please use Copy Full Message.')
      }
    } catch (err) {
      setToastMessage('Server error sending email. You can copy the message to clipboard.')
    } finally {
      setIsSendingEmail(false)
      setTimeout(() => setToastMessage(null), 4000)
    }
  }

  // Render Source Badge helper (short, unobtrusive corporate tags)
  const renderSourceBadge = (sourceCategory, sourceLabel) => {
    let bg = '#F1F5F9'
    let color = '#475569'
    let border = '#CBD5E1'
    let displayLabel = 'ATS'

    if (sourceCategory === 'careers_portal' || sourceLabel?.includes('Job Site')) {
      bg = '#ECFDF5'
      color = '#047857'
      border = '#A7F3D0'
      displayLabel = 'Job Site'
    } else if (sourceCategory === 'mobile_app' || sourceLabel?.includes('Mobile')) {
      bg = '#EEF2FF'
      color = '#4338CA'
      border = '#C7D2FE'
      displayLabel = 'Mobile'
    } else if (sourceCategory === 'email_inbox' || sourceLabel?.includes('Email')) {
      bg = '#FFFBEB'
      color = '#B45309'
      border = '#FDE68A'
      displayLabel = 'Email'
    } else if (sourceCategory === 'monster_search' || sourceLabel?.includes('Monster')) {
      bg = '#F5F3FF'
      color = '#6D28D9'
      border = '#DDD6FE'
      displayLabel = 'Monster'
    } else if (sourceCategory === 'dice_search' || sourceLabel?.includes('Dice')) {
      bg = '#ECFEFF'
      color = '#0E7490'
      border = '#A5F3FC'
      displayLabel = 'Dice'
    } else if (sourceCategory === 'vendor_bench' || sourceLabel?.includes('Bench')) {
      bg = '#FFF7ED'
      color = '#C2410C'
      border = '#FED7AA'
      displayLabel = 'Bench'
    } else if (sourceCategory === 'manual_entry' || sourceLabel?.includes('Manual')) {
      displayLabel = 'Manual'
    }

    return (
      <span style={{
        fontSize: 9.5,
        fontWeight: 700,
        padding: '1.5px 6px',
        borderRadius: 3,
        backgroundColor: bg,
        color: color,
        border: `1px solid ${border}`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        letterSpacing: '0.02em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap'
      }}>
        {displayLabel}
      </span>
    )
  }

  // Active Resume Text for Selected Candidate
  const activeResumeContent = selectedCandidate
    ? (Object.prototype.hasOwnProperty.call(resumeCache, selectedCandidate.id)
        ? resumeCache[selectedCandidate.id]
        : (selectedCandidate.resumeText || ''))
    : ''
  const activeResumeMeta = selectedCandidate
    ? (resumeMetaCache[selectedCandidate.id] || {
        resumeFileUrl: selectedCandidate.resumeFileUrl || '',
        fileName: selectedCandidate.attachmentName || ''
      })
    : { resumeFileUrl: '', fileName: '' }
  const originalResumeViewUrl = (selectedCandidate && (activeResumeMeta.resumeFileUrl || activeResumeMeta.fileName))
    ? `/api/candidates/view-resume?file=${encodeURIComponent(activeResumeMeta.fileName || activeResumeMeta.resumeFileUrl)}&storageUrl=${encodeURIComponent(activeResumeMeta.resumeFileUrl || '')}&name=${encodeURIComponent(selectedCandidate.name || '')}&email=${encodeURIComponent(selectedCandidate.email && selectedCandidate.email !== '—' ? selectedCandidate.email : '')}`
    : ''

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 58px)',
      backgroundColor: '#FFFFFF',
      fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
      color: '#0F172A',
      overflow: 'hidden'
    }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: 70,
          right: 24,
          backgroundColor: '#0F172A',
          color: '#FFFFFF',
          padding: '10px 18px',
          borderRadius: 8,
          fontSize: 13,
          fontWeight: 600,
          boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── CLEAN COMPACT TOP BAR: REQUISITION PICKER & SINGLE-LINE BOOLEAN ── */}
      <div style={{
        backgroundColor: '#F8FAFC',
        borderBottom: '1px solid #E2E8F0',
        padding: '10px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        flexShrink: 0
      }}>
        {/* Row 1: Filter Toggle + Active Requisition Search/Select + View JD */}
        <div ref={reqDropdownRef} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setIsFilterCollapsed(prev => !prev)}
            style={{
              backgroundColor: isFilterCollapsed ? '#EFF6FF' : '#FFFFFF',
              color: isFilterCollapsed ? '#1D4ED8' : '#334155',
              border: `1px solid ${isFilterCollapsed ? '#93C5FD' : '#CBD5E1'}`,
              borderRadius: 6,
              padding: '6px 11px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap'
            }}
            title={isFilterCollapsed ? 'Show search filters' : 'Hide search filters'}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>{isFilterCollapsed ? 'Show Filters' : 'Filters'}</span>
          </button>

          <div style={{ position: 'relative', width: 185, minWidth: 150 }}>
            <div style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', display: 'flex', pointerEvents: 'none' }}>
              <IconSearch size={13} color="#94A3B8" />
            </div>
            <input
              type="text"
              value={reqSearchQuery}
              onFocus={() => setShowReqDropdown(true)}
              onChange={(e) => {
                setReqSearchQuery(e.target.value)
                setShowReqDropdown(true)
              }}
              placeholder="Filter Req # / Title"
              style={{
                width: '100%',
                padding: '6px 24px 6px 28px',
                borderRadius: 6,
                border: '1px solid #CBD5E1',
                fontSize: 12.5,
                backgroundColor: '#FFFFFF',
                outline: 'none',
                boxSizing: 'border-box',
                color: '#0F172A'
              }}
            />
            {reqSearchQuery && (
              <button
                type="button"
                onClick={() => setReqSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  fontSize: 11,
                  padding: 2
                }}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 260, position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowReqDropdown(prev => !prev)}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: 6,
                border: showReqDropdown ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 600,
                color: '#0F172A',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                textAlign: 'left'
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>
                {currentJob ? (() => {
                  const meta = extractReqTableFields(currentJob)
                  return (
                    <>
                      <span style={{ color: '#1D4ED8', fontWeight: 700 }}>#{currentJob.id}</span>
                      <span>— {currentJob.title}</span>
                      <span style={{ color: '#64748B', fontWeight: 500, fontSize: 11.5 }}>
                        ({meta.location} · {meta.workMode}{meta.deadline && meta.deadline !== 'Open' ? ` · Due ${meta.deadline}` : ''})
                      </span>
                    </>
                  )
                })() : (
                  <span>Select Active Requisition ({activeRequisitions.length})</span>
                )}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', borderRadius: 4, padding: '1px 6px' }}>
                  {filteredActiveRequisitions.length} Active
                </span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points={showReqDropdown ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
                </svg>
              </span>
            </button>

            {showReqDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  width: 'min(100%, 580px)',
                  minWidth: 460,
                  maxWidth: 'calc(100vw - 80px)',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: 6,
                  boxShadow: '0 14px 30px -8px rgba(15, 23, 42, 0.2)',
                  zIndex: 90,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                {/* Header Toolbar with Work Mode Filter Tabs */}
                <div style={{
                  padding: '5px 9px',
                  backgroundColor: '#F8FAFC',
                  borderBottom: '1px solid #E2E8F0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 6
                }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#0F172A' }}>
                    Active Requisitions ({filteredActiveRequisitions.length})
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {['all', 'Remote', 'Hybrid', 'Onsite'].map(mode => {
                      const active = reqModeFilter === mode
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setReqModeFilter(mode)}
                          style={{
                            padding: '2px 7px',
                            borderRadius: 4,
                            fontSize: 9.5,
                            fontWeight: 600,
                            border: active ? '1px solid #2563EB' : '1px solid #CBD5E1',
                            backgroundColor: active ? '#EFF6FF' : '#FFFFFF',
                            color: active ? '#1D4ED8' : '#475569',
                            cursor: 'pointer'
                          }}
                        >
                          {mode === 'all' ? 'All Modes' : mode}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Compact Excel-Style Structured Requisition Table */}
                <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: 10.5, textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#F1F5F9', position: 'sticky', top: 0, zIndex: 2 }}>
                        <th style={{ padding: '4px 6px', border: '1px solid #CBD5E1', fontSize: 9, fontWeight: 700, color: '#334155', textTransform: 'uppercase', width: 56 }}>Req #</th>
                        <th style={{ padding: '4px 6px', border: '1px solid #CBD5E1', fontSize: 9, fontWeight: 700, color: '#334155', textTransform: 'uppercase', width: 245 }}>Role / Position Title</th>
                        <th style={{ padding: '4px 6px', border: '1px solid #CBD5E1', fontSize: 9, fontWeight: 700, color: '#334155', textTransform: 'uppercase', width: 112 }}>Location</th>
                        <th style={{ padding: '4px 5px', border: '1px solid #CBD5E1', fontSize: 9, fontWeight: 700, color: '#334155', textTransform: 'uppercase', width: 58, textAlign: 'center' }}>Mode</th>
                        <th style={{ padding: '4px 6px', border: '1px solid #CBD5E1', fontSize: 9, fontWeight: 700, color: '#334155', textTransform: 'uppercase', width: 68 }}>Deadline</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const rows = filteredActiveRequisitions.filter(j => {
                          if (reqModeFilter === 'all') return true
                          return extractReqTableFields(j).workMode === reqModeFilter
                        })
                        if (rows.length === 0) {
                          return (
                            <tr>
                              <td colSpan={5} style={{ padding: '12px 8px', textAlign: 'center', color: '#64748B', border: '1px solid #CBD5E1', fontSize: 10.5 }}>
                                No active requisitions match your current search or mode filter.
                              </td>
                            </tr>
                          )
                        }
                        return rows.map((j, idx) => {
                          const meta = extractReqTableFields(j)
                          const isSelectedRow = String(j.id) === String(selectedJobId)
                          const modeStyle = meta.workMode === 'Remote'
                            ? { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' }
                            : meta.workMode === 'Hybrid'
                              ? { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' }
                              : { bg: '#FFF7ED', color: '#B45309', border: '#FDE68A' }
                          return (
                            <tr
                              key={j.id}
                              onClick={() => {
                                handleSelectRequisition(j)
                                setShowReqDropdown(false)
                              }}
                              style={{
                                backgroundColor: isSelectedRow ? '#EFF6FF' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'),
                                cursor: 'pointer'
                              }}
                              onMouseEnter={(e) => { if (!isSelectedRow) e.currentTarget.style.backgroundColor = '#F1F5F9' }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = isSelectedRow ? '#EFF6FF' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC') }}
                            >
                              <td style={{ padding: '4px 6px', border: '1px solid #CBD5E1', fontWeight: 700, color: '#1D4ED8', whiteSpace: 'nowrap', fontSize: 10 }}>
                                #{j.id}
                              </td>
                              <td style={{ padding: '4px 6px', border: '1px solid #CBD5E1', color: '#0F172A', overflow: 'hidden' }}>
                                <div style={{ fontWeight: isSelectedRow ? 700 : 600, fontSize: 10.5, lineHeight: 1.25 }}>{j.title}</div>
                                {j.client && (
                                  <div style={{ fontSize: 9, color: '#64748B', marginTop: 1, lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.client}</div>
                                )}
                              </td>
                              <td style={{ padding: '4px 6px', border: '1px solid #CBD5E1', color: '#334155', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 10 }}>
                                {meta.location}
                              </td>
                              <td style={{ padding: '4px 5px', border: '1px solid #CBD5E1', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                <span style={{
                                  display: 'inline-block',
                                  padding: '1px 5px',
                                  borderRadius: 3,
                                  fontSize: 9,
                                  fontWeight: 700,
                                  backgroundColor: modeStyle.bg,
                                  color: modeStyle.color,
                                  border: `1px solid ${modeStyle.border}`
                                }}>
                                  {meta.workMode}
                                </span>
                              </td>
                              <td style={{ padding: '4px 6px', border: '1px solid #CBD5E1', color: '#0F172A', fontWeight: 600, whiteSpace: 'nowrap', fontSize: 10 }}>
                                {meta.deadline}
                              </td>
                            </tr>
                          )
                        })
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setShowReqDropdown(false)
              setShowJdModal(true)
            }}
            disabled={!currentJob}
            style={{
              backgroundColor: showJdModal ? '#EFF6FF' : '#FFFFFF',
              color: '#1D4ED8',
              border: '1px solid #BFDBFE',
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              fontWeight: 600,
              cursor: currentJob ? 'pointer' : 'not-allowed',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap'
            }}
            title="View Complete Job Description"
          >
            <IconFileText size={13} color="#1D4ED8" />
            <span>View JD</span>
          </button>
        </div>

        {/* Row 2: Slim Single-Line Boolean Search Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: 6,
          padding: '4px 8px'
        }}>
          <button
            type="button"
            onClick={() => setUseBooleanFilter(prev => !prev)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 8px',
              borderRadius: 4,
              border: `1px solid ${useBooleanFilter && activeBooleanQuery.trim() ? '#A7F3D0' : '#E2E8F0'}`,
              backgroundColor: useBooleanFilter && activeBooleanQuery.trim() ? '#ECFDF5' : '#F8FAFC',
              color: useBooleanFilter && activeBooleanQuery.trim() ? '#047857' : '#64748B',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
            title="Toggle live Boolean filtering"
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: useBooleanFilter && activeBooleanQuery.trim() ? '#10B981' : '#94A3B8' }} />
            <span>Boolean</span>
          </button>

          <input
            type="text"
            value={activeBooleanQuery}
            onChange={(e) => setActiveBooleanQuery(e.target.value)}
            placeholder='Boolean query, e.g. ("Java" OR "Spring") AND "AWS"'
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: 12,
              fontWeight: 500,
              color: '#0F172A',
              backgroundColor: 'transparent',
              padding: '4px 2px'
            }}
          />

          {activeBooleanVariants.length > 0 && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
              {activeBooleanVariants.map((v, idx) => {
                const isSelected = selectedVariantId === v.id
                const label = v.shortLabel || `V${idx + 1}`
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSwitchVariant(v)}
                    style={{
                      backgroundColor: isSelected ? '#EFF6FF' : '#F8FAFC',
                      color: isSelected ? '#1D4ED8' : '#64748B',
                      border: `1px solid ${isSelected ? '#93C5FD' : '#E2E8F0'}`,
                      borderRadius: 4,
                      padding: '2px 7px',
                      fontSize: 11,
                      fontWeight: isSelected ? 700 : 500,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                    title={`${v.name || label}: ${v.query}`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          )}

          {activeBooleanQuery && (
            <button
              type="button"
              onClick={() => setActiveBooleanQuery('')}
              style={{
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                padding: '2px 5px',
                whiteSpace: 'nowrap'
              }}
              title="Clear Boolean query"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={handleResetBooleanFromJob}
            style={{
              background: 'none',
              border: 'none',
              color: '#2563EB',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              padding: '2px 5px',
              whiteSpace: 'nowrap'
            }}
            title="Reset Boolean query from requisition"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={handleCopyBoolean}
            disabled={!activeBooleanQuery}
            style={{
              backgroundColor: copiedQueryFeedback ? '#ECFDF5' : '#F8FAFC',
              color: copiedQueryFeedback ? '#047857' : '#334155',
              border: `1px solid ${copiedQueryFeedback ? '#A7F3D0' : '#CBD5E1'}`,
              borderRadius: 4,
              padding: '4px 9px',
              fontSize: 11,
              fontWeight: 600,
              cursor: activeBooleanQuery ? 'pointer' : 'not-allowed',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
            title="Copy Boolean string"
          >
            {copiedQueryFeedback ? <IconCheck size={12} color="#047857" /> : <IconCopy size={12} />}
            <span>{copiedQueryFeedback ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* ─── CLEAN 3-COLUMN SOURCING WORKSPACE (NO RIGHT-EDGE CLIPPING) ─── */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden' }}>

        {/* ─── COLUMN 1: STREAMLINED FILTER SIDEBAR (235px) ───────────────── */}
        {!isFilterCollapsed && (
          <div style={{
            width: 235,
            minWidth: 225,
            flexShrink: 0,
            borderRight: '1px solid #E2E8F0',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            padding: '12px 14px 20px 14px',
            boxSizing: 'border-box',
            gap: 12
          }}>
            {/* Job Title + Mode */}
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 5 }}>
                Job Title
              </label>
              <div style={{ position: 'relative', marginBottom: 6 }}>
                <input
                  type="text"
                  value={filterTitle}
                  onChange={(e) => setFilterTitle(e.target.value)}
                  placeholder="e.g. .NET Developer"
                  style={{
                    width: '100%',
                    padding: '6px 24px 6px 8px',
                    borderRadius: 5,
                    border: '1px solid #CBD5E1',
                    fontSize: 12,
                    boxSizing: 'border-box',
                    outline: 'none',
                    color: '#0F172A'
                  }}
                />
                {filterTitle && (
                  <button
                    type="button"
                    onClick={() => setFilterTitle('')}
                    style={{ position: 'absolute', right: 6, top: 6, background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', fontSize: 11 }}
                  >
                    ✕
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 3 }}>
                {[
                  { id: 'any', label: 'Any' },
                  { id: 'current', label: 'Current' },
                  { id: 'exact', label: 'Exact' }
                ].map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setFilterTitleMatchMode(m.id)}
                    style={{
                      flex: 1,
                      padding: '3px 2px',
                      fontSize: 11,
                      fontWeight: filterTitleMatchMode === m.id ? 700 : 500,
                      color: filterTitleMatchMode === m.id ? '#1D4ED8' : '#64748B',
                      backgroundColor: filterTitleMatchMode === m.id ? '#EFF6FF' : '#F8FAFC',
                      border: `1px solid ${filterTitleMatchMode === m.id ? '#93C5FD' : '#E2E8F0'}`,
                      borderRadius: 4,
                      cursor: 'pointer'
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Skills */}
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 5 }}>
                Skills / Keywords
              </label>
              <input
                type="text"
                value={filterSkills}
                onChange={(e) => setFilterSkills(e.target.value)}
                placeholder="e.g. C#, SQL, Azure"
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 5,
                  border: '1px solid #CBD5E1',
                  fontSize: 12,
                  boxSizing: 'border-box',
                  outline: 'none',
                  color: '#0F172A'
                }}
              />
            </div>

            {/* Location with Live US City & State Autocomplete */}
            <div style={{ position: 'relative' }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 5 }}>
                Location
              </label>
              <div style={{ position: 'relative', marginBottom: 6 }}>
                <input
                  type="text"
                  value={filterLocation}
                  onFocus={() => setShowLocationSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowLocationSuggestions(false), 160)}
                  onChange={(e) => {
                    setFilterLocation(e.target.value)
                    setShowLocationSuggestions(true)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setShowLocationSuggestions(false)
                    } else if (e.key === 'Enter' && showLocationSuggestions && locationSuggestions.length > 0) {
                      e.preventDefault()
                      setFilterLocation(locationSuggestions[0].value)
                      setShowLocationSuggestions(false)
                    }
                  }}
                  placeholder="City, State or Remote (e.g. NC, Raleigh)"
                  autoComplete="off"
                  style={{
                    width: '100%',
                    padding: filterLocation ? '6px 24px 6px 8px' : '6px 8px',
                    borderRadius: 5,
                    border: '1px solid #CBD5E1',
                    fontSize: 12,
                    boxSizing: 'border-box',
                    outline: 'none',
                    color: '#0F172A'
                  }}
                />
                {filterLocation && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilterLocation('')
                      setShowLocationSuggestions(false)
                    }}
                    title="Clear location filter"
                    style={{
                      position: 'absolute',
                      right: 6,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      border: 'none',
                      background: 'transparent',
                      color: '#94A3B8',
                      cursor: 'pointer',
                      fontSize: 13,
                      lineHeight: 1,
                      padding: 2
                    }}
                  >
                    ✕
                  </button>
                )}

                {showLocationSuggestions && locationSuggestions.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: '100%',
                      marginTop: 3,
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: 6,
                      boxShadow: '0 10px 24px -6px rgba(15, 23, 42, 0.16)',
                      zIndex: 60,
                      maxHeight: 220,
                      overflowY: 'auto'
                    }}
                  >
                    <div style={{ padding: '5px 9px', fontSize: 10.5, fontWeight: 700, color: '#64748B', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      US States &amp; Cities Suggestions
                    </div>
                    {locationSuggestions.map(item => (
                      <button
                        key={`${item.kind}-${item.label}`}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          setFilterLocation(item.value)
                          setShowLocationSuggestions(false)
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '6px 10px',
                          border: 'none',
                          borderBottom: '1px solid #F1F5F9',
                          backgroundColor: '#FFFFFF',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                          fontSize: 12,
                          color: '#0F172A'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EFF6FF' }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF' }}
                      >
                        <span style={{ fontWeight: item.kind === 'State' ? 700 : 500 }}>{item.label}</span>
                        <span style={{ fontSize: 10, fontWeight: 600, color: '#64748B', backgroundColor: '#F1F5F9', padding: '1px 5px', borderRadius: 4 }}>
                          {item.kind}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {parsedFilterLocation.city && parsedFilterLocation.stateAbbr && (
                <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                  <button
                    type="button"
                    onClick={() => setFilterStateWide(false)}
                    style={{
                      flex: 1,
                      padding: '3px 6px',
                      fontSize: 10.5,
                      fontWeight: !filterStateWide ? 700 : 500,
                      color: !filterStateWide ? '#1D4ED8' : '#64748B',
                      backgroundColor: !filterStateWide ? '#EFF6FF' : '#F8FAFC',
                      border: `1px solid ${!filterStateWide ? '#93C5FD' : '#E2E8F0'}`,
                      borderRadius: 4,
                      cursor: 'pointer'
                    }}
                  >
                    City Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStateWide(true)}
                    style={{
                      flex: 1,
                      padding: '3px 6px',
                      fontSize: 10.5,
                      fontWeight: filterStateWide ? 700 : 500,
                      color: filterStateWide ? '#1D4ED8' : '#64748B',
                      backgroundColor: filterStateWide ? '#EFF6FF' : '#F8FAFC',
                      border: `1px solid ${filterStateWide ? '#93C5FD' : '#E2E8F0'}`,
                      borderRadius: 4,
                      cursor: 'pointer'
                    }}
                  >
                    Entire State ({parsedFilterLocation.stateAbbr.toUpperCase()})
                  </button>
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#334155', fontWeight: filterRelocation ? 600 : 400, cursor: 'pointer', marginBottom: 6 }}>
                <input
                  type="checkbox"
                  checked={filterRelocation}
                  onChange={(e) => setFilterRelocation(e.target.checked)}
                  style={{ accentColor: '#2563EB', cursor: 'pointer' }}
                />
                <span>Include Open to Relocation</span>
              </label>

              {/* Quick 1-Click State + Relocation Presets from Active Requisition */}
              {(currentJobStateInfo.stateAbbr || parsedFilterLocation.stateAbbr) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {(() => {
                    const targetAbbr = (parsedFilterLocation.stateAbbr || currentJobStateInfo.stateAbbr || '').toUpperCase()
                    const targetDisplay = US_LOCATION_SUGGESTIONS.find(
                      item => item.kind === 'State' && item.abbr.toLowerCase() === targetAbbr.toLowerCase()
                    )?.value || currentJobStateInfo.stateDisplay
                    const isStateOnlyActive = filterLocation === targetDisplay && !filterRelocation
                    const isStatePlusRelocActive = filterLocation === targetDisplay && filterRelocation
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setFilterLocation(targetDisplay)
                            setFilterStateWide(true)
                            setFilterRelocation(false)
                          }}
                          style={{
                            padding: '3px 7px',
                            borderRadius: 4,
                            fontSize: 10.5,
                            fontWeight: isStateOnlyActive ? 700 : 600,
                            border: `1px solid ${isStateOnlyActive ? '#2563EB' : '#CBD5E1'}`,
                            backgroundColor: isStateOnlyActive ? '#EFF6FF' : '#F8FAFC',
                            color: isStateOnlyActive ? '#1D4ED8' : '#334155',
                            cursor: 'pointer'
                          }}
                          title={`Search all of ${targetDisplay}`}
                        >
                          State: {targetAbbr}
                        </button>
                        <button
                          type="button"
                          onClick={handleApplyStateAndRelocation}
                          style={{
                            padding: '3px 7px',
                            borderRadius: 4,
                            fontSize: 10.5,
                            fontWeight: isStatePlusRelocActive ? 700 : 600,
                            border: `1px solid ${isStatePlusRelocActive ? '#2563EB' : '#BFDBFE'}`,
                            backgroundColor: isStatePlusRelocActive ? '#2563EB' : '#EFF6FF',
                            color: isStatePlusRelocActive ? '#FFFFFF' : '#1D4ED8',
                            cursor: 'pointer'
                          }}
                          title={`Show ${targetAbbr} in-state candidates first, plus Open to Relocation & Remote US`}
                        >
                          {targetAbbr} + Relocation
                        </button>
                      </>
                    )
                  })()}
                </div>
              )}
            </div>

            {/* Experience Level */}
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 5 }}>
                Experience
              </label>
              <select
                value={filterExpRange}
                onChange={(e) => setFilterExpRange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 5,
                  border: '1px solid #CBD5E1',
                  fontSize: 12,
                  boxSizing: 'border-box',
                  backgroundColor: '#FFFFFF',
                  color: '#334155'
                }}
              >
                <option value="all">Any Experience</option>
                <option value="1-3">1 – 3 Years</option>
                <option value="4-7">4 – 7 Years</option>
                <option value="8-10">8 – 10 Years</option>
                <option value="11+">11+ Years</option>
              </select>
            </div>

            {/* Source Channel Dropdown (replaces 7-line radio stack) */}
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 5 }}>
                Source
              </label>
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 5,
                  border: '1px solid #CBD5E1',
                  fontSize: 12,
                  boxSizing: 'border-box',
                  backgroundColor: '#FFFFFF',
                  color: '#334155'
                }}
              >
                <option value="all">All Database Sources</option>
                <option value="careers_portal">Job Site Applications</option>
                <option value="email_inbox">Inbound Email</option>
                <option value="monster_search">Monster &amp; Dice Sourced</option>
                <option value="vendor_bench">Vendor Bench Hotlists</option>
                <option value="manual_entry">Manual Entries</option>
              </select>
            </div>

            {/* Work Authorization / Visa */}
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 5 }}>
                Work Authorization
              </label>
              <select
                value={filterVisa}
                onChange={(e) => setFilterVisa(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: 5,
                  border: '1px solid #CBD5E1',
                  fontSize: 12,
                  boxSizing: 'border-box',
                  backgroundColor: '#FFFFFF',
                  color: '#334155'
                }}
              >
                <option value="all">Any Visa Status</option>
                <option value="US Citizen">US Citizen</option>
                <option value="Green Card">Green Card</option>
                <option value="H-1B">H-1B</option>
                <option value="OPT/CPT">OPT / STEM OPT</option>
                <option value="TN Visa">TN Visa</option>
                <option value="EAD">EAD</option>
              </select>
            </div>

            {/* Optional Advanced Filters Disclosure */}
            <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: 8 }}>
              <button
                type="button"
                onClick={() => setShowMoreFilters(prev => !prev)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#2563EB',
                  cursor: 'pointer'
                }}
              >
                {showMoreFilters ? 'Hide Advanced Filters −' : 'More Filters (Must / Exclude / Rate) +'}
              </button>

              {showMoreFilters && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 3 }}>
                      Must-Have Skills (AND)
                    </label>
                    <input
                      type="text"
                      value={filterMustSkills}
                      onChange={(e) => setFilterMustSkills(e.target.value)}
                      placeholder="e.g. .NET Core, Azure"
                      style={{ width: '100%', padding: '5px 8px', borderRadius: 4, border: '1px solid #CBD5E1', fontSize: 11.5, boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 3 }}>
                      Exclude Titles
                    </label>
                    <input
                      type="text"
                      value={filterExcludeTitles}
                      onChange={(e) => setFilterExcludeTitles(e.target.value)}
                      placeholder="e.g. Intern, Junior"
                      style={{ width: '100%', padding: '5px 8px', borderRadius: 4, border: '1px solid #CBD5E1', fontSize: 11.5, boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 3 }}>
                      Exclude Keywords
                    </label>
                    <input
                      type="text"
                      value={filterExcludeSkills}
                      onChange={(e) => setFilterExcludeSkills(e.target.value)}
                      placeholder="e.g. PHP, ColdFusion"
                      style={{ width: '100%', padding: '5px 8px', borderRadius: 4, border: '1px solid #CBD5E1', fontSize: 11.5, boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 3 }}>
                      Max Rate ($/hr)
                    </label>
                    <input
                      type="text"
                      value={filterMaxRate}
                      onChange={(e) => setFilterMaxRate(e.target.value)}
                      placeholder="e.g. 85"
                      style={{ width: '100%', padding: '5px 8px', borderRadius: 4, border: '1px solid #CBD5E1', fontSize: 11.5, boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Reset & Apply */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
              <button
                type="button"
                onClick={() => {
                  setFilterTitle('')
                  setFilterTitleMatchMode('any')
                  setFilterExcludeTitles('')
                  setFilterSkills('')
                  setFilterMustSkills('')
                  setFilterExcludeSkills('')
                  setFilterExpRange('all')
                  setFilterLocation('')
                  setFilterStateWide(false)
                  setFilterRelocation(false)
                  setFilterSource('all')
                  setFilterVisa('all')
                  setFilterMaxRate('')
                  setActiveBooleanQuery('')
                  handleTriggerSearch()
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748B',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '4px 0'
                }}
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={handleTriggerSearch}
                style={{
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 6,
                  padding: '6px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {isSearchingLive ? 'Searching...' : 'Apply'}
              </button>
            </div>
          </div>
        )}

        {/* ─── COLUMN 2: CLEAN CANDIDATE MATCHES LIST (305px) ─────────────── */}
        <div style={{
          width: 305,
          minWidth: 285,
          flexShrink: 0,
          borderRight: '1px solid #E2E8F0',
          backgroundColor: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {/* Tabs: Matches | Favorites | Skipped */}
          <div style={{
            display: 'flex',
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#FFFFFF',
            padding: '0 10px',
            flexShrink: 0
          }}>
            <button
              onClick={() => setActiveTab('matches')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'matches' ? '2px solid #2563EB' : '2px solid transparent',
                padding: '10px 10px',
                fontSize: 12.5,
                fontWeight: activeTab === 'matches' ? 700 : 500,
                color: activeTab === 'matches' ? '#2563EB' : '#64748B',
                cursor: 'pointer'
              }}
            >
              Matches ({displayCandidates.length})
            </button>
            <button
              onClick={() => setActiveTab('favorites')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'favorites' ? '2px solid #2563EB' : '2px solid transparent',
                padding: '10px 10px',
                fontSize: 12.5,
                fontWeight: activeTab === 'favorites' ? 700 : 500,
                color: activeTab === 'favorites' ? '#2563EB' : '#64748B',
                cursor: 'pointer'
              }}
            >
              Favorites ({favoriteIds.size})
            </button>
            <button
              onClick={() => setActiveTab('skipped')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'skipped' ? '2px solid #2563EB' : '2px solid transparent',
                padding: '10px 10px',
                fontSize: 12.5,
                fontWeight: activeTab === 'skipped' ? 700 : 500,
                color: activeTab === 'skipped' ? '#2563EB' : '#64748B',
                cursor: 'pointer'
              }}
            >
              Skipped ({skippedIds.size})
            </button>
          </div>

          {/* Compact Multi-Select & 1-Click Bulk Email Bar */}
          {displayCandidates.length > 0 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              padding: '6px 10px',
              backgroundColor: selectedEmailableCandidates.length > 0 ? '#EFF6FF' : '#F8FAFC',
              borderBottom: '1px solid #E2E8F0',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: '#334155', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <input
                    type="checkbox"
                    checked={allEmailableSelected}
                    disabled={emailableDisplayCandidates.length === 0}
                    onChange={toggleSelectAllEmailable}
                    style={{ width: 13, height: 13, accentColor: '#2563EB', cursor: 'pointer', margin: 0 }}
                    title="Select or deselect all candidates with email"
                  />
                  <span>
                    {selectedEmailableCandidates.length > 0
                      ? `${selectedEmailableCandidates.length} Selected`
                      : `Select All (${emailableDisplayCandidates.length})`}
                  </span>
                </label>
                {selectedEmailIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedEmailIds(new Set())}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: '#64748B',
                      cursor: 'pointer'
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={emailableDisplayCandidates.length === 0}
                onClick={() => handleOpenBulkEmailModal()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 9px',
                  borderRadius: 5,
                  border: 'none',
                  backgroundColor: selectedEmailableCandidates.length > 0 ? '#0F766E' : '#2563EB',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: emailableDisplayCandidates.length > 0 ? 'pointer' : 'not-allowed',
                  opacity: emailableDisplayCandidates.length > 0 ? 1 : 0.5,
                  whiteSpace: 'nowrap',
                  flexShrink: 0
                }}
                title={selectedEmailableCandidates.length > 0
                  ? `Send personalized email to ${selectedEmailableCandidates.length} selected candidates`
                  : `1-click email all ${emailableDisplayCandidates.length} matching candidates`}
              >
                <IconMail size={11} color="#FFFFFF" />
                <span>
                  {selectedEmailableCandidates.length > 0
                    ? `Email (${selectedEmailableCandidates.length})`
                    : `Email All (${emailableDisplayCandidates.length})`}
                </span>
              </button>
            </div>
          )}

          {/* Low / Narrow Results Quick Expansion Strip */}
          {displayCandidates.length > 0 && displayCandidates.length < 5 && (
            <div style={{ padding: '7px 10px', backgroundColor: '#EFF6FF', borderBottom: '1px solid #DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#1E40AF' }}>
                Only {displayCandidates.length} match{displayCandidates.length === 1 ? '' : 'es'} — expand reach:
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                {activeBooleanVariants[0] && selectedVariantId !== activeBooleanVariants[0].id && (
                  <button
                    type="button"
                    onClick={() => handleSwitchVariant(activeBooleanVariants[0])}
                    style={{ padding: '2px 7px', fontSize: 10.5, fontWeight: 700, borderRadius: 4, border: '1px solid #93C5FD', backgroundColor: '#FFFFFF', color: '#1D4ED8', cursor: 'pointer' }}
                  >
                    Broad Boolean
                  </button>
                )}
                {(currentJobStateInfo.stateAbbr || parsedFilterLocation.stateAbbr) && !filterRelocation && (
                  <button
                    type="button"
                    onClick={handleApplyStateAndRelocation}
                    style={{ padding: '2px 7px', fontSize: 10.5, fontWeight: 700, borderRadius: 4, border: '1px solid #93C5FD', backgroundColor: '#FFFFFF', color: '#1D4ED8', cursor: 'pointer' }}
                  >
                    Try State + Reloc
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Candidates Scrollable List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '10px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {displayCandidates.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 16px', color: '#64748B' }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A', marginBottom: 4 }}>No exact matches found</div>
                <div style={{ fontSize: 12, marginBottom: 12 }}>Try Broad Boolean, expand to State + Relocation, or adjust sidebar filters.</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                  {activeBooleanVariants[0] && selectedVariantId !== activeBooleanVariants[0].id && (
                    <button
                      type="button"
                      onClick={() => handleSwitchVariant(activeBooleanVariants[0])}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 5,
                        border: '1px solid #BFDBFE',
                        backgroundColor: '#EFF6FF',
                        color: '#1D4ED8',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Switch to Broad Boolean
                    </button>
                  )}
                  {(currentJobStateInfo.stateAbbr || parsedFilterLocation.stateAbbr) && (!filterRelocation || !filterStateWide) && (
                    <button
                      type="button"
                      onClick={handleApplyStateAndRelocation}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 5,
                        border: '1px solid #BFDBFE',
                        backgroundColor: '#EFF6FF',
                        color: '#1D4ED8',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Try State + Relocation
                    </button>
                  )}
                  {filterLocation.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterLocation('')
                        setFilterStateWide(false)
                      }}
                      style={{
                        padding: '5px 11px',
                        borderRadius: 5,
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        color: '#334155',
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Clear Location Filter
                    </button>
                  )}
                  {useBooleanFilter && activeBooleanQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setUseBooleanFilter(false)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 5,
                        border: '1px solid #BFDBFE',
                        backgroundColor: '#EFF6FF',
                        color: '#1D4ED8',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Turn Off Boolean Filter ({sidebarFilteredPool.length} candidates in pool)
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {displayCandidates.slice(0, visibleCount).map((cand) => {
                  const isSelected = String(selectedCandidate?.id) === String(cand.id)
                  const isCheckedForEmail = selectedEmailIds.has(cand.id)
                  const hasEmail = isValidCandidateEmail(cand.email)
                  const isAlreadyEmailed = emailedCandidateIds.has(cand.id)
                  const isFav = favoriteIds.has(cand.id)

                  return (
                    <div
                      key={cand.id}
                      onClick={() => handleSelectCandidate(cand)}
                      style={{
                        backgroundColor: isSelected ? '#EFF6FF' : (isCheckedForEmail ? '#F0FDFA' : '#FFFFFF'),
                        borderRadius: 6,
                        border: isSelected ? '1.5px solid #2563EB' : (isCheckedForEmail ? '1px solid #5EEAD4' : '1px solid #E2E8F0'),
                        padding: '10px 12px',
                        cursor: 'pointer',
                        transition: 'border-color 0.15s ease',
                        minWidth: 0
                      }}
                    >
                      {/* Row 1: Small Select Checkbox + Name + Match % + Star */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 3 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                          <input
                            type="checkbox"
                            checked={isCheckedForEmail}
                            disabled={!hasEmail}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => toggleCandidateSelect(cand.id, e)}
                            style={{
                              width: 13,
                              height: 13,
                              accentColor: '#0F766E',
                              cursor: hasEmail ? 'pointer' : 'not-allowed',
                              flexShrink: 0,
                              margin: 0
                            }}
                            title={hasEmail ? 'Select candidate for bulk email' : 'No valid email address'}
                          />
                          <span style={{
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: isSelected ? '#1D4ED8' : '#0F172A',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            minWidth: 0
                          }} title={cand.name}>
                            {cand.name}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                          <span style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: cand.matchScore >= 80 ? '#15803D' : '#B45309',
                            backgroundColor: cand.matchScore >= 80 ? '#DCFCE7' : '#FEF3C7',
                            padding: '1px 6px',
                            borderRadius: 4
                          }}>
                            {cand.matchScore}%
                          </span>
                          <button
                            type="button"
                            onClick={(e) => toggleFavorite(cand.id, e)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex' }}
                            title="Add to Favorites"
                          >
                            <IconStar filled={isFav} size={13} color={isFav ? '#F59E0B' : '#94A3B8'} />
                          </button>
                        </div>
                      </div>

                      {/* Row 2: Role & Location */}
                      <div style={{
                        fontSize: 12,
                        color: '#475569',
                        marginBottom: 6,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }} title={`${cand.title} · ${cand.location}`}>
                        <span style={{ fontWeight: 600, color: '#334155' }}>{cand.title}</span>
                        {cand.location ? ` · ${cand.location}` : ''}
                      </div>

                      {/* Row 3: Compact Source + Emailed Badge + Location Tier Pill + Top 2 Skills */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                        {renderSourceBadge(cand.sourceCategory, cand.source)}
                        {isAlreadyEmailed && (
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: '1.5px 5.5px',
                              borderRadius: 3,
                              backgroundColor: '#ECFDF5',
                              color: '#047857',
                              border: '1px solid #A7F3D0',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            Emailed
                          </span>
                        )}
                        {cand._locationBadge && (
                          <span
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: '1.5px 5.5px',
                              borderRadius: 3,
                              backgroundColor: (cand._locationTier === 'local' || cand._locationTier === 'state')
                                ? '#ECFDF5'
                                : (cand._locationTier === 'relocation' ? '#EFF6FF' : '#F1F5F9'),
                              color: (cand._locationTier === 'local' || cand._locationTier === 'state')
                                ? '#047857'
                                : (cand._locationTier === 'relocation' ? '#1D4ED8' : '#475569'),
                              border: `1px solid ${(cand._locationTier === 'local' || cand._locationTier === 'state')
                                ? '#A7F3D0'
                                : (cand._locationTier === 'relocation' ? '#BFDBFE' : '#CBD5E1')}`,
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {cand._locationBadge}
                          </span>
                        )}
                        {cand.skills && cand.skills.slice(0, 2).map((s, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: 10,
                              backgroundColor: '#F1F5F9',
                              color: '#475569',
                              padding: '1px 6px',
                              borderRadius: 3,
                              maxWidth: 110,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {safeSkillLabel(s)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )
                })}

                {displayCandidates.length > visibleCount && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(prev => prev + 30)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      backgroundColor: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#1D4ED8',
                      cursor: 'pointer',
                      marginTop: 2,
                      marginBottom: 8
                    }}
                  >
                    Load More ({displayCandidates.length - visibleCount} remaining)
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* ─── COLUMN 3: SPACIOUS RIGHT DETAIL PANE (NEVER CLIPS) ──────────── */}
        <div style={{
          flex: 1,
          minWidth: 0,
          backgroundColor: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          overflowX: 'hidden'
        }}>
          {selectedCandidate ? (
            <div style={{ minWidth: 0 }}>
              {/* Candidate Top Header Bar */}
              <div style={{
                padding: '14px 20px',
                borderBottom: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10
              }}>
                <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A', wordBreak: 'break-word' }}>
                      {selectedCandidate.name}
                    </h2>
                    {renderSourceBadge(selectedCandidate.sourceCategory, selectedCandidate.source)}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: '#334155', marginBottom: 2 }}>
                    {selectedCandidate.title}{selectedCandidate.company ? ` · ${selectedCandidate.company}` : ''}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748B' }}>
                    {selectedCandidate.location}
                  </div>
                </div>

                {/* Action Buttons */}
                <style>{`
                  .sm-ai-match-btn {
                    background: linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%);
                    border: 1px solid #C7D2FE;
                    color: #3730A3;
                    border-radius: 6px;
                    padding: 6px 11px;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                  }
                  .sm-ai-match-btn:hover {
                    background: linear-gradient(135deg, #4F46E5 0%, #2563EB 100%);
                    border-color: #4338CA;
                    color: #FFFFFF;
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(79, 70, 229, 0.28);
                  }
                  .sm-ai-match-btn:active {
                    transform: translateY(0);
                  }
                `}</style>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="sm-ai-match-btn"
                    onClick={() => handleRunAiMatch(selectedCandidate, selectedJobId)}
                    title="Run Live AI Match against Active Requisition"
                  >
                    <IconZap size={12.5} />
                    <span>AI Match</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(selectedCandidate.id)}
                    style={{
                      background: favoriteIds.has(selectedCandidate.id) ? '#FEF3C7' : '#F8FAFC',
                      border: `1px solid ${favoriteIds.has(selectedCandidate.id) ? '#FDE68A' : '#CBD5E1'}`,
                      borderRadius: 6,
                      padding: '6px 10px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      color: favoriteIds.has(selectedCandidate.id) ? '#B45309' : '#475569'
                    }}
                    title="Toggle Favorite"
                  >
                    <IconStar filled={favoriteIds.has(selectedCandidate.id)} size={13} />
                    <span>Star</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyText(`${selectedCandidate.name}\t${selectedCandidate.title}\t${selectedCandidate.email}\t${selectedCandidate.phone}\t${selectedCandidate.location}\t${selectedCandidate.rate}\t${selectedCandidate.source}`, 'tsv')}
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      borderRadius: 6,
                      padding: '6px 10px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#475569'
                    }}
                    title="Copy candidate details"
                  >
                    <IconShare size={13} />
                    <span>{copiedField === 'tsv' ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEmailModal(selectedCandidate)}
                    style={{
                      backgroundColor: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      borderRadius: 6,
                      padding: '6px 11px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#1D4ED8'
                    }}
                    title="Send outreach email"
                  >
                    <IconMail size={13} color="#1D4ED8" />
                    <span>Email</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePushToPipeline(selectedCandidate)}
                    style={{
                      backgroundColor: pushedIds.has(selectedCandidate.id) ? '#16A34A' : '#2563EB',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: 6,
                      padding: '6px 12px',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5
                    }}
                  >
                    <IconFolderPlus size={13} color="#FFFFFF" />
                    <span>{pushedIds.has(selectedCandidate.id) ? 'Added to Pipeline' : 'Add to Pipeline'}</span>
                  </button>
                </div>
              </div>

              {/* Sub-tabs: Profile | Resume */}
              <div style={{
                display: 'flex',
                borderBottom: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                padding: '0 20px'
              }}>
                <button
                  onClick={() => setDetailTab('profile')}
                  style={{
                    background: 'none',
                    border: 'none',
                    borderBottom: detailTab === 'profile' ? '2px solid #2563EB' : '2px solid transparent',
                    color: detailTab === 'profile' ? '#2563EB' : '#64748B',
                    fontWeight: detailTab === 'profile' ? 700 : 500,
                    fontSize: 13,
                    padding: '10px 14px',
                    cursor: 'pointer'
                  }}
                >
                  Profile
                </button>
                <button
                  onClick={() => setDetailTab('resume')}
                  style={{
                    background: 'none',
                    border: 'none',
                    borderBottom: detailTab === 'resume' ? '2px solid #2563EB' : '2px solid transparent',
                    color: detailTab === 'resume' ? '#2563EB' : '#64748B',
                    fontWeight: detailTab === 'resume' ? 700 : 500,
                    fontSize: 13,
                    padding: '10px 14px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <span>Resume</span>
                  {isLoadingResume && <span style={{ fontSize: 11, color: '#2563EB' }}>(Loading...)</span>}
                </button>
              </div>

              {/* Tab Content */}
              <div style={{ padding: '18px 20px' }}>
                {detailTab === 'profile' ? (
                  <div>
                    {/* Contact & Profile Summary Grid */}
                    <div style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: 8,
                      padding: '14px 16px',
                      marginBottom: 18
                    }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: 10 }}>
                        Candidate Overview
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 11, color: '#64748B', marginBottom: 2 }}>Phone</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: '#2563EB', overflowWrap: 'anywhere' }}>
                              {selectedCandidate.phone}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(selectedCandidate.phone, 'phone')}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 2, flexShrink: 0 }}
                              title="Copy Phone"
                            >
                              <IconCopy size={11} />
                            </button>
                            {copiedField === 'phone' && <span style={{ fontSize: 10, color: '#16A34A' }}>Copied</span>}
                          </div>
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 11, color: '#64748B', marginBottom: 2 }}>Email</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: '#2563EB', overflowWrap: 'anywhere' }}>
                              {selectedCandidate.email}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(selectedCandidate.email, 'email')}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 2, flexShrink: 0 }}
                              title="Copy Email"
                            >
                              <IconCopy size={11} />
                            </button>
                            {copiedField === 'email' && <span style={{ fontSize: 10, color: '#16A34A' }}>Copied</span>}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 11, color: '#64748B', marginBottom: 2 }}>Work Authorization</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
                            {selectedCandidate.visaStatus || 'US Citizen'}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 11, color: '#64748B', marginBottom: 2 }}>Target Rate</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#16A34A' }}>
                            {selectedCandidate.rate || 'Negotiable'} ({selectedCandidate.contractType || 'C2C'})
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 11, color: '#64748B', marginBottom: 2 }}>Experience</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>
                            {selectedCandidate.experience || '—'}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 11, color: '#64748B', marginBottom: 2 }}>Source</div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
                            {selectedCandidate.source || 'ATS Database'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {selectedCandidate.currentRole && (
                      <div style={{ marginBottom: 16 }}>
                        <h4 style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: 6, marginTop: 0 }}>
                          Current Role
                        </h4>
                        <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.5, margin: 0 }}>
                          {selectedCandidate.currentRole}
                        </p>
                      </div>
                    )}

                    {/* Skills */}
                    {selectedCandidate.skills && selectedCandidate.skills.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: 12, fontWeight: 700, color: '#334155', textTransform: 'uppercase', marginBottom: 8, marginTop: 0 }}>
                          Skills
                        </h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {selectedCandidate.skills.map((s, idx) => (
                            <span
                              key={idx}
                              style={{
                                fontSize: 12,
                                backgroundColor: '#EFF6FF',
                                color: '#1E40AF',
                                border: '1px solid #BFDBFE',
                                padding: '3px 9px',
                                borderRadius: 4,
                                fontWeight: 500
                              }}
                            >
                              {safeSkillLabel(s)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ─── RESUME TAB ─── */
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                      <div style={{ fontSize: 12, color: '#64748B' }}>
                        {isLoadingResume ? 'Extracting real resume from ATS storage...' : (activeResumeMeta.fileName ? `Full Resume (${activeResumeMeta.fileName})` : 'Full Resume')}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        {originalResumeViewUrl && (
                          <a
                            href={originalResumeViewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              background: '#EFF6FF',
                              border: '1px solid #BFDBFE',
                              borderRadius: 4,
                              padding: '5px 10px',
                              fontSize: 12,
                              fontWeight: 600,
                              color: '#1D4ED8',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5
                            }}
                          >
                            <IconExternalLink size={12} />
                            <span>View Original File</span>
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={!activeResumeContent}
                          onClick={() => handleCopyText(activeResumeContent, 'resume_full')}
                          style={{
                            background: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            borderRadius: 4,
                            padding: '5px 10px',
                            fontSize: 12,
                            color: activeResumeContent ? '#334155' : '#94A3B8',
                            cursor: activeResumeContent ? 'pointer' : 'not-allowed',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          <IconCopy size={12} />
                          <span>{copiedField === 'resume_full' ? 'Copied' : 'Copy Resume'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          style={{
                            background: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            borderRadius: 4,
                            padding: '5px 10px',
                            fontSize: 12,
                            color: '#334155',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                        >
                          <IconPrinter size={12} />
                          <span>Print</span>
                        </button>
                      </div>
                    </div>

                    {isLoadingResume ? (
                      <div style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: 8,
                        padding: '36px 24px',
                        textAlign: 'center',
                        color: '#64748B'
                      }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#2563EB', marginBottom: 6 }}>
                          Loading candidate resume...
                        </div>
                        <div style={{ fontSize: 12 }}>Parsing uploaded PDF/DOCX resume from ATS storage.</div>
                      </div>
                    ) : (
                      <div style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: 8,
                        padding: '20px 24px',
                        fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
                        lineHeight: 1.75,
                        fontSize: 13,
                        color: '#1E293B'
                      }}>
                        <div style={{ fontSize: 18, fontWeight: 700, color: '#0F172A', marginBottom: 3 }}>
                          {selectedCandidate.name}
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#2563EB', marginBottom: 4 }}>
                          {selectedCandidate.title}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748B', marginBottom: 14, overflowWrap: 'anywhere' }}>
                          {selectedCandidate.location} · {selectedCandidate.phone} · {selectedCandidate.email}
                        </div>

                        <hr style={{ border: 'none', borderTop: '1px solid #E2E8F0', margin: '14px 0' }} />

                        {activeResumeContent && activeResumeContent.trim().length > 0 ? (
                          <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', overflowWrap: 'anywhere', lineHeight: 1.75 }}>
                            {activeResumeContent}
                          </div>
                        ) : (
                          <div style={{
                            padding: '24px 16px',
                            textAlign: 'center',
                            backgroundColor: '#F8FAFC',
                            border: '1px dashed #CBD5E1',
                            borderRadius: 6,
                            color: '#475569'
                          }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A', marginBottom: 6 }}>
                              {originalResumeViewUrl
                                ? 'Original resume file is attached, plain-text extraction is not stored yet.'
                                : 'No uploaded resume text or document is stored for this candidate record.'}
                            </div>
                            {originalResumeViewUrl && (
                              <a
                                href={originalResumeViewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  marginTop: 8,
                                  padding: '7px 14px',
                                  borderRadius: 6,
                                  backgroundColor: '#2563EB',
                                  color: '#FFFFFF',
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  textDecoration: 'none'
                                }}
                              >
                                <IconExternalLink size={12} color="#FFFFFF" />
                                <span>Open Original Resume Document</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94A3B8', fontSize: 13.5 }}>
              Select a candidate from the matches list to view full profile and resume
            </div>
          )}
        </div>
      </div>

      {/* ─── MODAL 1: VIEW FULL JOB DESCRIPTION (FULL SCOPE & RESPONSIBILITIES) */}
      {showJdModal && currentJob && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 20
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 10,
            border: '1px solid #CBD5E1',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            width: '100%',
            maxWidth: 860,
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '16px 24px',
              borderBottom: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 12,
              fontFamily: 'var(--font-sans)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: 4, border: '1px solid #BFDBFE' }}>
                    REQ #{currentJob.id}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, backgroundColor: '#ECFDF5', color: '#047857', padding: '2px 8px', borderRadius: 4, border: '1px solid #A7F3D0' }}>
                    ACTIVE REQUISITION
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A', letterSpacing: '-0.015em' }}>
                  {currentJob.title}
                </h3>
                <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
                  Client: <strong style={{ color: '#0F172A' }}>{currentJob.client}</strong> · Location: <strong style={{ color: '#0F172A' }}>{currentJob.location}</strong> ({currentJob.workMode})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowJdModal(false)}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: 6,
                  width: 30,
                  height: 30,
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#64748B',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
                aria-label="Close Job Description Modal"
              >
                ✕
              </button>
            </div>

            {/* Body: Fully Formatted Institutional Job Description View */}
            <div style={{
              padding: '20px 24px',
              overflowY: 'auto',
              flex: 1,
              backgroundColor: '#FFFFFF',
              fontFamily: 'var(--font-sans)'
            }}>
              <JobDescriptionView
                job={currentJob}
                rawDescription={currentJob.fullDescription || currentJob.rawDescription || currentJob.description || ''}
                showActions={true}
                showOverviewGrid={true}
                showSkillsCloud={false}
              />
            </div>

            {/* Footer */}
            <div style={{
              padding: '12px 22px',
              borderTop: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10
            }}>
              <button
                type="button"
                onClick={() => setShowJdModal(false)}
                style={{
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 6,
                  padding: '7px 18px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Close Job Scope
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: IN-APP DIRECT OUTREACH EMAIL DISPATCH WITH FULL JD ─────── */}
      {showEmailModal && outreachCandidate && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 20
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 10,
            border: '1px solid #CBD5E1',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            width: '100%',
            maxWidth: 820,
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '14px 20px',
              borderBottom: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 12
            }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0F172A' }}>
                  {bulkOutreachRecipients.length > 0
                    ? `Bulk Candidate Outreach Email (${bulkOutreachRecipients.length} Recipients)`
                    : 'Direct Candidate Outreach Email'}
                </h3>
                {bulkOutreachRecipients.length > 0 ? (
                  <>
                    <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>
                      Personalized per candidate using <strong>{'{{CANDIDATE_NAME}}'}</strong> — click any chip to exclude before sending.
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      flexWrap: 'wrap',
                      maxHeight: 62,
                      overflowY: 'auto',
                      marginTop: 7
                    }}>
                      {bulkOutreachRecipients.map(r => (
                        <span
                          key={r.id || r.email}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '2px 7px',
                            borderRadius: 4,
                            backgroundColor: '#EFF6FF',
                            color: '#1E40AF',
                            border: '1px solid #BFDBFE'
                          }}
                          title={r.email}
                        >
                          <span>{r.name}</span>
                          {!isSendingEmail && bulkOutreachRecipients.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setBulkOutreachRecipients(prev => prev.filter(x => x.id !== r.id))
                                setSelectedEmailIds(prev => {
                                  const next = new Set(prev)
                                  next.delete(r.id)
                                  return next
                                })
                              }}
                              style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: 0, fontSize: 11, lineHeight: 1 }}
                              title="Remove from batch"
                            >
                              ✕
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                    Recipient: <strong>{outreachCandidate.name}</strong> ({outreachCandidate.email}) • Phone: <strong>{outreachCandidate.phone || 'N/A'}</strong>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  bulkSendCancelRef.current = true
                  setShowEmailModal(false)
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: 18,
                  fontWeight: 800,
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: 4
                }}
              >
                ✕
              </button>
            </div>

            {bulkOutreachRecipients.length > 0 && (
              <div style={{ padding: '8px 20px', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
                  Sending Mailbox: <span style={{ color: '#0F172A' }}>{activeUserEmail.includes('smarthireus.com') ? 'omkesh@coolsofttech.com' : activeUserEmail}</span>
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#0F766E', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 4, padding: '2px 8px' }}>
                  Yahoo SMTP Only (Saved in Yahoo Sent)
                </span>
              </div>
            )}

            {bulkSendProgress && (
              <div style={{ padding: '9px 20px', backgroundColor: '#EFF6FF', borderBottom: '1px solid #DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#1E40AF', marginBottom: 4 }}>
                    {bulkSendProgress.done
                      ? `Completed: ${bulkSendProgress.sent} of ${bulkSendProgress.total} delivered${bulkSendProgress.failed > 0 ? `, ${bulkSendProgress.failed} failed` : ''}${bulkSendProgress.cancelled ? ' (Stopped)' : ''}`
                      : `Sending personalized outreach: ${bulkSendProgress.sent + bulkSendProgress.failed} / ${bulkSendProgress.total} (Delivered: ${bulkSendProgress.sent})`}
                  </div>
                  {bulkSendProgress.channelCounts && Object.keys(bulkSendProgress.channelCounts).length > 0 && (
                    <div style={{ fontSize: 11, color: '#334155', marginBottom: 5 }}>
                      {Object.entries(bulkSendProgress.channelCounts).map(([ch, n]) => (
                        <span key={ch} style={{ marginRight: 10 }}>
                          <strong>{n}</strong> via {ch} (Yahoo Sent)
                        </span>
                      ))}
                    </div>
                  )}
                  <div style={{ width: '100%', height: 5, backgroundColor: '#DBEAFE', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(100, Math.round(((bulkSendProgress.sent + bulkSendProgress.failed) / Math.max(1, bulkSendProgress.total)) * 100))}%`,
                      height: '100%',
                      backgroundColor: bulkSendProgress.failed > 0 && bulkSendProgress.sent === 0 ? '#DC2626' : '#0F766E',
                      transition: 'width 0.25s ease'
                    }} />
                  </div>
                </div>
                {isSendingEmail && (
                  <button
                    type="button"
                    onClick={() => { bulkSendCancelRef.current = true }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 5,
                      border: '1px solid #FCA5A5',
                      backgroundColor: '#FEF2F2',
                      color: '#B91C1C',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Stop
                  </button>
                )}
              </div>
            )}

            {/* Email Form */}
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12, fontFamily: 'var(--font-sans)' }}>
              {/* Subject */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                  Subject Line:
                </label>
                <input
                  type="text"
                  value={outreachSubject}
                  onChange={(e) => setOutreachSubject(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid #CBD5E1',
                    fontSize: 13,
                    fontWeight: 600,
                    fontFamily: 'var(--font-sans)',
                    color: '#0F172A',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Body: Editable Rich Formatted Email Workspace (Preserves Bold & Highlights) */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                  Email Message &amp; Formatted Job Description:
                </label>
                <div
                  ref={emailEditorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) => {
                    setOutreachEmailBody(e.currentTarget.innerText || '')
                    setOutreachEmailHtml(e.currentTarget.innerHTML || '')
                  }}
                  style={{
                    width: '100%',
                    minHeight: 330,
                    maxHeight: 420,
                    overflowY: 'auto',
                    padding: '14px 16px',
                    fontSize: 13.5,
                    fontFamily: 'var(--font-sans)',
                    lineHeight: 1.65,
                    borderRadius: 6,
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    color: '#1E293B',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div style={{
              padding: '14px 20px',
              borderTop: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <button
                type="button"
                onClick={async () => {
                  const textVal = emailEditorRef.current ? emailEditorRef.current.innerText : outreachEmailBody
                  const htmlVal = emailEditorRef.current ? emailEditorRef.current.innerHTML : outreachEmailHtml
                  try {
                    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write && htmlVal) {
                      await navigator.clipboard.write([
                        new ClipboardItem({
                          'text/html': new Blob([htmlVal], { type: 'text/html' }),
                          'text/plain': new Blob([textVal], { type: 'text/plain' })
                        })
                      ])
                    } else {
                      await navigator.clipboard.writeText(textVal)
                    }
                  } catch (_) {
                    navigator.clipboard?.writeText(textVal).catch(() => {})
                  }
                  setCopiedEmailText(true)
                  setTimeout(() => setCopiedEmailText(false), 2000)
                }}
                style={{
                  padding: '8px 14px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#334155',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <IconCopy size={13} />
                <span>{copiedEmailText ? 'Copied Full Message ✓' : 'Copy Full Message'}</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    bulkSendCancelRef.current = true
                    setShowEmailModal(false)
                  }}
                  style={{
                    padding: '8px 14px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#64748B',
                    cursor: 'pointer'
                  }}
                >
                  {isSendingEmail ? 'Close' : (bulkSendProgress?.done ? 'Done' : 'Cancel')}
                </button>

                <button
                  type="button"
                  onClick={handleSendOutreachEmail}
                  disabled={isSendingEmail}
                  style={{
                    padding: '8px 18px',
                    backgroundColor: '#0F766E',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#FFFFFF',
                    cursor: isSendingEmail ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <IconMail size={13} color="#FFFFFF" />
                  <span>
                    {isSendingEmail
                      ? (bulkOutreachRecipients.length > 0
                          ? `Sending (${(bulkSendProgress?.sent || 0) + (bulkSendProgress?.failed || 0)}/${bulkOutreachRecipients.length})...`
                          : 'Sending Email...')
                      : (bulkOutreachRecipients.length > 0
                          ? `Send to All ${bulkOutreachRecipients.length} Candidates`
                          : 'Send Email Now')}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 3: LIVE AI REQUISITION MATCH & 5-TIER BREAKDOWN MODAL ────────── */}
      {showAiMatchModal && aiMatchCandidate && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowAiMatchModal(false) }}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.62)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
        >
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            border: '1px solid #CBD5E1',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            width: '100%',
            maxWidth: 940,
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{
              padding: '15px 22px',
              borderBottom: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  flexShrink: 0
                }}>
                  <IconZap size={17} color="#FFFFFF" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A', letterSpacing: '-0.01em' }}>
                    AI Requisition Match
                  </h3>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}>
                    <strong style={{ color: '#0F172A', fontWeight: 600 }}>{aiMatchCandidate.name}</strong>
                    <span style={{ color: '#94A3B8' }}>·</span>
                    <span>{aiMatchCandidate.title}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                {aiMatchResult && !isAiMatching && (() => {
                  const sc = aiMatchResult.score || 0
                  const shortVerdict = sc >= 80 ? 'Strong' : sc >= 65 ? 'Good' : sc >= 50 ? 'Moderate' : 'Low'
                  const badgeStyle = sc >= 80
                    ? { bg: '#ECFDF5', color: '#15803D', border: '#A7F3D0' }
                    : sc >= 65
                      ? { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' }
                      : { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' }
                  return (
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      borderRadius: 6,
                      backgroundColor: badgeStyle.bg,
                      border: `1px solid ${badgeStyle.border}`,
                      color: badgeStyle.color,
                      whiteSpace: 'nowrap'
                    }}>
                      <span style={{ fontSize: 13.5, fontWeight: 800 }}>{sc}%</span>
                      <span style={{ fontSize: 11.5, fontWeight: 700 }}>· {shortVerdict}</span>
                    </div>
                  )
                })()}
                <button
                  type="button"
                  onClick={() => setShowAiMatchModal(false)}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: 6,
                    width: 28,
                    height: 28,
                    color: '#64748B',
                    cursor: 'pointer',
                    fontSize: 14,
                    fontWeight: 700
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Body (Standard block scroll layout so sections NEVER shrink vertically!) */}
            <div style={{ padding: '18px 22px', overflowY: 'auto', flex: '1 1 auto', minHeight: 0, display: 'block' }}>
              {/* Target Requisition Switcher Bar */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '9px 12px',
                backgroundColor: '#F1F5F9',
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                flexWrap: 'wrap',
                marginBottom: 14
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 220 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    Requisition:
                  </span>
                  <select
                    value={aiMatchTargetReqId || aiMatchResult?.jobId || ''}
                    onChange={(e) => handleRunAiMatch(aiMatchCandidate, e.target.value)}
                    disabled={isAiMatching}
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      borderRadius: 6,
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#0F172A',
                      cursor: 'pointer'
                    }}
                  >
                    {activeRequisitions.map(j => (
                      <option key={j.id} value={j.id}>
                        #{j.id} — {j.title} ({j.location})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => handleRunAiMatch(aiMatchCandidate, aiMatchTargetReqId)}
                  disabled={isAiMatching}
                  style={{
                    backgroundColor: '#2563EB',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 6,
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: isAiMatching ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <IconZap size={12} color="#FFFFFF" />
                  <span>{isAiMatching ? 'Scanning...' : 'Re-Scan Fit'}</span>
                </button>
              </div>

              {isAiMatching ? (
                <div style={{ padding: '44px 20px', textAlign: 'center', color: '#475569' }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: '#1D4ED8', marginBottom: 6 }}>
                    Analyzing Candidate Resume &amp; Requisition Alignment...
                  </div>
                  <div style={{ fontSize: 12, color: '#64748B' }}>
                    Evaluating Role Title, Required Skills, Preferred Skills, Location &amp; Seniority against Req #{aiMatchTargetReqId}.
                  </div>
                </div>
              ) : aiMatchResult ? (
                <>
                  {/* Executive Assessment */}
                  <div style={{
                    padding: '12px 15px',
                    backgroundColor: '#EFF6FF',
                    border: '1px solid #93C5FD',
                    borderRadius: 8,
                    marginBottom: 14
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: '#1E40AF', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Executive AI Fit Assessment
                      </span>
                      <span style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 10,
                        backgroundColor: aiMatchResult.score >= 80 ? '#DCFCE7' : aiMatchResult.score >= 65 ? '#FEF3C7' : '#FEE2E2',
                        color: aiMatchResult.score >= 80 ? '#15803D' : aiMatchResult.score >= 65 ? '#B45309' : '#B91C1C'
                      }}>
                        {aiMatchResult.verdict}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: '#1E293B', lineHeight: 1.6 }}>
                      {aiMatchResult.summary}
                    </p>
                  </div>

                  {/* Clean Tabular Match Breakdown (Zero Cramped Wrapping Boxes) */}
                  {(() => {
                    const rawTitleVerdict = String(aiMatchResult.dimensions?.titleMatch?.verdict || 'Evaluated')
                    const cleanTitleStatus = /exact|match/i.test(rawTitleVerdict)
                      ? 'Exact Match'
                      : /align/i.test(rawTitleVerdict)
                        ? 'Aligned'
                        : /adjac|partial/i.test(rawTitleVerdict)
                          ? 'Adjacent'
                          : 'Reviewed'
                    const titleScore = aiMatchResult.dimensions?.titleMatch?.score || 0
                    const reqMatchedCount = aiMatchResult.dimensions?.requiredSkills?.matchedCount ?? aiMatchResult.matchingSkills?.length ?? 0
                    const reqTotalCount = aiMatchResult.dimensions?.requiredSkills?.totalCount ?? Math.max(1, (aiMatchResult.matchingSkills?.length || 0) + (aiMatchResult.missingSkills?.length || 0))
                    const prefCount = aiMatchResult.preferredSkills?.length || 0
                    const locVerdict = aiMatchResult.dimensions?.location?.verdict || aiMatchCandidate.location || 'US'
                    const criteriaRows = [
                      {
                        label: 'Role Title',
                        status: cleanTitleStatus,
                        tone: titleScore >= 20 ? 'green' : 'amber',
                        detail: aiMatchCandidate.title
                      },
                      {
                        label: 'Required Skills',
                        status: `${reqMatchedCount} / ${reqTotalCount} Matched`,
                        tone: reqMatchedCount >= Math.ceil(reqTotalCount * 0.6) ? 'blue' : 'amber',
                        detail: reqMatchedCount > 0 ? `${reqMatchedCount} required technical competencies verified` : 'Review resume for core skill match'
                      },
                      {
                        label: 'Preferred Skills',
                        status: `${prefCount} Matched`,
                        tone: 'purple',
                        detail: prefCount > 0 ? aiMatchResult.preferredSkills.slice(0, 4).join(', ') : 'Optional bonus qualifications'
                      },
                      {
                        label: 'Location & Auth',
                        status: locVerdict,
                        tone: 'slate',
                        detail: `${aiMatchCandidate.location || 'US'} · ${aiMatchCandidate.visaStatus || 'US Work Auth'}`
                      },
                      {
                        label: 'Experience',
                        status: aiMatchCandidate.experience || '5+ Years',
                        tone: 'green',
                        detail: aiMatchResult.dimensions?.experience?.verdict || 'Seniority level evaluated'
                      },
                      ...(() => {
                        const cm = aiMatchResult.certificationMatch
                        if (!cm) return []
                        const reqList = cm.required || []
                        const prefList = cm.preferred || []
                        const foundList = (cm.candidateCertsFound || []).map(c => c.status === 'active' ? c.shortLabel : `${c.shortLabel} (${c.status.replace('_', ' ')})`)
                        if (reqList.length === 0 && prefList.length === 0 && foundList.length === 0) return []
                        if (reqList.length > 0) {
                          const missing = cm.missingRequired || []
                          const inProg = cm.inProgressRequired || []
                          const expired = cm.expiredRequired || []
                          const status = missing.length > 0
                            ? `${cm.matchedRequired.length}/${reqList.length} Required`
                            : (inProg.length > 0 || expired.length > 0 ? 'Verify Status' : 'All Required Met')
                          const tone = missing.length > 0 ? 'amber' : (inProg.length > 0 || expired.length > 0 ? 'blue' : 'green')
                          const parts = []
                          if (cm.matchedRequired?.length) parts.push(`Matched: ${cm.matchedRequired.join(', ')}`)
                          if (missing.length) parts.push(`Missing: ${missing.join(', ')}`)
                          if (inProg.length) parts.push(`In Progress: ${inProg.join(', ')}`)
                          if (expired.length) parts.push(`Expired: ${expired.join(', ')}`)
                          if (foundList.length) parts.push(`On Resume: ${foundList.join(', ')}`)
                          return [{ label: 'Certifications', status, tone, detail: parts.join(' · ') }]
                        }
                        if (prefList.length > 0) {
                          const matchedPref = cm.matchedPreferred || []
                          return [{
                            label: 'Certifications',
                            status: matchedPref.length > 0 ? `${matchedPref.length}/${prefList.length} Preferred` : 'Preferred Only',
                            tone: matchedPref.length > 0 ? 'purple' : 'slate',
                            detail: `Preferred: ${prefList.join(', ')}${foundList.length ? ` · On Resume: ${foundList.join(', ')}` : ''}`
                          }]
                        }
                        return [{
                          label: 'Certifications',
                          status: `${foundList.length} Listed`,
                          tone: 'slate',
                          detail: `On Resume: ${foundList.join(', ')} (none mandated by JD)`
                        }]
                      })()
                    ]
                    const toneColors = {
                      green: { bg: '#ECFDF5', color: '#15803D', border: '#A7F3D0' },
                      blue: { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
                      amber: { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
                      purple: { bg: '#FAF5FF', color: '#7E22CE', border: '#E9D5FF' },
                      slate: { bg: '#F1F5F9', color: '#334155', border: '#CBD5E1' }
                    }
                    return (
                      <div style={{ border: '1px solid #CBD5E1', borderRadius: 8, overflowX: 'auto', marginBottom: 14 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
                          <thead>
                            <tr style={{ backgroundColor: '#F1F5F9' }}>
                              <th style={{ padding: '7px 12px', borderBottom: '1px solid #CBD5E1', fontSize: 10.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 135 }}>Criteria</th>
                              <th style={{ padding: '7px 12px', borderBottom: '1px solid #CBD5E1', fontSize: 10.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 140 }}>Status</th>
                              <th style={{ padding: '7px 12px', borderBottom: '1px solid #CBD5E1', fontSize: 10.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Details</th>
                            </tr>
                          </thead>
                          <tbody>
                            {criteriaRows.map((row, rIdx) => {
                              const tc = toneColors[row.tone] || toneColors.slate
                              return (
                                <tr key={row.label} style={{ backgroundColor: rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC' }}>
                                  <td style={{ padding: '8px 12px', borderBottom: rIdx < criteriaRows.length - 1 ? '1px solid #E2E8F0' : 'none', fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                                    {row.label}
                                  </td>
                                  <td style={{ padding: '8px 12px', borderBottom: rIdx < criteriaRows.length - 1 ? '1px solid #E2E8F0' : 'none', whiteSpace: 'nowrap' }}>
                                    <span style={{
                                      display: 'inline-block',
                                      padding: '2px 8px',
                                      borderRadius: 4,
                                      fontSize: 11,
                                      fontWeight: 700,
                                      backgroundColor: tc.bg,
                                      color: tc.color,
                                      border: `1px solid ${tc.border}`
                                    }}>
                                      {row.status}
                                    </span>
                                  </td>
                                  <td style={{ padding: '8px 12px', borderBottom: rIdx < criteriaRows.length - 1 ? '1px solid #E2E8F0' : 'none', color: '#0F172A', fontWeight: 500 }}>
                                    {row.detail}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )
                  })()}

                  {/* Matched vs Missing Skills */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 14 }}>
                    <div style={{ padding: '12px 14px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 8 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#15803D', marginBottom: 8 }}>
                        Matching Skills ({aiMatchResult.matchingSkills?.length || 0})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {aiMatchResult.matchingSkills?.length > 0 ? aiMatchResult.matchingSkills.map((sk, idx) => (
                          <span key={idx} style={{ fontSize: 11, fontWeight: 600, backgroundColor: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC', padding: '2px 7px', borderRadius: 4 }}>
                            {sk}
                          </span>
                        )) : <span style={{ fontSize: 11.5, color: '#64748B' }}>No direct keyword hits detected.</span>}
                      </div>
                    </div>

                    <div style={{ padding: '12px 14px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#B91C1C', marginBottom: 8 }}>
                        Missing / Unverified Skills ({aiMatchResult.missingSkills?.length || 0})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {aiMatchResult.missingSkills?.length > 0 ? aiMatchResult.missingSkills.map((sk, idx) => (
                          <span key={idx} style={{ fontSize: 11, fontWeight: 600, backgroundColor: '#FEE2E2', color: '#B91C1C', border: '1px solid #FCA5A5', padding: '2px 7px', borderRadius: 4 }}>
                            {sk}
                          </span>
                        )) : <span style={{ fontSize: 11.5, color: '#15803D' }}>All core skills covered.</span>}
                      </div>
                    </div>
                  </div>

                  {/* Screening Questions */}
                  {aiMatchResult.screeningQuestions?.length > 0 && (
                    <div style={{ padding: '12px 14px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, marginBottom: 16 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                        Recommended Screening Questions
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: '#334155', lineHeight: 1.65 }}>
                        {aiMatchResult.screeningQuestions.map((q, i) => (
                          <li key={i} style={{ marginBottom: 4 }}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* ─── OTHER MATCHING OPEN REQUISITIONS + 2-3 REQ SIDE-BY-SIDE COMPARE ─── */}
                  {(() => {
                    const currentCleanId = String(aiMatchTargetReqId || aiMatchResult?.jobId || '').replace(/^J-/, '').replace(/^REQ-/, '').trim()
                    const otherReqs = multiReqMatches.filter(m => String(m.reqId) !== currentCleanId)
                    const strongOrRelevantReqs = showAllSuggestedReqs ? otherReqs : otherReqs.filter(m => m.matchScore >= 35).slice(0, 6)
                    const comparedRows = compareReqIds
                      .map(cid => multiReqMatches.find(m => String(m.reqId) === String(cid)))
                      .filter(Boolean)

                    return (
                      <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginBottom: 10
                        }}>
                          <div>
                            <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#0F172A' }}>
                              Other Matching Open Requisitions ({otherReqs.filter(m => m.matchScore >= 50).length} High/Moderate Fits Found)
                            </h4>
                            <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                              Check up to 3 requisitions to compare fit side-by-side, or click Inspect to scan in detail.
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {otherReqs.length >= 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const topOther = otherReqs.slice(0, 2).map(m => String(m.reqId))
                                  const nextSet = [...new Set([currentCleanId, ...topOther].filter(Boolean))].slice(0, 3)
                                  setCompareReqIds(nextSet)
                                }}
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: 5,
                                  border: '1px solid #C7D2FE',
                                  backgroundColor: '#EEF2FF',
                                  color: '#3730A3',
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Compare Top 3
                              </button>
                            )}
                            {otherReqs.length > 6 && (
                              <button
                                type="button"
                                onClick={() => setShowAllSuggestedReqs(prev => !prev)}
                                style={{
                                  padding: '4px 9px',
                                  borderRadius: 5,
                                  border: '1px solid #CBD5E1',
                                  backgroundColor: '#FFFFFF',
                                  color: '#475569',
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                {showAllSuggestedReqs ? 'Top Only' : `Show All (${otherReqs.length})`}
                              </button>
                            )}
                          </div>
                        </div>

                        {isLoadingMultiReq ? (
                          <div style={{ padding: '16px', textAlign: 'center', fontSize: 12, color: '#64748B', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                            Scanning {aiMatchCandidate.name} across all active requisitions...
                          </div>
                        ) : strongOrRelevantReqs.length === 0 ? (
                          <div style={{ padding: '14px', textAlign: 'center', fontSize: 12, color: '#64748B', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                            No other active US requisitions scored above 35% for this profile.
                            {otherReqs.length > 0 && !showAllSuggestedReqs && (
                              <button
                                type="button"
                                onClick={() => setShowAllSuggestedReqs(true)}
                                style={{ marginLeft: 8, color: '#2563EB', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}
                              >
                                View all ({otherReqs.length})
                              </button>
                            )}
                          </div>
                        ) : (
                          <div style={{ border: '1px solid #CBD5E1', borderRadius: 8, overflowX: 'auto', marginBottom: comparedRows.length >= 2 ? 16 : 0 }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, textAlign: 'left' }}>
                              <thead>
                                <tr style={{ backgroundColor: '#F1F5F9' }}>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', textAlign: 'center', width: 52 }}>Compare</th>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 62 }}>Req #</th>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Role Title</th>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 105 }}>Location</th>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 66, textAlign: 'center' }}>Mode</th>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 78 }}>Deadline</th>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 86, textAlign: 'center' }}>Fit</th>
                                  <th style={{ padding: '5px 7px', borderBottom: '1px solid #CBD5E1', fontSize: 9.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', width: 64, textAlign: 'right' }}>Action</th>
                                </tr>
                              </thead>
                              <tbody>
                                {strongOrRelevantReqs.map((m, idx) => {
                                  const isChecked = compareReqIds.includes(String(m.reqId))
                                  const fitColors = m.matchScore >= 80
                                    ? { bg: '#ECFDF5', color: '#15803D', border: '#A7F3D0' }
                                    : m.matchScore >= 65
                                      ? { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' }
                                      : m.matchScore >= 50
                                        ? { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' }
                                        : { bg: '#F8FAFC', color: '#475569', border: '#CBD5E1' }
                                  const modeColors = m.workMode === 'Remote'
                                    ? { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' }
                                    : m.workMode === 'Hybrid'
                                      ? { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' }
                                      : { bg: '#FFF7ED', color: '#B45309', border: '#FDE68A' }
                                  return (
                                    <tr key={m.reqId} style={{ backgroundColor: isChecked ? '#EFF6FF' : (idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC') }}>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', textAlign: 'center' }}>
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => toggleCompareReqId(m.reqId)}
                                          style={{ accentColor: '#2563EB', cursor: 'pointer', width: 13, height: 13 }}
                                          title="Compare this requisition side-by-side"
                                        />
                                      </td>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', fontWeight: 700, color: '#1D4ED8', whiteSpace: 'nowrap' }}>
                                        #{m.reqId}
                                      </td>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', color: '#0F172A' }}>
                                        <div style={{ fontWeight: 600, lineHeight: 1.25 }}>{m.title}</div>
                                        <div style={{ fontSize: 10, color: '#64748B', marginTop: 1 }}>
                                          {m.titleMatchLabel}{m.matchingSkills.length > 0 ? ` · ${m.matchingSkills.slice(0, 3).join(', ')}` : ''}
                                        </div>
                                      </td>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', color: '#334155', whiteSpace: 'nowrap' }}>
                                        {m.location}
                                      </td>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                        <span style={{ display: 'inline-block', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700, backgroundColor: modeColors.bg, color: modeColors.color, border: `1px solid ${modeColors.border}` }}>
                                          {m.workMode}
                                        </span>
                                      </td>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', fontWeight: 600, color: '#0F172A', whiteSpace: 'nowrap' }}>
                                        {formatShortDeadline(m.deadline) || m.deadline}
                                      </td>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', textAlign: 'center', whiteSpace: 'nowrap' }}>
                                        <span style={{ display: 'inline-block', padding: '1.5px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700, backgroundColor: fitColors.bg, color: fitColors.color, border: `1px solid ${fitColors.border}` }}>
                                          {m.matchScore}% · {m.verdict}
                                        </span>
                                      </td>
                                      <td style={{ padding: '5px 7px', borderBottom: '1px solid #E2E8F0', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                        <button
                                          type="button"
                                          onClick={() => handleRunAiMatch(aiMatchCandidate, m.reqId)}
                                          style={{
                                            padding: '3px 8px',
                                            borderRadius: 4,
                                            border: '1px solid #BFDBFE',
                                            backgroundColor: '#EFF6FF',
                                            color: '#1D4ED8',
                                            fontSize: 10.5,
                                            fontWeight: 600,
                                            cursor: 'pointer'
                                          }}
                                          title="Inspect full breakdown for this Requisition"
                                        >
                                          Inspect
                                        </button>
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {/* Side-by-Side 2-3 Requisition Comparison Matrix */}
                        {comparedRows.length >= 2 && (
                          <div style={{ marginTop: 14, padding: '12px 14px', backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>
                                Side-by-Side Comparison ({comparedRows.length} Selected Requisitions)
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    comparedRows.forEach(m => {
                                      const jobObj = activeRequisitions.find(j => String(j.id) === String(m.reqId)) || { id: m.reqId, title: m.title, client: m.client }
                                      handlePushToPipeline(aiMatchCandidate, jobObj)
                                    })
                                  }}
                                  style={{
                                    padding: '4px 10px',
                                    borderRadius: 5,
                                    border: 'none',
                                    backgroundColor: '#2563EB',
                                    color: '#FFFFFF',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Add All {comparedRows.length} to Pipeline
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCompareReqIds(currentCleanId ? [currentCleanId] : [])}
                                  style={{
                                    padding: '4px 9px',
                                    borderRadius: 5,
                                    border: '1px solid #CBD5E1',
                                    backgroundColor: '#FFFFFF',
                                    color: '#64748B',
                                    fontSize: 11,
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Clear Compare
                                </button>
                              </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${comparedRows.length}, minmax(0, 1fr))`, gap: 10 }}>
                              {comparedRows.map(m => {
                                const isCurrent = String(m.reqId) === currentCleanId
                                const jobObj = activeRequisitions.find(j => String(j.id) === String(m.reqId)) || { id: m.reqId, title: m.title, client: m.client, location: m.location, workMode: m.workMode }
                                const fitBadge = m.matchScore >= 80
                                  ? { bg: '#DCFCE7', color: '#15803D', border: '#86EFAC' }
                                  : m.matchScore >= 65
                                    ? { bg: '#DBEAFE', color: '#1D4ED8', border: '#93C5FD' }
                                    : { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' }
                                return (
                                  <div
                                    key={`cmp-${m.reqId}`}
                                    style={{
                                      backgroundColor: '#FFFFFF',
                                      border: isCurrent ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                                      borderRadius: 8,
                                      padding: '10px 12px',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      justifyContent: 'space-between',
                                      gap: 8
                                    }}
                                  >
                                    <div>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
                                        <span style={{ fontSize: 11, fontWeight: 700, color: '#1D4ED8' }}>
                                          #{m.reqId} {isCurrent ? '· Current' : ''}
                                        </span>
                                        <span style={{ fontSize: 11, fontWeight: 800, padding: '1px 7px', borderRadius: 4, backgroundColor: fitBadge.bg, color: fitBadge.color, border: `1px solid ${fitBadge.border}` }}>
                                          {m.matchScore}% · {m.verdict}
                                        </span>
                                      </div>
                                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A', lineHeight: 1.35, marginBottom: 4 }}>
                                        {m.title}
                                      </div>
                                      <div style={{ fontSize: 11, color: '#475569', marginBottom: 6 }}>
                                        {m.location} · <strong>{m.workMode}</strong> · Due {m.deadline}
                                      </div>
                                      <div style={{ fontSize: 11, color: '#334155', marginBottom: 6 }}>
                                        Title Fit: <strong>{m.titleMatchLabel}</strong>
                                      </div>
                                      <div style={{ marginBottom: 6 }}>
                                        <div style={{ fontSize: 10, fontWeight: 700, color: '#15803D', textTransform: 'uppercase', marginBottom: 3 }}>
                                          Matched ({m.matchingSkills.length})
                                        </div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                                          {m.matchingSkills.slice(0, 4).map((sk, idx) => (
                                            <span key={idx} style={{ fontSize: 10, backgroundColor: '#ECFDF5', color: '#15803D', border: '1px solid #A7F3D0', padding: '1px 5px', borderRadius: 3 }}>
                                              {sk}
                                            </span>
                                          ))}
                                          {m.matchingSkills.length === 0 && <span style={{ fontSize: 10.5, color: '#64748B' }}>None</span>}
                                        </div>
                                      </div>
                                      <div>
                                        <div style={{ fontSize: 10, fontWeight: 700, color: '#B91C1C', textTransform: 'uppercase', marginBottom: 3 }}>
                                          Missing ({m.missingSkills.length})
                                        </div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                                          {m.missingSkills.slice(0, 3).map((sk, idx) => (
                                            <span key={idx} style={{ fontSize: 10, backgroundColor: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA', padding: '1px 5px', borderRadius: 3 }}>
                                              {sk}
                                            </span>
                                          ))}
                                          {m.missingSkills.length === 0 && <span style={{ fontSize: 10.5, color: '#15803D' }}>None</span>}
                                        </div>
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: 5, paddingTop: 6, borderTop: '1px solid #F1F5F9' }}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setShowAiMatchModal(false)
                                          handleOpenEmailModal(aiMatchCandidate, jobObj)
                                        }}
                                        style={{
                                          flex: 1,
                                          padding: '5px 8px',
                                          borderRadius: 5,
                                          border: '1px solid #BFDBFE',
                                          backgroundColor: '#EFF6FF',
                                          color: '#1D4ED8',
                                          fontSize: 11,
                                          fontWeight: 600,
                                          cursor: 'pointer'
                                        }}
                                      >
                                        Email for Req
                                      </button>
                                      {!isCurrent && (
                                        <button
                                          type="button"
                                          onClick={() => handleRunAiMatch(aiMatchCandidate, m.reqId)}
                                          style={{
                                            padding: '5px 8px',
                                            borderRadius: 5,
                                            border: '1px solid #CBD5E1',
                                            backgroundColor: '#FFFFFF',
                                            color: '#334155',
                                            fontSize: 11,
                                            fontWeight: 600,
                                            cursor: 'pointer'
                                          }}
                                        >
                                          Inspect
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })()}
                </>
              ) : null}
            </div>

            {/* Footer */}
            <div style={{
              padding: '12px 22px',
              borderTop: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexShrink: 0
            }}>
              <button
                type="button"
                onClick={() => {
                  const activeJobObj = activeRequisitions.find(j => String(j.id) === String(aiMatchTargetReqId || aiMatchResult?.jobId)) || currentJob
                  setShowAiMatchModal(false)
                  handleOpenEmailModal(aiMatchCandidate, activeJobObj)
                }}
                style={{
                  backgroundColor: '#EFF6FF',
                  color: '#1D4ED8',
                  border: '1px solid #BFDBFE',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <IconMail size={12.5} color="#1D4ED8" />
                <span>Send Outreach Email</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {(() => {
                  const inspectedId = String(aiMatchTargetReqId || aiMatchResult?.jobId || '')
                  const inspectedJob = activeRequisitions.find(j => String(j.id) === inspectedId) || currentJob
                  const isAddedInspected = pushedIds.has(`${aiMatchCandidate.id}::${inspectedId}`) || pushedIds.has(aiMatchCandidate.id)
                  return (
                    <button
                      type="button"
                      onClick={() => handlePushToPipeline(aiMatchCandidate, inspectedJob)}
                      style={{
                        backgroundColor: isAddedInspected ? '#16A34A' : '#2563EB',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 6,
                        padding: '6px 14px',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {isAddedInspected ? 'Added to Pipeline' : `Add to Req #${inspectedId || 'Pipeline'}`}
                    </button>
                  )
                })()}
                <button
                  type="button"
                  onClick={() => setShowAiMatchModal(false)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#475569',
                    border: '1px solid #CBD5E1',
                    borderRadius: 6,
                    padding: '6px 14px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
