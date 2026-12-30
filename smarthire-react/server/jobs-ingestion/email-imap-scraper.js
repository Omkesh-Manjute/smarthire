import tls from 'tls';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cleanMimeEmail, parseMimeWithAttachments } from './clean-mime.js';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import {
  extractSkillsAccurate,
  extractVisaStatus,
  computeContentHash,
  matchesKeywordTokens,
  isObviousNoiseEmail
} from '../bulkMatchHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Persistent UID state (survives PM2 restarts) capped per folder for disk safety
const UID_STATE_PATH = path.resolve(__dirname, '../data/imap_uid_state.json');
const MAX_UIDS_PER_FOLDER = 8000;
const MAX_PDF_BYTES = 12 * 1024 * 1024;
const IMAP_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function loadUidState() {
  try {
    if (fs.existsSync(UID_STATE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(UID_STATE_PATH, 'utf8'));
      return {
        processed: raw?.processed && typeof raw.processed === 'object' ? raw.processed : {},
        failed: raw?.failed && typeof raw.failed === 'object' ? raw.failed : {}
      };
    }
  } catch (_) {}
  return { processed: {}, failed: {} };
}

function saveUidState(state) {
  try {
    const dir = path.dirname(UID_STATE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const trimMap = (obj) => {
      const out = {};
      for (const [k, arr] of Object.entries(obj || {})) {
        const list = Array.isArray(arr) ? arr : [];
        out[k] = list.slice(-MAX_UIDS_PER_FOLDER);
      }
      return out;
    };
    const payload = { processed: trimMap(state.processed), failed: trimMap(state.failed), updatedAt: new Date().toISOString() };
    const tmpPath = `${UID_STATE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload));
    fs.renameSync(tmpPath, UID_STATE_PATH);
  } catch (_) {}
}

function formatImapDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${String(d.getUTCDate()).padStart(2, '0')}-${IMAP_MONTHS[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
}

function decodeMimeWord(str = '') {
  return String(str || '').replace(/=\?([^?]+)\?([BbQq])\?([^?]+)\?=/g, (m, _charset, enc, text) => {
    try {
      if (enc.toUpperCase() === 'B') return Buffer.from(text, 'base64').toString('utf8');
      return text.replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))).replace(/_/g, ' ');
    } catch (_) {
      return m;
    }
  });
}

function buildHashFileIndex(candidateDocsDir) {
  const map = new Map();
  try {
    if (!fs.existsSync(candidateDocsDir)) return map;
    for (const f of fs.readdirSync(candidateDocsDir)) {
      const m = f.match(/^([a-f0-9]{16})_/);
      if (m) map.set(m[1], f);
    }
  } catch (_) {}
  return map;
}

export function persistSweptAttachment({ buffer, filename, contentType, candidateDocsDir = null, hashIndex = null }) {
  const dir = candidateDocsDir || path.resolve(__dirname, '../uploads/candidate-docs');
  if (!fs.existsSync(dir)) {
    try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {}
  }
  const cleanBase = String(filename || 'resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const fullHash = buffer && buffer.length > 0 ? computeContentHash(buffer) : '';
  const hashPrefix = fullHash ? fullHash.slice(0, 16) : String(Date.now());
  const index = hashIndex || buildHashFileIndex(dir);

  if (fullHash && index.has(hashPrefix)) {
    const existingName = index.get(hashPrefix);
    return { safeName: existingName, storageUrl: `/uploads/candidate-docs/${existingName}`, fullHash };
  }

  const safeName = `${hashPrefix}_${cleanBase}`;
  const targetPath = path.join(dir, safeName);
  try {
    if (!fs.existsSync(targetPath) && buffer && buffer.length > 0) {
      fs.writeFileSync(targetPath, buffer);
    }
    if (fullHash) index.set(hashPrefix, safeName);
  } catch (writeErr) {
    console.warn(`Attachment write notice ${filename}:`, writeErr.message);
  }
  return { safeName, storageUrl: `/uploads/candidate-docs/${safeName}`, fullHash };
}

/**
 * Normalize folder name specifically for Yahoo / standard IMAP servers.
 * In Yahoo IMAP, Spam folder is strictly named "Bulk".
 */
export function normalizeImapFolder(folder) {
  const up = String(folder || '').toUpperCase().trim();
  if (up === 'SPAM' || up === 'JUNK' || up === 'BULK') return 'Bulk';
  if (up === 'INBOX') return 'Inbox';
  if (up === 'SENT' || up === 'SENT ITEMS') return 'Sent';
  if (up === 'TRASH') return 'Trash';
  if (up === 'DRAFT' || up === 'DRAFTS') return 'Draft';
  return folder;
}

/**
 * Common technical skills dictionary for fast parsing from subject & email body
 */
const COMMON_SKILLS = [
  'Java', 'Spring Boot', 'Microservices', 'Hibernate', 'J2EE',
  'Python', 'Django', 'FastAPI', 'Flask',
  'React', 'Angular', 'Vue', 'JavaScript', 'TypeScript', 'Node.js', 'Next.js',
  'C#', '.NET', 'ASP.NET',
  'SQL', 'PostgreSQL', 'Oracle', 'MySQL', 'MongoDB', 'Snowflake', 'Databricks',
  'AWS', 'Azure', 'GCP', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD', 'DevOps',
  'QA Automation', 'SDET', 'Selenium', 'Cypress', 'Playwright', 'TestNG', 'Cucumber', 'Manual Testing',
  'Cisco', 'Palo Alto', 'Firewall', 'Network Security', 'Routing', 'Switching',
  'Data Governance', 'Power BI', 'Tableau', 'ETL', 'Informatica', 'Collibra',
  'Data Engineering', 'Apache Spark', 'PySpark', 'Kafka', 'Hadoop',
  'Business Analysis', 'Requirements Gathering', 'User Stories', 'Scrum', 'Agile', 'JIRA', 'BRD', 'FRD', 'UAT',
  'Salesforce', 'SAP', 'Workday', 'ServiceNow',
  'Git', 'Linux', 'REST API', 'GraphQL', 'Jenkins', 'Ansible'
];

/**
 * Robust candidate experience extractor from resume text, profile metadata, or role seniority
 */
export function extractCandidateExperience(resumeText = '', summary = '', rawProfile = null, role = '') {
  const corpus = `${resumeText || ''} ${summary || ''} ${rawProfile?.rawText || ''} ${rawProfile?.summary || ''}`;
  
  if (corpus.trim().length > 30) {
    const m1 = corpus.match(/(?:having|with|over|around|about|total|approx(?:imately)?|more than|at least)?\s*(\d{1,2}(?:\.\d)?)\+?\s*(?:\+|plus)?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:professional|relevant|industry|work|hands-on|IT|software|technical)?\s*experience/i);
    if (m1 && Number(m1[1]) >= 1 && Number(m1[1]) <= 35) {
      return `${Math.round(Number(m1[1]))}+ Years`;
    }

    const m2 = corpus.match(/(\d{1,2})\+?\s*(?:years?|yrs?)\s+exp(?:erience)?\b/i);
    if (m2 && Number(m2[1]) >= 1 && Number(m2[1]) <= 35) {
      return `${Math.round(Number(m2[1]))}+ Years`;
    }

    const m3 = corpus.match(/(?:total\s+)?experience\s*[:\-]\s*(\d{1,2}(?:\.\d)?)\+?\s*(?:years?|yrs?)/i);
    if (m3 && Number(m3[1]) >= 1 && Number(m3[1]) <= 35) {
      return `${Math.round(Number(m3[1]))}+ Years`;
    }

    const years = (corpus.match(/\b(199\d|200\d|201\d|202[0-5])\b/g) || []).map(Number);
    if (years.length >= 2) {
      const validYears = years.filter(y => y >= 1995 && y <= 2024);
      if (validYears.length > 0) {
        const minYear = Math.min(...validYears);
        const currentYear = new Date().getFullYear();
        const diff = currentYear - minYear;
        if (diff >= 1 && diff <= 35) {
          return `${diff}+ Years`;
        }
      }
    }
  }

  if (rawProfile && rawProfile.experience_years && Number(rawProfile.experience_years) > 0) {
    return `${Math.round(Number(rawProfile.experience_years))}+ Years`;
  }
  if (rawProfile && rawProfile.exp && String(rawProfile.exp).trim().length > 0) {
    return String(rawProfile.exp);
  }

  const roleLower = String(role || '').toLowerCase();
  if (roleLower.includes('architect') || roleLower.includes('principal') || roleLower.includes('director')) return '12+ Years';
  if (roleLower.includes('lead') || roleLower.includes('manager') || roleLower.includes('staff')) return '9+ Years';
  if (roleLower.includes('sr.') || roleLower.includes('senior')) return '7+ Years';
  if (roleLower.includes('junior') || roleLower.includes('entry') || roleLower.includes('associate')) return '2+ Years';
  
  return '6+ Years';
}

/**
 * Appends an outbound RFC822 message to the IMAP "Sent" folder with the \Seen flag
 * so that emails sent via SMTP appear in Yahoo Webmail Sent tab (mail.yahoo.com/d/folders/2).
 */
export async function appendEmailToSentFolder({
  host = 'imap.mail.yahoo.com',
  port = 993,
  user = 'omkesh@coolsofttech.com',
  password,
  from,
  to,
  subject,
  text = '',
  html = ''
}) {
  if (!password) {
    console.warn('⚠️ Cannot append to Sent folder: No IMAP password provided.');
    return false;
  }

  // Yahoo SMTP natively saves sent emails into the Sent folder.
  // Skipping manual IMAP append avoids duplicate copies of sent emails.
  if (String(host).includes('yahoo') || String(host).includes('bizmail')) {
    return true;
  }

  const cleanPass = String(password).replace(/\s+/g, '');
  const cleanHost = host.includes('bizmail') ? 'imap.mail.yahoo.com' : host;

  return new Promise((resolve) => {
    let tagCounter = 1;
    let buffer = '';
    let socket = null;

    const cleanup = () => {
      try { if (socket && !socket.destroyed) socket.end(); } catch (_) {}
    };

    const timeout = setTimeout(() => {
      console.warn('⚠️ IMAP Append to Sent timed out after 10s');
      cleanup();
      resolve(false);
    }, 10000);

    try {
      socket = tls.connect(
        {
          host: cleanHost,
          port: parseInt(port) || 993,
          minVersion: 'TLSv1.2',
          rejectUnauthorized: false
        },
        () => {}
      );

      socket.setEncoding('utf8');

      const sendCmd = (cmd) => {
        const tag = `TAG${tagCounter++}`;
        return new Promise((res, rej) => {
          const onData = (data) => {
            buffer += data;
            if (buffer.includes(`${tag} OK`) || buffer.includes(`${tag} NO`) || buffer.includes(`${tag} BAD`)) {
              const out = buffer;
              buffer = '';
              socket.removeListener('data', onData);
              if (out.includes(`${tag} OK`)) res(out);
              else rej(new Error(out));
            }
          };
          socket.on('data', onData);
          socket.write(`${tag} ${cmd}\r\n`);
        });
      };

      socket.once('data', async (greeting) => {
        if (!greeting.includes('* OK')) {
          clearTimeout(timeout);
          cleanup();
          return resolve(false);
        }

        try {
          // 1. LOGIN
          await sendCmd(`LOGIN "${user}" "${cleanPass}"`);

          // 2. Build RFC822 message
          const toStr = Array.isArray(to) ? to.join(', ') : to;
          const fromStr = from.includes('<') ? from : `"${user}" <${user}>`;
          const rawMessage = [
            `From: ${fromStr}`,
            `To: ${toStr}`,
            `Subject: ${subject || 'Outreach from SmartHire ATS'}`,
            `Date: ${new Date().toUTCString()}`,
            `MIME-Version: 1.0`,
            `Content-Type: ${html ? 'text/html' : 'text/plain'}; charset=utf-8`,
            '',
            html || text || ''
          ].join('\r\n');

          const msgByteLen = Buffer.byteLength(rawMessage, 'utf8');
          const appendTag = `TAG${tagCounter++}`;

          const appendPromise = new Promise((res, rej) => {
            const onAppendData = (d) => {
              buffer += d;
              if (buffer.includes(`${appendTag} OK`) || buffer.includes(`${appendTag} NO`) || buffer.includes(`${appendTag} BAD`)) {
                const out = buffer;
                buffer = '';
                socket.removeListener('data', onAppendData);
                if (out.includes(`${appendTag} OK`)) res(out);
                else rej(new Error(out));
              }
            };
            socket.on('data', onAppendData);
          });

          // Write APPEND command with \Seen flag so it appears read in Sent folder
          socket.write(`${appendTag} APPEND "Sent" (\\Seen) {${msgByteLen}}\r\n`);
          setTimeout(() => {
            try { socket.write(rawMessage + '\r\n'); } catch (_) {}
          }, 250);

          await appendPromise;
          console.log(`✅ Outbound email successfully appended to Yahoo IMAP "Sent" folder for ${user}!`);

          await sendCmd('LOGOUT').catch(() => {});
          clearTimeout(timeout);
          cleanup();
          resolve(true);
        } catch (err) {
          console.warn('⚠️ IMAP Append error:', err.message);
          clearTimeout(timeout);
          cleanup();
          resolve(false);
        }
      });

      socket.on('error', (err) => {
        console.warn('⚠️ IMAP Append socket error:', err.message);
        clearTimeout(timeout);
        cleanup();
        resolve(false);
      });
    } catch (err) {
      clearTimeout(timeout);
      cleanup();
      resolve(false);
    }
  });
}

async function createImapClient({ host, port, user, password }) {
  const cleanPass = String(password).replace(/\s+/g, '');
  const cleanHost = String(host || 'imap.mail.yahoo.com').includes('bizmail') ? 'imap.mail.yahoo.com' : (host || 'imap.mail.yahoo.com');

  const client = await new Promise((resolve, reject) => {
    let tagCounter = 1;
    let buffer = '';
    let activeTag = null;
    let activeRegex = null;
    let currentResolver = null;
    let settled = false;

    const socket = tls.connect(
      {
        host: cleanHost,
        port: parseInt(port, 10) || 993,
        minVersion: 'TLSv1.2',
        rejectUnauthorized: false
      },
      () => {}
    );

    socket.setEncoding('utf8');

    socket.on('data', (data) => {
      if (!settled) return;
      buffer += data;
      if (currentResolver && activeRegex && activeRegex.test(buffer)) {
        const out = buffer;
        buffer = '';
        const fn = currentResolver;
        currentResolver = null;
        activeRegex = null;
        fn(out);
      }
    });

    socket.on('error', (err) => {
      if (currentResolver) {
        const fn = currentResolver;
        currentResolver = null;
        activeRegex = null;
        fn(null, err);
      }
      if (!settled) {
        settled = true;
        reject(err);
      }
    });

    const sendCommand = (cmd, timeoutMs = 15000) => {
      return new Promise((res, rej) => {
        const tag = `TAG${tagCounter++}`;
        activeTag = tag;
        activeRegex = new RegExp(`(?:^|\\r?\\n)${tag}\\s+(OK|NO|BAD)\\b`, 'm');
        buffer = '';
        const timer = setTimeout(() => {
          if (currentResolver) {
            currentResolver = null;
            activeRegex = null;
            rej(new Error(`IMAP command timed out after ${timeoutMs}ms: ${cmd.slice(0, 48)}`));
          }
        }, timeoutMs);
        currentResolver = (response, err) => {
          clearTimeout(timer);
          if (err) return rej(err);
          res(response);
        };
        socket.write(`${tag} ${cmd}\r\n`);
      });
    };

    const greetingTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { socket.destroy(); } catch (_) {}
        reject(new Error('IMAP connection timed out waiting for server greeting'));
      }
    }, 15000);

    const onInitialData = (data) => {
      if (data.includes('* OK')) {
        clearTimeout(greetingTimer);
        socket.removeListener('data', onInitialData);
        settled = true;
        resolve({ socket, sendCommand, getLastTag: () => activeTag });
      }
    };
    socket.on('data', onInitialData);
  });

  const safeUser = String(user).replace(/"/g, '');
  const safePass = cleanPass.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const loginRes = await client.sendCommand(`LOGIN "${safeUser}" "${safePass}"`, 15000);
  const lastTag = client.getLastTag();
  const failedLogin = !loginRes || new RegExp(`(?:^|\\r?\\n)${lastTag}\\s+(NO|BAD)\\b`, 'm').test(loginRes);
  if (failedLogin) {
    try { client.socket.end(); } catch (_) {}
    throw new Error(`IMAP Authentication failed for ${user}. Please check your App Password.`);
  }
  return client;
}

function parseHeaderMetadata(msgChunk = '') {
  const uidMatch = msgChunk.match(/UID\s+(\d+)/i);
  const uid = uidMatch ? uidMatch[1] : null;
  const isAlreadySeen = msgChunk.includes('\\Seen');

  // Unfold RFC822 folded header lines before regex extraction
  const unfolded = msgChunk.replace(/\r?\n[ \t]+/g, ' ');

  const subMatch = unfolded.match(/(?:^|\n)Subject:\s*([^\r\n]+)/i);
  const subject = subMatch ? decodeMimeWord(subMatch[1].trim()) : '';

  const fromMatch = unfolded.match(/(?:^|\n)From:\s*([^\r\n]+)/i);
  const fromRaw = fromMatch ? decodeMimeWord(fromMatch[1].trim()) : '';
  const emailMatch = fromRaw.match(/<([^>]+)>/) || fromRaw.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  const senderEmail = emailMatch ? emailMatch[1].toLowerCase().trim() : '';
  const senderName = (fromRaw.replace(/<[^>]+>/, '').replace(/"/g, '').trim() || senderEmail.split('@')[0] || 'Vendor')
    .replace(/^RE:\s*/i, '').trim();

  const dateMatch = unfolded.match(/(?:^|\n)Date:\s*([^\r\n]+)/i);
  const date = dateMatch ? dateMatch[1].trim() : new Date().toISOString();

  const lowerChunk = unfolded.toLowerCase();
  const hasAttachmentHint = lowerChunk.includes('boundary') ||
    lowerChunk.includes('filename') ||
    lowerChunk.includes('.pdf') ||
    lowerChunk.includes('.doc') ||
    lowerChunk.includes('multipart/mixed') ||
    lowerChunk.includes('multipart/related');

  const isRecruitmentRelated =
    lowerChunk.includes('resume') ||
    lowerChunk.includes('candidate') ||
    lowerChunk.includes('developer') ||
    lowerChunk.includes('engineer') ||
    lowerChunk.includes('architect') ||
    lowerChunk.includes('analyst') ||
    lowerChunk.includes('consultant') ||
    lowerChunk.includes('c2c') ||
    lowerChunk.includes('w2') ||
    lowerChunk.includes('hotlist') ||
    lowerChunk.includes('profile') ||
    lowerChunk.includes('submission') ||
    lowerChunk.includes('application') ||
    lowerChunk.includes('salesforce') ||
    lowerChunk.includes('python') ||
    lowerChunk.includes('java') ||
    lowerChunk.includes('cloud') ||
    lowerChunk.includes('devops') ||
    lowerChunk.includes('sap') ||
    lowerChunk.includes('data');

  return { uid, isAlreadySeen, subject, senderEmail, senderName, date, hasAttachmentHint, isRecruitmentRelated };
}

function extractLocationSnippet(text = '') {
  const m = String(text || '').match(/(?:location|current\s*location|based\s*in|relocat(?:e|ion))\s*[:\-]\s*([^\r\n|;,]{3,42})/i);
  if (m) {
    const loc = m[1].replace(/[*_]/g, '').trim();
    if (!/\b(open|yes|no|any|immediate|available)\b/i.test(loc) && loc.length >= 3) return loc;
  }
  const cityState = String(text || '').match(/\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?,\s*(?:AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC))\b/);
  if (cityState) return cityState[1];
  if (/\bremote\b/i.test(text)) return 'Remote / US';
  return 'Not Specified';
}

function deriveNameFromFilename(fn = '') {
  let base = String(fn || '').replace(/\.(pdf|docx?|doc)$/i, '');
  base = base.replace(/\b(?:resume|cv|curriculum|vitae|profile|dossier|final|updated|latest|new|hotlist|ats|atualizada|curriculo|currículo|copy)\b/gi, ' ');
  base = base.replace(/[_-]+/g, ' ').replace(/\(\d+\)/g, ' ').trim();
  base = base.replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  const stopWords = /^(of|for|by|with|the|and|to|in|at|developer|dev|engineer|eng|lead|architect|manager|analyst|specialist|admin|administrator|consultant|designer|tester|network|frontend|backend|fullstack|full|stack|cloud|devops|data|java|python|salesforce|sfdc|qa|sdet|dotnet|net|react|node|angular|sap|sql|ai|ml|c2c|w2|h1b|gc|usc|opt|cpt|ead|senior|sr|junior|jr|principal|staff|pt|en|us|br|usa|yrs|years|v\d+|u)$/i;
  const words = base
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, ''))
    .filter((w) => w.length >= 2 && !stopWords.test(w) && !/^\d+$/.test(w));
  if (words.length >= 1) {
    return words.slice(0, 3).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  }
  return '';
}

function extractBodyProfiles(cleanBody = '') {
  const bodyProfiles = [];
  if (!cleanBody) return bodyProfiles;
  const chunks = cleanBody.split(/(?:^|\n)\s*(?:\*?\s*\d+[.)]\s*\*?|\bCandidate\s+\d+[:\s])/i);
  if (chunks.length > 1) {
    for (let i = 1; i < chunks.length; i++) {
      const chunk = chunks[i].trim();
      const firstLine = chunk.split('\n')[0].trim();
      const nameRoleMatch = firstLine.match(/^\*?([A-Za-z\s]+?)\*?\s*[-–—:]\s*\*?([^\r\n*]+)/);
      const name = nameRoleMatch ? nameRoleMatch[1].replace(/[*_]/g, '').trim() : '';
      const role = nameRoleMatch ? nameRoleMatch[2].replace(/[*_]/g, '').trim() : '';
      const emailMatch = chunk.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
      const email = emailMatch ? emailMatch[1].toLowerCase().trim() : '';
      const phoneMatch = chunk.match(/(?:(?:\+?1\s*(?:[.-]\s*)?)?(?:\(\s*([2-9]\d{2})\s*\)|([2-9]\d{2}))\s*(?:[.-]\s*)?([2-9]\d{2})\s*(?:[.-]\s*)?(\d{4}))/);
      let candPhone = '';
      if (phoneMatch) {
        const area = phoneMatch[1] || phoneMatch[2];
        const mid = phoneMatch[3];
        const last = phoneMatch[4];
        if (area !== '555' && mid !== '010' && last !== '0000') {
          candPhone = `+1 (${area}) ${mid}-${last}`;
        }
      }
      const visaMatch = chunk.match(/Visa\s*:\s*([^\r\n]+)/i);
      const candVisa = visaMatch ? visaMatch[1].replace(/[*_]/g, '').trim() : '';
      const expMatch = chunk.match(/Experience\s*:\s*([^\r\n]+)/i);
      const candExp = expMatch ? expMatch[1].replace(/[*_]/g, '').trim() : '';
      if (name || email) bodyProfiles.push({ name, role, email, phone: candPhone, visa: candVisa, exp: candExp });
    }
  }
  return bodyProfiles;
}

async function parseMessageResumes({
  fullPayload,
  meta,
  folderLabel,
  saveAttachments = true,
  candidateDocsDir = null,
  hashIndex = null
}) {
  const { textBody: cleanBody, attachments } = parseMimeWithAttachments(fullPayload);
  const bodyProfiles = extractBodyProfiles(cleanBody);
  const parsedResumes = [];
  const candidateDocs = {};
  let detectedVisaFromDoc = '';
  const rawBufferEntries = [];

  for (const att of (attachments || [])) {
    const rawFn = att.filename || '';
    const lowerFn = rawFn.toLowerCase();
    const isDoc = lowerFn.endsWith('.pdf') || lowerFn.endsWith('.docx') || lowerFn.endsWith('.doc');
    const isIdDoc = (lowerFn.endsWith('.png') || lowerFn.endsWith('.jpg') || lowerFn.endsWith('.jpeg')) &&
      (lowerFn.includes('dl') || lowerFn.includes('license') || lowerFn.includes('visa') || lowerFn.includes('passport') || lowerFn.includes('i797') || lowerFn.includes('ead'));

    if (!isDoc && !isIdDoc) continue;

    const fullHash = att.content && att.content.length > 0 ? computeContentHash(att.content) : '';
    let safeName = rawFn.replace(/[^a-zA-Z0-9._-]/g, '_');
    let storageUrl = '';

    if (saveAttachments && att.content && att.content.length > 0) {
      const saved = persistSweptAttachment({
        buffer: att.content,
        filename: rawFn,
        contentType: att.contentType,
        candidateDocsDir,
        hashIndex
      });
      safeName = saved.safeName;
      storageUrl = saved.storageUrl;
    } else if (fullHash) {
      safeName = `${fullHash.slice(0, 16)}_${safeName.slice(-80)}`;
    }

    const docEntry = {
      title: att.filename,
      fileName: att.filename,
      uploadedOn: new Date().toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }),
      status: saveAttachments ? 'Uploaded' : 'Preview',
      size: `${Math.round((att.size || att.content?.length || 0) / 1024)} KB`,
      fileType: att.contentType,
      storageUrl,
      resumeText: ''
    };

    if (isDoc) {
      let resumeText = '';
      try {
        await new Promise((r) => setImmediate(r));
        if (lowerFn.endsWith('.pdf') || (att.contentType && att.contentType.includes('pdf'))) {
          if (att.content && att.content.length > 0 && att.content.length <= MAX_PDF_BYTES) {
            const pdfData = await pdfParse(att.content);
            resumeText = (pdfData && pdfData.text) ? pdfData.text.trim() : '';
          }
        } else if (lowerFn.endsWith('.docx') || (att.contentType && att.contentType.includes('wordprocessingml'))) {
          const res = await mammoth.extractRawText({ buffer: att.content });
          resumeText = (res && res.value) ? res.value.trim() : '';
        } else if (lowerFn.endsWith('.doc')) {
          try {
            const res = await mammoth.extractRawText({ buffer: att.content });
            resumeText = (res && res.value) ? res.value.trim() : '';
          } catch (_) {
            resumeText = att.content.toString('utf8').replace(/[^\x20-\x7E\r\n\t]/g, ' ').trim();
          }
        }
        await new Promise((r) => setImmediate(r));
      } catch (parseErr) {
        console.warn(`Resume parse notice ${att.filename}:`, parseErr.message);
      }

      docEntry.resumeText = resumeText;
      candidateDocs.resume = docEntry;
      const rSkills = extractSkillsAccurate(resumeText);
      const effectiveHash = fullHash || (resumeText ? computeContentHash(resumeText.toLowerCase().replace(/\s+/g, ' ').trim()) : '');

      parsedResumes.push({
        filename: att.filename,
        safeName,
        size: att.size || att.content?.length || 0,
        contentType: att.contentType,
        storageUrl,
        resumeText,
        skills: rSkills,
        docEntry,
        resumeHash: effectiveHash,
        rawBuffer: saveAttachments ? null : att.content
      });
    } else if (att.docCategory === 'dlFront') {
      candidateDocs.dlFront = docEntry;
      if (!candidateDocs.dl) candidateDocs.dl = docEntry;
    } else if (att.docCategory === 'dlBack') {
      candidateDocs.dlBack = docEntry;
    } else if (att.docCategory === 'visa') {
      candidateDocs.visa = docEntry;
      const vHint = extractVisaStatus('', lowerFn);
      if (vHint !== 'Not Specified') detectedVisaFromDoc = vHint;
    } else if (att.docCategory === 'id') {
      candidateDocs.id = docEntry;
    }
  }

  if (parsedResumes.length === 0) {
    return { candidates: [], hasCleanParse: false, rawBufferEntries: [] };
  }

  let candidateRoleFromSubject = String(meta.subject || '')
    .replace(/^(RE|FWD|FW)\s*:\s*/gi, '')
    .replace(/^Resume\s+for\s+/i, '')
    .replace(/^Confirmed\s*:\s*/i, '')
    .trim();
  if (candidateRoleFromSubject.length > 70) candidateRoleFromSubject = candidateRoleFromSubject.slice(0, 67) + '...';

  const hasCleanParse = parsedResumes.some((r) => r.resumeText && r.resumeText.trim().length >= 80);
  const candidates = [];

  for (let rIdx = 0; rIdx < parsedResumes.length; rIdx++) {
    const r = parsedResumes[rIdx];

    let matchedProfile = bodyProfiles.find((bp) => {
      if (!bp.name) return false;
      const parts = bp.name.toLowerCase().split(/\s+/).filter((p) => p.length >= 3);
      return parts.some((part) => r.filename.toLowerCase().includes(part));
    });
    if (!matchedProfile && bodyProfiles.length === parsedResumes.length) {
      matchedProfile = bodyProfiles[rIdx];
    }

    let candidateName = matchedProfile?.name || deriveNameFromFilename(r.filename) || '';
    if (!candidateName && r.resumeText) {
      const firstLines = r.resumeText.split('\n').map((l) => l.trim()).filter(Boolean);
      for (const line of firstLines.slice(0, 5)) {
        if (!line.includes('@') && !line.includes('http') && !/^(resume|curriculum|profile|summary|skills|objective)/i.test(line)) {
          const cleaned = line.replace(/[^a-zA-Z\s.-]/g, '').trim();
          const words = cleaned.split(/\s+/);
          if (words.length >= 2 && words.length <= 4 && words.every((w) => w.length >= 2)) {
            candidateName = words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
            break;
          }
        }
      }
    }
    if (!candidateName) candidateName = parsedResumes.length === 1 ? meta.senderName : `Candidate ${rIdx + 1}`;

    // Keep candidate email strictly separate from vendor sender email when possible
    let candidateEmail = matchedProfile?.email || '';
    if (!candidateEmail && r.resumeText) {
      const em = r.resumeText.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.(?:com|org|net|edu|io|in|co|us|gov|mil|ai))\b/i);
      if (em) candidateEmail = em[1].toLowerCase().trim();
    }

    let candidatePhone = matchedProfile?.phone || '';
    if (!candidatePhone && r.resumeText) {
      const pm = r.resumeText.match(/(?:(?:\+?1\s*(?:[.-]\s*)?)?(?:\(\s*([2-9]\d{2})\s*\)|([2-9]\d{2}))\s*(?:[.-]\s*)?([2-9]\d{2})\s*(?:[.-]\s*)?(\d{4}))/);
      if (pm) {
        const area = pm[1] || pm[2];
        const mid = pm[3];
        const last = pm[4];
        if (area !== '555' && mid !== '010' && last !== '0000') {
          candidatePhone = `+1 (${area}) ${mid}-${last}`;
        }
      }
    }

    let cRole = matchedProfile?.role ? matchedProfile.role.trim() : '';
    if (cRole && (/^[\d+\s().-]+$/.test(cRole) || cRole.includes('@') || cRole.length > 70)) cRole = '';
    if (!cRole && r.resumeText) {
      const firstLines = r.resumeText.split('\n').map((l) => l.trim()).filter(Boolean);
      for (const line of firstLines.slice(1, 6)) {
        if (line.includes('|') || /(engineer|developer|architect|manager|lead|analyst|specialist|administrator)/i.test(line)) {
          const potRole = line.split('|')[0].trim();
          if (!/^[\d+\s().-]+$/.test(potRole) && !potRole.includes('@') && potRole.length <= 60) {
            cRole = potRole;
            break;
          }
        }
      }
    }
    if (!cRole || /^[\d+\s().-]+$/.test(cRole) || cRole.includes('@')) {
      cRole = candidateRoleFromSubject || ((r.skills && r.skills.length > 0) ? `${r.skills[0]} Specialist` : 'IT Specialist');
    }

    const visaFromBodyOrResume = extractVisaStatus(
      `${matchedProfile?.visa || ''}\n${cleanBody.slice(0, 1200)}\n${r.resumeText}`,
      r.filename
    );
    const candidateVisa = visaFromBodyOrResume !== 'Not Specified'
      ? visaFromBodyOrResume
      : (detectedVisaFromDoc || 'Not Specified');

    const candidateLocation = extractLocationSnippet(`${cleanBody.slice(0, 1000)}\n${r.resumeText.slice(0, 1800)}`);
    const candidateExp = extractCandidateExperience(r.resumeText, cleanBody.slice(0, 600), matchedProfile, cRole);
    const isSpam = folderLabel === 'Bulk' || folderLabel === 'SPAM';
    const itemId = `sweep-${folderLabel}-${meta.uid || Date.now()}-${rIdx}`;

    const candidateObj = {
      itemId,
      name: candidateName,
      email: candidateEmail || '',
      phone: candidatePhone || '',
      subject: meta.subject,
      role: cRole,
      location: candidateLocation,
      skills: r.skills || [],
      date: meta.date,
      folder: isSpam ? 'SPAM' : String(folderLabel || 'INBOX').toUpperCase(),
      uid: meta.uid,
      isSpamRecovery: isSpam,
      resumeText: r.resumeText || '',
      resumeHash: r.resumeHash || '',
      needsManualReview: !r.resumeText || r.resumeText.trim().length < 80,
      attachmentName: r.filename,
      attachments: [r.filename],
      file: {
        original_name: r.filename,
        stored_name: r.safeName,
        size_bytes: r.size,
        mime_type: r.contentType,
        local_path: r.storageUrl
      },
      documents: { ...candidateDocs, resume: r.docEntry },
      legalDocs: { ...candidateDocs, resume: r.docEntry },
      visaStatus: candidateVisa,
      experience: candidateExp,
      vendorName: meta.senderName,
      vendorEmail: meta.senderEmail
    };

    candidates.push(candidateObj);
    if (!saveAttachments && r.rawBuffer) {
      rawBufferEntries.push({
        itemId,
        buffer: r.rawBuffer,
        filename: r.filename,
        contentType: r.contentType
      });
    }
  }

  return { candidates, hasCleanParse, rawBufferEntries };
}

/**
 * Pure Node.js TLS-based IMAP Scraper Client
 * Scans Inbox and Bulk (Spam), extracts accurate skills/visa/hash metadata,
 * persists processed UIDs across restarts, and marks \Seen ONLY after a clean parse.
 */
export async function scrapeResumesFromIMAP({
  host = 'imap.mail.yahoo.com',
  port = 993,
  user = 'omkesh@coolsofttech.com',
  password,
  folders = ['INBOX', 'SPAM'],
  maxEmails = 60,
  markAsRead = true
}) {
  if (!password) throw new Error('IMAP password or App Password is required.');

  const results = [];
  const candidateDocsDir = path.resolve(__dirname, '../uploads/candidate-docs');
  if (!fs.existsSync(candidateDocsDir)) fs.mkdirSync(candidateDocsDir, { recursive: true });
  const hashIndex = buildHashFileIndex(candidateDocsDir);
  const uidState = loadUidState();
  let uidStateDirty = false;

  const client = await createImapClient({ host, port, user, password });

  try {
    for (const rawFolder of folders) {
      const folder = normalizeImapFolder(rawFolder);
      const selectRes = await client.sendCommand(`SELECT "${folder}"`, 15000);
      if (!selectRes || new RegExp(`(?:^|\\r?\\n)${client.getLastTag()}\\s+(NO|BAD)\\b`, 'm').test(selectRes)) continue;

      const existsMatch = selectRes.match(/\*\s+(\d+)\s+EXISTS/i);
      const totalMessages = existsMatch ? parseInt(existsMatch[1], 10) : 0;
      if (totalMessages === 0) continue;

      const processedSet = new Set(uidState.processed[folder] || []);
      const failedSet = new Set(uidState.failed[folder] || []);

      const fetchStart = Math.max(1, totalMessages - maxEmails + 1);
      const fetchRange = `${fetchStart}:${totalMessages}`;
      const fetchRes = await client.sendCommand(
        `FETCH ${fetchRange} (UID FLAGS BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE CONTENT-TYPE)])`,
        20000
      );
      const rawMessages = fetchRes.split(/\*\s+\d+\s+FETCH/i).filter(Boolean);

      for (const msgChunk of rawMessages) {
        const meta = parseHeaderMetadata(msgChunk);
        if (!meta.senderEmail || meta.senderEmail === user.toLowerCase()) continue;
        if (meta.uid && processedSet.has(meta.uid)) continue;
        if (isObviousNoiseEmail(meta.subject, meta.senderEmail)) continue;
        if (!meta.isRecruitmentRelated && !meta.hasAttachmentHint) continue;

        let fullPayload = msgChunk;
        if (meta.uid && meta.hasAttachmentHint && !failedSet.has(meta.uid)) {
          try {
            const fullRes = await client.sendCommand(`UID FETCH ${meta.uid} (BODY.PEEK[])`, 20000);
            if (fullRes && fullRes.length > msgChunk.length) fullPayload = fullRes;
          } catch (fetchErr) {
            try {
              const retryRes = await client.sendCommand(`UID FETCH ${meta.uid} (BODY.PEEK[])`, 25000);
              if (retryRes && retryRes.length > msgChunk.length) fullPayload = retryRes;
            } catch (_) {
              failedSet.add(meta.uid);
              uidState.failed[folder] = Array.from(failedSet);
              uidStateDirty = true;
              continue;
            }
          }
        }

        const { candidates, hasCleanParse } = await parseMessageResumes({
          fullPayload,
          meta,
          folderLabel: folder,
          saveAttachments: true,
          candidateDocsDir,
          hashIndex
        });

        if (candidates.length === 0) continue;
        results.push(...candidates);

        // Only mark READ & record processed UID after a clean text extraction
        if (hasCleanParse && meta.uid) {
          processedSet.add(meta.uid);
          uidState.processed[folder] = Array.from(processedSet);
          uidStateDirty = true;
          if (markAsRead) {
            await client.sendCommand(`UID STORE ${meta.uid} +FLAGS (\\Seen)`, 10000).catch(() => {});
          }
        }
      }
    }

    await client.sendCommand('LOGOUT', 8000).catch(() => {});
  } finally {
    if (uidStateDirty) saveUidState(uidState);
    try { client.socket.end(); } catch (_) {}
  }

  // Sync vendor bench candidates into vendor_hotlists.json cleanly (no fake H-1B!)
  try {
    const vhFile = path.resolve(__dirname, '../vendor_hotlists.json');
    let existingHotlists = [];
    if (fs.existsSync(vhFile)) {
      existingHotlists = JSON.parse(fs.readFileSync(vhFile, 'utf8'));
    }
    let addedToHotlists = 0;
    for (const cand of results) {
      if (!cand.vendorEmail && !cand.email) continue;
      const cName = (cand.name || '').trim();
      const vEmail = (cand.vendorEmail || '').toLowerCase().trim();
      const cEmail = (cand.email || '').toLowerCase().trim();
      const exists = existingHotlists.some((ex) => {
        if (cEmail && ex.candidateEmail && ex.candidateEmail.toLowerCase() === cEmail) return true;
        if (ex.candidateName && ex.candidateName.toLowerCase() === cName.toLowerCase() && (ex.vendorEmail || '').toLowerCase() === vEmail) return true;
        return false;
      });
      if (!exists) {
        existingHotlists.unshift({
          id: `vh-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
          vendorName: cand.vendorName || 'Staffing Vendor',
          vendorCompany: cand.vendorName ? `${cand.vendorName} Agency` : 'Vendor Partner',
          vendorEmail: cand.vendorEmail || '',
          vendorPhone: cand.phone || '',
          candidateName: cName,
          role: cand.role || 'IT Specialist',
          candidateEmail: cand.email || '',
          candidatePhone: cand.phone || '',
          visa: cand.visaStatus || 'Not Specified',
          location: cand.location || 'Not Specified',
          experience: cand.experience || 'Not Specified',
          skills: cand.skills || [],
          rate: '$70/hr',
          relocation: 'Open',
          receivedDate: cand.date || new Date().toISOString(),
          sourceEmailSubject: cand.subject || 'Vendor Candidate Bench',
          attachmentName: cand.attachmentName || null,
          storageUrl: cand.file?.local_path || '',
          recruiterEmail: user || 'omkesh@coolsofttech.com',
          status: 'Available'
        });
        addedToHotlists++;
      }
    }
    if (addedToHotlists > 0) {
      fs.writeFileSync(vhFile, JSON.stringify(existingHotlists, null, 2));
    }
  } catch (_) {}

  console.log(`IMAP Scan completed. Parsed ${results.length} candidate profile(s).`);
  return results;
}

/**
 * Targeted Preview-First Yahoo Email Sweep.
 * Uses IMAP UID SEARCH (SINCE + optional keyword) and parses attachments strictly IN MEMORY
 * without writing files to disk or altering read/unread status until recruiter imports winners.
 */
export async function sweepResumesFromIMAP({
  host = 'imap.mail.yahoo.com',
  port = 993,
  user = 'omkesh@coolsofttech.com',
  password,
  folders = ['INBOX', 'SPAM'],
  keyword = '',
  sinceDays = 7,
  maxEmails = 100,
  onProgress = null,
  onItemParsed = null,
  shouldCancel = null
}) {
  if (!password) throw new Error('IMAP password or App Password is required.');

  const safeLimit = Math.max(10, Math.min(250, parseInt(maxEmails, 10) || 100));
  const safeDays = Math.max(1, Math.min(90, parseInt(sinceDays, 10) || 7));
  const sinceDateStr = formatImapDate(new Date(Date.now() - safeDays * 86400000));
  const kwClean = String(keyword || '').trim();
  const primarySearchTerm = kwClean
    ? kwClean.split(/[\s,;|]+/).map((t) => t.replace(/["\\]/g, '').trim()).find((t) => t.length >= 2) || ''
    : '';

  const emitProgress = (stage, extra = {}) => {
    if (typeof onProgress === 'function') {
      try { onProgress({ stage, stats: { ...stats }, ...extra }); } catch (_) {}
    }
  };
  const isCancelled = () => typeof shouldCancel === 'function' && Boolean(shouldCancel());

  const items = [];
  const attachmentBuffers = new Map();
  const stats = {
    foldersScanned: [],
    currentFolder: '',
    totalMailboxMessages: 0,
    searchMatches: 0,
    scannedHeaders: 0,
    matchedHeaders: 0,
    bodyFetchesDone: 0,
    bodyFetchBudget: safeLimit * (Array.isArray(folders) ? Math.max(1, folders.length) : 1),
    parsedResumes: 0,
    skippedNoise: 0,
    skippedNoAttachment: 0,
    failedFetches: 0,
    sinceDate: sinceDateStr,
    keyword: kwClean,
    usedFallbackScan: false,
    cancelled: false
  };

  emitProgress('connecting');
  const client = await createImapClient({ host, port, user, password });

  try {
    for (const rawFolder of folders) {
      if (isCancelled()) {
        stats.cancelled = true;
        break;
      }
      const folder = normalizeImapFolder(rawFolder);
      stats.currentFolder = folder;
      emitProgress('filtering', { message: `Scanning ${folder} folder headers...` });

      const selectRes = await client.sendCommand(`SELECT "${folder}"`, 15000);
      if (!selectRes || new RegExp(`(?:^|\\r?\\n)${client.getLastTag()}\\s+(NO|BAD)\\b`, 'm').test(selectRes)) continue;

      const existsMatch = selectRes.match(/\*\s+(\d+)\s+EXISTS/i);
      const totalMessages = existsMatch ? parseInt(existsMatch[1], 10) : 0;
      stats.foldersScanned.push(folder);
      stats.totalMailboxMessages += totalMessages;
      if (totalMessages === 0) continue;

      let targetUids = [];
      const trySearch = async (query) => {
        const res = await client.sendCommand(`UID SEARCH ${query}`, 20000);
        if (!res || new RegExp(`(?:^|\\r?\\n)${client.getLastTag()}\\s+(NO|BAD)\\b`, 'm').test(res)) return null;
        const m = res.match(/\*\s+SEARCH\s+([^\r\n]*)/i);
        if (!m || !m[1].trim()) return [];
        return m[1].trim().split(/\s+/).filter((u) => /^\d+$/.test(u));
      };

      if (primarySearchTerm) {
        const q1 = await trySearch(`SINCE ${sinceDateStr} SUBJECT "${primarySearchTerm}"`).catch(() => null);
        if (q1 && q1.length > 0) {
          targetUids = q1;
        } else {
          const q2 = await trySearch(`SINCE ${sinceDateStr}`).catch(() => null);
          if (q2 !== null) targetUids = q2;
        }
      } else {
        const q2 = await trySearch(`SINCE ${sinceDateStr}`).catch(() => null);
        if (q2 !== null) targetUids = q2;
      }

      const headerChunks = [];
      if (targetUids.length > 0) {
        const sliced = targetUids.slice(-safeLimit * 2);
        stats.searchMatches += sliced.length;
        for (let i = 0; i < sliced.length; i += 40) {
          if (isCancelled()) {
            stats.cancelled = true;
            break;
          }
          const uidSet = sliced.slice(i, i + 40).join(',');
          const hdrRes = await client.sendCommand(
            `UID FETCH ${uidSet} (UID FLAGS BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE CONTENT-TYPE)])`,
            20000
          ).catch(() => '');
          if (hdrRes) headerChunks.push(...hdrRes.split(/\*\s+\d+\s+FETCH/i).filter(Boolean));
          emitProgress('filtering');
        }
      } else {
        stats.usedFallbackScan = true;
        const windowSize = Math.min(totalMessages, Math.max(safeLimit * 2, 120));
        const startSeq = Math.max(1, totalMessages - windowSize + 1);
        for (let seq = startSeq; seq <= totalMessages; seq += 40) {
          if (isCancelled()) {
            stats.cancelled = true;
            break;
          }
          const endSeq = Math.min(totalMessages, seq + 39);
          const hdrRes = await client.sendCommand(
            `FETCH ${seq}:${endSeq} (UID FLAGS BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE CONTENT-TYPE)])`,
            20000
          ).catch(() => '');
          if (hdrRes) headerChunks.push(...hdrRes.split(/\*\s+\d+\s+FETCH/i).filter(Boolean));
          emitProgress('filtering');
        }
      }

      if (stats.cancelled) break;

      headerChunks.reverse();
      let folderBodyFetches = 0;

      for (const chunk of headerChunks) {
        if (isCancelled()) {
          stats.cancelled = true;
          break;
        }
        if (folderBodyFetches >= safeLimit) break;
        const meta = parseHeaderMetadata(chunk);
        if (!meta.uid || !meta.senderEmail || meta.senderEmail === user.toLowerCase()) continue;
        stats.scannedHeaders++;

        if (isObviousNoiseEmail(meta.subject, meta.senderEmail)) {
          stats.skippedNoise++;
          continue;
        }
        if (kwClean && !matchesKeywordTokens(`${meta.subject} ${meta.senderName} ${meta.senderEmail}`, kwClean)) {
          continue;
        }
        if (!meta.hasAttachmentHint) {
          stats.skippedNoAttachment++;
          continue;
        }
        stats.matchedHeaders++;
        folderBodyFetches++;
        stats.bodyFetchesDone++;
        emitProgress('parsing', { message: `Parsing ${folder} (${folderBodyFetches}/${safeLimit})...` });

        let fullPayload = '';
        try {
          fullPayload = await client.sendCommand(`UID FETCH ${meta.uid} (BODY.PEEK[])`, 20000);
        } catch (_) {
          stats.failedFetches++;
          continue;
        }
        if (!fullPayload || fullPayload.length <= chunk.length) {
          stats.failedFetches++;
          continue;
        }

        const { candidates, rawBufferEntries } = await parseMessageResumes({
          fullPayload,
          meta,
          folderLabel: folder,
          saveAttachments: false
        });

        if (candidates.length === 0) {
          stats.skippedNoAttachment++;
          continue;
        }

        items.push(...candidates);
        stats.parsedResumes += candidates.length;
        for (const bufEntry of rawBufferEntries) {
          attachmentBuffers.set(bufEntry.itemId, bufEntry);
        }
        if (typeof onItemParsed === 'function') {
          try { onItemParsed(candidates, { ...stats }, rawBufferEntries); } catch (_) {}
        }
        emitProgress('ranking');
      }
    }

    if (!stats.cancelled) {
      await client.sendCommand('LOGOUT', 8000).catch(() => {});
    }
  } finally {
    try { client.socket.end(); } catch (_) {}
  }

  emitProgress(stats.cancelled ? 'cancelled' : 'complete');
  return { items, stats, attachmentBuffers };
}
