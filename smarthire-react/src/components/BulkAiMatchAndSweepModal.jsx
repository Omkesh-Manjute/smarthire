import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'

// Crisp inline SVG icon set (zero decorative emojis / zero raw unicode symbols)
const SvgClose = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)

const SvgRadar = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19.07 4.93A10 10 0 0 0 6.99 3.34" />
    <path d="M4 6h.01" />
    <path d="M2.29 9.62A10 10 0 1 0 21.31 8.35" />
    <path d="M16.24 7.76A6 6 0 1 0 8.23 16.67" />
    <path d="M12 18h.01" />
    <path d="M17.99 11.66A6 6 0 0 1 15.77 16.67" />
    <circle cx="12" cy="12" r="2" />
    <path d="m13.41 10.59 5.66-5.66" />
  </svg>
)

const SvgLayers = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
)

const SvgSparkles = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9L12 3z" />
  </svg>
)

const SvgSearch = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)

const SvgDownload = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
)

const SvgMail = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
)

const SvgCheck = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

const SvgAlert = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)

const SvgCopy = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
)

const SvgPlus = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)

const ScoreRing = ({ score, color, isLight }) => {
  const numeric = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : 0
  const r = 28
  const c = 2 * Math.PI * r
  const offset = c - (numeric / 100) * c
  return (
    <div style={{ position: 'relative', width: 70, height: 70, flexShrink: 0 }}>
      <svg width="70" height="70" viewBox="0 0 70 70" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="35" cy="35" r={r} fill="none" stroke={isLight ? '#E2E8F0' : '#1E293B'} strokeWidth="6" />
        <circle
          cx="35"
          cy="35"
          r={r}
          fill="none"
          stroke={color || '#2563EB'}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1
      }}>
        <span style={{ fontSize: 16, fontWeight: 800, color: isLight ? '#0F172A' : '#F8FAFC', fontVariantNumeric: 'tabular-nums lining-nums' }}>
          {typeof score === 'number' ? `${numeric}%` : '--'}
        </span>
        <span style={{ fontSize: 8.5, fontWeight: 700, letterSpacing: '0.06em', color: isLight ? '#64748B' : '#94A3B8', textTransform: 'uppercase', marginTop: 2 }}>
          FIT
        </span>
      </div>
    </div>
  )
}

function cleanJobId(id) {
  return String(id || '').replace(/^J-/, '').replace(/^REQ-/, '').trim()
}

function deriveKeywordFromTitle(title = '') {
  const cleaned = String(title || '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/[-–—/|,]+/g, ' ')
    .replace(/\b(sr|senior|jr|junior|lead|principal|iii|ii|iv|v|1|2|3|4|5|remote|hybrid|onsite|state|contract|c2c|vita)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.split(' ').slice(0, 2).join(' ')
}

function formatShortDate(raw) {
  if (!raw) return '—'
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 12)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function csvCell(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ')
  if (/[",]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

function getScoreTone(score, isHardFailure) {
  if (score === null || score === undefined) return { text: '#64748B', bg: '#F1F5F9', bar: '#94A3B8', border: '#CBD5E1' }
  if (isHardFailure) return { text: '#B91C1C', bg: '#FEF2F2', bar: '#DC2626', border: '#FECACA' }
  if (score >= 85) return { text: '#047857', bg: '#ECFDF5', bar: '#059669', border: '#A7F3D0' }
  if (score >= 70) return { text: '#1D4ED8', bg: '#EFF6FF', bar: '#2563EB', border: '#BFDBFE' }
  if (score >= 50) return { text: '#B45309', bg: '#FFFBEB', bar: '#D97706', border: '#FDE68A' }
  return { text: '#B91C1C', bg: '#FEF2F2', bar: '#DC2626', border: '#FECACA' }
}

async function readJsonSafe(res) {
  const ct = String(res.headers.get('content-type') || '').toLowerCase()
  const raw = await res.text()
  if (ct.includes('application/json')) {
    try {
      return JSON.parse(raw)
    } catch (_) {
      throw new Error(`Invalid server response (HTTP ${res.status}). Please retry.`)
    }
  }
  if (/^\s*<!doctype|^\s*<html/i.test(raw)) {
    if (res.status === 504) throw new Error('Server gateway timed out (HTTP 504). Please retry or lower scan limit.')
    if (res.status === 502 || res.status === 503) throw new Error(`Server temporarily busy (HTTP ${res.status}). Please retry in a moment.`)
    throw new Error(`Unexpected HTML response from server (HTTP ${res.status}). Please retry.`)
  }
  try {
    return JSON.parse(raw)
  } catch (_) {
    throw new Error(raw.slice(0, 140) || `Request failed (HTTP ${res.status}).`)
  }
}

function mapServerStageToIdx(stage) {
  if (stage === 'connecting') return 0
  if (stage === 'filtering') return 1
  if (stage === 'parsing') return 2
  if (stage === 'ranking') return 3
  if (stage === 'complete' || stage === 'cancelled') return 4
  return -1
}

const SWEEP_STAGES = [
  'Connecting IMAP',
  'Filtering Headers',
  'Parsing Attachments',
  'Ranking Engine',
  'Complete'
]

export default function BulkAiMatchAndSweepModal({
  isOpen,
  onClose,
  initialMode = 'batch',
  candidatesPool = [],
  selectedCandidateIds = new Set(),
  openJobs = [],
  defaultReqId = '',
  recruiterEmail = 'omkesh@coolsofttech.com',
  isLight = true,
  onImportedCandidates,
  onOpenCandidate
}) {
  // All hooks declared unconditionally at top level (zero TDZ risk)
  const [mode, setMode] = useState(initialMode)
  const [targetReqId, setTargetReqId] = useState(defaultReqId || '')
  const [keyword, setKeyword] = useState('')
  const [sinceDays, setSinceDays] = useState(7)
  const [scanInbox, setScanInbox] = useState(true)
  const [scanSpam, setScanSpam] = useState(true)
  const [scanLimit, setScanLimit] = useState(100)

  const [batchMatches, setBatchMatches] = useState([])
  const [sweepMatches, setSweepMatches] = useState([])
  const [sweepId, setSweepId] = useState('')
  const [sweepStats, setSweepStats] = useState(null)
  const [lastJobMeta, setLastJobMeta] = useState(null)

  const [isRunning, setIsRunning] = useState(false)
  const [isDeepEnriching, setIsDeepEnriching] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [activeStageIdx, setActiveStageIdx] = useState(-1)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const [searchText, setSearchText] = useState('')
  const [minScore, setMinScore] = useState(0)
  const [fitFilter, setFitFilter] = useState('all')
  const [hideDuplicates, setHideDuplicates] = useState(false)
  const [sortBy, setSortBy] = useState('score')

  const [checkedIds, setCheckedIds] = useState(() => new Set())
  const [inspectedRow, setInspectedRow] = useState(null)
  const [singleEnrichingId, setSingleEnrichingId] = useState(null)
  const [progressText, setProgressText] = useState('')
  const pollTimerRef = useRef(null)

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => stopPolling()
  }, [stopPolling])

  const normalizedJobs = useMemo(() => {
    const seen = new Set()
    const list = []
    for (const j of (openJobs || [])) {
      if (!j) continue
      const cid = cleanJobId(j.id || j.reqId)
      if (!cid || seen.has(cid)) continue
      seen.add(cid)
      list.push({
        id: cid,
        title: j.title || j.positionTitle || `Requisition #${cid}`,
        client: j.client || j.customer || j.company || 'Direct Client',
        location: j.location || 'US',
        skills: Array.isArray(j.skills) ? j.skills : []
      })
    }
    return list
  }, [openJobs])

  const activeJob = useMemo(() => {
    const cid = cleanJobId(targetReqId)
    return normalizedJobs.find((j) => j.id === cid) || null
  }, [normalizedJobs, targetReqId])

  const batchSourceCandidates = useMemo(() => {
    if (selectedCandidateIds && selectedCandidateIds.size > 0) {
      const picked = (candidatesPool || []).filter((c) => {
        if (!c) return false
        return selectedCandidateIds.has(c.id) || selectedCandidateIds.has(c.candidate_id) || selectedCandidateIds.has(c.email)
      })
      if (picked.length > 0) return picked.slice(0, 500)
    }
    return (candidatesPool || []).slice(0, 200)
  }, [candidatesPool, selectedCandidateIds])

  const rawRows = mode === 'sweep' ? sweepMatches : batchMatches

  const filteredRows = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    const list = rawRows.filter((row) => {
      if (hideDuplicates && (row.duplicateInfo?.isDuplicateInBatch || row.duplicateInfo?.alreadyInDb)) {
        return false
      }
      if (row.score !== null && row.score < minScore) return false
      if (fitFilter === 'strong' && (row.score === null || row.score < 85)) return false
      if (fitFilter === 'good' && (row.score === null || row.score < 70)) return false
      if (fitFilter === 'partial' && (row.score === null || row.score < 50)) return false
      if (fitFilter === 'eligible' && row.isHardFailure) return false
      if (fitFilter === 'needs_review' && !row.needsManualReview) return false
      if (q) {
        const hay = [
          row.name, row.email, row.vendorName, row.vendorEmail, row.role,
          row.location, row.visaStatus, row.subject, ...(row.skills || []),
          ...(row.matchingSkills || []), ...(row.missingSkills || [])
        ].join(' ').toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const sorted = [...list]
    sorted.sort((a, b) => {
      if (sortBy === 'experience') return (b.experienceYears || 0) - (a.experienceYears || 0)
      if (sortBy === 'name') return String(a.name || '').localeCompare(String(b.name || ''))
      if (sortBy === 'date') return (new Date(b.date || 0).getTime() || 0) - (new Date(a.date || 0).getTime() || 0)
      const sa = typeof a.score === 'number' ? a.score : -1
      const sb = typeof b.score === 'number' ? b.score : -1
      if (sb !== sa) return sb - sa
      if (a.isHardFailure !== b.isHardFailure) return a.isHardFailure ? 1 : -1
      return (b.skills?.length || 0) - (a.skills?.length || 0)
    })
    return sorted
  }, [rawRows, searchText, minScore, fitFilter, hideDuplicates, sortBy])

  const kpis = useMemo(() => {
    const total = filteredRows.length
    const scoredRows = filteredRows.filter((r) => typeof r.score === 'number')
    const strong = scoredRows.filter((r) => r.score >= 85).length
    const good = scoredRows.filter((r) => r.score >= 70 && r.score < 85).length
    const eligible = filteredRows.filter((r) => !r.isHardFailure).length
    const dupes = filteredRows.filter((r) => r.duplicateInfo?.isDuplicateInBatch || r.duplicateInfo?.alreadyInDb).length
    const avgScore = scoredRows.length > 0
      ? Math.round(scoredRows.reduce((acc, r) => acc + r.score, 0) / scoredRows.length)
      : 0
    return { total, strong, good, eligible, dupes, avgScore, hasScores: scoredRows.length > 0 }
  }, [filteredRows])

  // Sync mode & default req when modal opens
  useEffect(() => {
    if (!isOpen) return
    setMode(initialMode || 'batch')
    setErrorMessage('')
    setStatusMessage('')
    setInspectedRow(null)
    if (defaultReqId && cleanJobId(defaultReqId) !== 'all') {
      setTargetReqId(cleanJobId(defaultReqId))
    } else if (!targetReqId && normalizedJobs.length > 0) {
      setTargetReqId(normalizedJobs[0].id)
    }
  }, [isOpen, initialMode, defaultReqId, normalizedJobs])

  // Run Stage 1 batch AI ranking
  const handleRunBatchMatch = useCallback(async (overrideReqId = null) => {
    const useReqId = cleanJobId(overrideReqId || targetReqId)
    if (!useReqId) {
      setErrorMessage('Please select an active requisition to score candidates against.')
      return
    }
    if (mode === 'batch' && batchSourceCandidates.length === 0) {
      setErrorMessage('No candidates available in the current pool.')
      return
    }

    setErrorMessage('')
    setStatusMessage('')
    setIsRunning(true)
    setActiveStageIdx(1)

    const t1 = setTimeout(() => setActiveStageIdx(2), 250)
    const t2 = setTimeout(() => setActiveStageIdx(3), 550)

    try {
      const payload = mode === 'sweep' && sweepId
        ? { sweepId, targetReqId: useReqId, useDeepAi: false }
        : {
            candidateIds: batchSourceCandidates.map((c) => c.id || c.candidate_id || c.email).filter(Boolean),
            targetReqId: useReqId,
            useDeepAi: false
          }

      const res = await fetch('/api/recruiter/ai-match-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await readJsonSafe(res)
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Batch matching failed')
      }

      if (mode === 'sweep') {
        setSweepMatches(data.matches || [])
      } else {
        setBatchMatches(data.matches || [])
      }
      setLastJobMeta({ id: data.jobId, title: data.jobTitle, client: data.jobClient, location: data.jobLocation })
      setActiveStageIdx(4)
      setCheckedIds(new Set())
      setStatusMessage(`Ranked ${data.totalMatched} profile(s) instantly via local matching engine (0 LLM calls used).`)
    } catch (err) {
      setActiveStageIdx(-1)
      setErrorMessage(err.message || 'Unable to complete batch match.')
    } finally {
      clearTimeout(t1)
      clearTimeout(t2)
      setIsRunning(false)
    }
  }, [targetReqId, mode, batchSourceCandidates, sweepId])

  // Run live async preview-first Yahoo IMAP keyword sweep with real-time polling (never hits 60s Nginx timeout)
  const handleRunYahooSweep = useCallback(async () => {
    const folders = []
    if (scanInbox) folders.push('INBOX')
    if (scanSpam) folders.push('SPAM')
    if (folders.length === 0) {
      setErrorMessage('Select at least one mailbox folder (Inbox or Spam).')
      return
    }

    stopPolling()
    setErrorMessage('')
    setStatusMessage('')
    setProgressText('Connecting to Yahoo IMAP...')
    setSweepMatches([])
    setIsRunning(true)
    setActiveStageIdx(0)

    try {
      const res = await fetch('/api/recruiter/email-sweep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recruiterEmail,
          keyword: keyword.trim(),
          sinceDays,
          folders,
          maxEmails: scanLimit,
          targetReqId: cleanJobId(targetReqId)
        })
      })
      const data = await readJsonSafe(res)
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Yahoo email sweep failed')
      }

      const activeId = data.sweepId || ''
      setSweepId(activeId)
      setSweepStats(data.stats || null)
      if (data.jobId) {
        setLastJobMeta({ id: data.jobId, title: data.jobTitle, client: data.jobClient })
      }
      setCheckedIds(new Set())

      // Backwards compatibility if server returned completed payload synchronously
      if (data.status && data.status !== 'running') {
        setSweepMatches(data.matches || [])
        setActiveStageIdx(4)
        setIsRunning(false)
        setProgressText('')
        setStatusMessage(
          `Scanned ${data.stats?.scannedHeaders || 0} email header(s), parsed ${data.stats?.parsedResumes || 0} resume attachment(s).`
        )
        return
      }

      const pollOnce = async () => {
        try {
          const pollRes = await fetch(`/api/recruiter/email-sweep/status/${encodeURIComponent(activeId)}`, {
            cache: 'no-store'
          })
          const pollData = await readJsonSafe(pollRes)
          if (!pollRes.ok || !pollData?.success) {
            throw new Error(pollData?.error || 'Lost connection to sweep status.')
          }
          setSweepStats(pollData.stats || null)
          setSweepMatches(pollData.matches || [])
          setActiveStageIdx(mapServerStageToIdx(pollData.stage))
          setProgressText(pollData.progressMessage || 'Scanning Yahoo IMAP...')
          if (pollData.jobId) {
            setLastJobMeta({ id: pollData.jobId, title: pollData.jobTitle, client: pollData.jobClient })
          }

          if (pollData.status === 'completed' || pollData.status === 'cancelled') {
            stopPolling()
            setIsRunning(false)
            setProgressText('')
            setStatusMessage(
              pollData.status === 'cancelled'
                ? `Sweep stopped — ${pollData.stats?.parsedResumes || 0} resume(s) parsed so far and ready to review/import.`
                : `Scanned ${pollData.stats?.scannedHeaders || 0} header(s), parsed ${pollData.stats?.parsedResumes || 0} resume(s). Zero disk written until you import winners.`
            )
          } else if (pollData.status === 'error') {
            stopPolling()
            setIsRunning(false)
            setActiveStageIdx(-1)
            setProgressText('')
            setErrorMessage(pollData.error || 'Yahoo email sweep failed.')
          }
        } catch (pollErr) {
          stopPolling()
          setIsRunning(false)
          setActiveStageIdx(-1)
          setProgressText('')
          setErrorMessage(pollErr.message || 'Sweep status check failed.')
        }
      }

      pollTimerRef.current = setInterval(pollOnce, 1500)
      pollOnce()
    } catch (err) {
      stopPolling()
      setActiveStageIdx(-1)
      setProgressText('')
      setIsRunning(false)
      setErrorMessage(err.message || 'Unable to sweep Yahoo inbox.')
    }
  }, [scanInbox, scanSpam, recruiterEmail, keyword, sinceDays, scanLimit, targetReqId, stopPolling])

  const handleCancelSweep = useCallback(async () => {
    if (!sweepId) return
    setProgressText('Stopping sweep cleanly...')
    try {
      await fetch(`/api/recruiter/email-sweep/cancel/${encodeURIComponent(sweepId)}`, { method: 'POST' })
    } catch (_) {}
  }, [sweepId])

  // Stage 2: Selective Groq Deep AI enrichment for Top 5 / selected / single row
  const handleRunDeepAi = useCallback(async (targetIds = [], topN = 5) => {
    const useReqId = cleanJobId(targetReqId)
    if (!useReqId) {
      setErrorMessage('Select an active requisition before running Deep AI analysis.')
      return
    }
    if (rawRows.length === 0) return

    const isSingle = targetIds.length === 1
    if (isSingle) setSingleEnrichingId(targetIds[0])
    else setIsDeepEnriching(true)
    setErrorMessage('')

    try {
      const payload = mode === 'sweep' && sweepId
        ? { sweepId, targetReqId: useReqId, useDeepAi: true, enrichIds: targetIds, enrichTopN: topN }
        : {
            candidateIds: rawRows.map((r) => r.candidateId || r.email).filter(Boolean),
            targetReqId: useReqId,
            useDeepAi: true,
            enrichIds: targetIds,
            enrichTopN: topN
          }

      const res = await fetch('/api/recruiter/ai-match-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await readJsonSafe(res)
      if (!res.ok || !data?.success) throw new Error(data?.error || 'Deep AI enrichment failed')

      const byId = new Map((data.matches || []).map((m) => [m.itemId, m]))
      const mergeList = (prev) => prev.map((row) => {
        const hit = byId.get(row.itemId) || (row.candidateId && (data.matches || []).find((m) => m.candidateId === row.candidateId))
        if (!hit || !hit.aiEnriched) return row
        return { ...row, ...hit }
      })

      if (mode === 'sweep') setSweepMatches(mergeList)
      else setBatchMatches(mergeList)

      if (inspectedRow) {
        const updated = (data.matches || []).find((m) => m.itemId === inspectedRow.itemId || (inspectedRow.candidateId && m.candidateId === inspectedRow.candidateId))
        if (updated) setInspectedRow((prev) => ({ ...prev, ...updated }))
      }

      setStatusMessage(`Deep AI executive analysis completed for ${data.enrichedCount || 0} finalist profile(s).`)
    } catch (err) {
      setErrorMessage(err.message || 'Deep AI enrichment failed.')
    } finally {
      setIsDeepEnriching(false)
      setSingleEnrichingId(null)
    }
  }, [targetReqId, rawRows, mode, sweepId, inspectedRow])

  // Import selected swept emails safely into Candidate Database (writes files by SHA-256 hash)
  const handleImportSelected = useCallback(async () => {
    if (mode !== 'sweep' || !sweepId) return
    const ids = checkedIds.size > 0
      ? Array.from(checkedIds)
      : filteredRows.filter((r) => !r.duplicateInfo?.alreadyInDb && (r.score === null || r.score >= 70)).map((r) => r.itemId)

    if (ids.length === 0) {
      setErrorMessage('Select at least one candidate row to import into Candidate Database.')
      return
    }

    setIsImporting(true)
    setErrorMessage('')
    try {
      const scoreMap = {}
      for (const r of sweepMatches) {
        if (typeof r.score === 'number') scoreMap[r.itemId] = r.score
      }
      const res = await fetch('/api/recruiter/email-sweep/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sweepId,
          itemIds: ids,
          targetReqId: cleanJobId(targetReqId),
          scoreMap
        })
      })
      const data = await readJsonSafe(res)
      if (!res.ok || !data?.success) throw new Error(data?.error || 'Import failed')

      const importedSet = new Set(ids)
      setSweepMatches((prev) => prev.map((r) => importedSet.has(r.itemId)
        ? { ...r, duplicateInfo: { ...(r.duplicateInfo || {}), alreadyInDb: true } }
        : r
      ))
      setCheckedIds(new Set())
      setStatusMessage(data.message || `Imported ${data.importedCount} candidate(s).`)
      if (typeof onImportedCandidates === 'function' && data.importedCount > 0) {
        onImportedCandidates(data.candidates || [])
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed importing swept candidates.')
    } finally {
      setIsImporting(false)
    }
  }, [mode, sweepId, checkedIds, filteredRows, sweepMatches, targetReqId, onImportedCandidates])

  const handleExportCsv = useCallback(() => {
    if (filteredRows.length === 0) return
    const headers = [
      'Rank', 'Candidate Name', 'Email', 'Phone', 'Vendor', 'Vendor Email',
      'Score', 'Fit Category', 'Eligibility', 'Experience', 'Visa Status', 'Location',
      'Matched Skills', 'Missing Skills', 'Extracted Skills', 'Duplicate Flag', 'Folder', 'Subject'
    ]
    const lines = [headers.join(',')]
    filteredRows.forEach((r, idx) => {
      const dupText = r.duplicateInfo?.alreadyInDb
        ? 'Already in DB'
        : r.duplicateInfo?.isDuplicateInBatch
          ? `Multi-Vendor (${r.duplicateInfo.duplicateCount})`
          : 'Unique'
      lines.push([
        idx + 1, r.name, r.email, r.phone, r.vendorName, r.vendorEmail,
        typeof r.score === 'number' ? `${r.score}%` : '', r.fitCategory, r.eligibilityStatus,
        r.experience, r.visaStatus, r.location,
        (r.matchingSkills || []).join(' | '),
        (r.missingSkills || []).join(' | '),
        (r.skills || []).join(' | '),
        dupText, r.folder || 'DB', r.subject || ''
      ].map(csvCell).join(','))
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `smarthire-${mode}-ranked-${cleanJobId(targetReqId) || 'pool'}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [filteredRows, mode, targetReqId])

  const toggleRowCheck = useCallback((id) => {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const toggleAllVisible = useCallback(() => {
    setCheckedIds((prev) => {
      if (prev.size === filteredRows.length && filteredRows.length > 0) return new Set()
      return new Set(filteredRows.map((r) => r.itemId))
    })
  }, [filteredRows])

  if (!isOpen) return null

  const palette = isLight
    ? {
        surface: '#FFFFFF',
        surfaceAlt: '#F8FAFC',
        border: '#CBD5E1',
        borderSoft: '#E2E8F0',
        text: '#0F172A',
        textMuted: '#475569',
        textSubtle: '#64748B',
        headerBg: '#F1F5F9',
        rowHover: '#EFF6FF',
        rowAlt: '#F8FAFC',
        inputBg: '#FFFFFF'
      }
    : {
        surface: '#0F172A',
        surfaceAlt: '#111827',
        border: '#334155',
        borderSoft: '#1E293B',
        text: '#F8FAFC',
        textMuted: '#CBD5E1',
        textSubtle: '#94A3B8',
        headerBg: '#1E293B',
        rowHover: 'rgba(37, 99, 235, 0.16)',
        rowAlt: '#0B1220',
        inputBg: '#0B1220'
      }

  const allVisibleChecked = filteredRows.length > 0 && checkedIds.size === filteredRows.length

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(2, 6, 23, 0.72)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
      onClick={onClose}
    >
      <style>{`
        @keyframes shPulseSlide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
        .sh-bulk-row:hover td {
          background-color: ${palette.rowHover} !important;
        }
      `}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1460px, 97vw)',
          height: '92vh',
          backgroundColor: palette.surface,
          borderRadius: 14,
          border: `1px solid ${isLight ? '#94A3B8' : '#334155'}`,
          boxShadow: '0 28px 80px rgba(2, 6, 23, 0.45)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* Top specular accent line */}
        <div style={{
          height: 3,
          background: 'linear-gradient(90deg, #0EA5E9 0%, #2563EB 45%, #4F46E5 100%)',
          flexShrink: 0
        }} />

        {/* Futuristic Enterprise Command Header */}
        <div style={{
          background: 'linear-gradient(135deg, #0B1220 0%, #111C33 65%, #16223E 100%)',
          color: '#F8FAFC',
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
          borderBottom: '1px solid rgba(148, 163, 184, 0.18)',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 9,
              background: 'rgba(37, 99, 235, 0.22)',
              border: '1px solid rgba(96, 165, 250, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#93C5FD'
            }}>
              {mode === 'sweep' ? <SvgRadar size={18} /> : <SvgLayers size={18} />}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>SmartHire Bulk Match Command Center</span>
                <span style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  padding: '2px 7px',
                  borderRadius: 4,
                  backgroundColor: 'rgba(14, 165, 233, 0.18)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  color: '#7DD3FC'
                }}>
                  2-Stage Engine
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>
                Stage 1 instant deterministic ranking across up to 500 profiles · Stage 2 selective Groq deep analysis on finalists
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Mode Switcher */}
            <div style={{
              display: 'flex',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.24)',
              borderRadius: 8,
              padding: 3,
              gap: 3
            }}>
              {[
                { id: 'batch', label: `Batch AI Match (${batchSourceCandidates.length})`, icon: <SvgLayers size={13} /> },
                { id: 'sweep', label: 'Yahoo Email Sweep', icon: <SvgRadar size={13} /> }
              ].map((tab) => {
                const active = mode === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => { setMode(tab.id); setInspectedRow(null); setCheckedIds(new Set()); setErrorMessage('') }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                      borderRadius: 6,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 11.5,
                      fontWeight: 600,
                      backgroundColor: active ? '#2563EB' : 'transparent',
                      color: active ? '#FFFFFF' : '#CBD5E1',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              style={{
                width: 32,
                height: 32,
                borderRadius: 7,
                backgroundColor: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(148,163,184,0.22)',
                color: '#E2E8F0',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <SvgClose />
            </button>
          </div>
        </div>

        {/* Control Deck: Requisition + Sweep Parameters */}
        <div style={{
          padding: '12px 20px',
          backgroundColor: palette.surfaceAlt,
          borderBottom: `1px solid ${palette.borderSoft}`,
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 270, flex: '1 1 280px', maxWidth: 420 }}>
            <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: palette.textSubtle }}>
              Target Active Requisition
            </label>
            <select
              value={targetReqId}
              onChange={(e) => {
                const nextId = e.target.value
                setTargetReqId(nextId)
                if (mode === 'sweep' && !keyword.trim() && nextId) {
                  const jobObj = normalizedJobs.find((j) => j.id === cleanJobId(nextId))
                  if (jobObj) setKeyword(deriveKeywordFromTitle(jobObj.title))
                }
              }}
              style={{
                padding: '7px 10px',
                borderRadius: 7,
                border: `1px solid ${palette.border}`,
                backgroundColor: palette.inputBg,
                color: palette.text,
                fontSize: 12.5,
                fontWeight: 600,
                outline: 'none'
              }}
            >
              <option value="">Select Requisition...</option>
              {normalizedJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  #{j.id} · {j.title} ({j.client})
                </option>
              ))}
            </select>
          </div>

          {mode === 'sweep' && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 185, flex: '1 1 200px', maxWidth: 260 }}>
                <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: palette.textSubtle }}>
                  Subject / Vendor Keyword
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: palette.textSubtle, display: 'flex' }}>
                    <SvgSearch size={13} />
                  </span>
                  <input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="e.g. Salesforce, Python"
                    onKeyDown={(e) => { if (e.key === 'Enter' && !isRunning) handleRunYahooSweep() }}
                    style={{
                      width: '100%',
                      padding: '7px 10px 7px 30px',
                      borderRadius: 7,
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.inputBg,
                      color: palette.text,
                      fontSize: 12.5,
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: palette.textSubtle }}>
                  Window
                </label>
                <div style={{ display: 'flex', gap: 4 }}>
                  {[3, 7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSinceDays(d)}
                      style={{
                        padding: '6px 9px',
                        borderRadius: 6,
                        border: `1px solid ${sinceDays === d ? '#2563EB' : palette.border}`,
                        backgroundColor: sinceDays === d ? '#2563EB' : palette.inputBg,
                        color: sinceDays === d ? '#FFFFFF' : palette.textMuted,
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {d}D
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: palette.textSubtle }}>
                  Folders
                </label>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => setScanInbox((v) => !v)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      border: `1px solid ${scanInbox ? '#059669' : palette.border}`,
                      backgroundColor: scanInbox ? (isLight ? '#ECFDF5' : 'rgba(5,150,105,0.2)') : palette.inputBg,
                      color: scanInbox ? '#047857' : palette.textSubtle,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Inbox
                  </button>
                  <button
                    type="button"
                    onClick={() => setScanSpam((v) => !v)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      border: `1px solid ${scanSpam ? '#D97706' : palette.border}`,
                      backgroundColor: scanSpam ? (isLight ? '#FFFBEB' : 'rgba(217,119,6,0.2)') : palette.inputBg,
                      color: scanSpam ? '#B45309' : palette.textSubtle,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Spam
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: palette.textSubtle }}>
                  Max
                </label>
                <select
                  value={scanLimit}
                  onChange={(e) => setScanLimit(parseInt(e.target.value, 10))}
                  style={{
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: `1px solid ${palette.border}`,
                    backgroundColor: palette.inputBg,
                    color: palette.text,
                    fontSize: 11.5,
                    fontWeight: 700
                  }}
                >
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={200}>200</option>
                </select>
              </div>
            </>
          )}

          {/* Primary Action Button */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, marginLeft: 'auto', alignSelf: 'flex-end' }}>
            {mode === 'sweep' && sweepId && sweepMatches.length > 0 && (
              <button
                type="button"
                disabled={isRunning || !targetReqId}
                onClick={() => handleRunBatchMatch()}
                style={{
                  padding: '8px 13px',
                  borderRadius: 7,
                  border: `1px solid ${palette.border}`,
                  backgroundColor: palette.inputBg,
                  color: palette.text,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: isRunning ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <SvgLayers size={13} />
                <span>Re-Rank Sweep</span>
              </button>
            )}

            {mode === 'sweep' && isRunning && sweepId && (
              <button
                type="button"
                onClick={handleCancelSweep}
                style={{
                  padding: '8px 13px',
                  borderRadius: 7,
                  border: '1px solid #DC2626',
                  backgroundColor: isLight ? '#FEF2F2' : 'rgba(220,38,38,0.2)',
                  color: '#B91C1C',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Stop Scan
              </button>
            )}

            <button
              type="button"
              disabled={isRunning || (mode === 'batch' && !targetReqId)}
              onClick={mode === 'sweep' ? handleRunYahooSweep : () => handleRunBatchMatch()}
              style={{
                padding: '8px 16px',
                borderRadius: 7,
                border: 'none',
                background: isRunning
                  ? '#475569'
                  : 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: isRunning ? 'wait' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.28)'
              }}
            >
              {mode === 'sweep' ? <SvgRadar size={14} /> : <SvgLayers size={14} />}
              <span>
                {isRunning
                  ? (mode === 'sweep' ? 'Scanning Yahoo IMAP...' : 'Ranking Profiles...')
                  : (mode === 'sweep' ? 'Scan & Rank Live' : `Run Batch Match (${batchSourceCandidates.length})`)}
              </span>
            </button>
          </div>
        </div>

        {/* Animated Multi-Stage Pipeline Telemetry Bar */}
        {(isRunning || activeStageIdx >= 0) && (
          <div style={{
            padding: '7px 20px',
            backgroundColor: isLight ? '#F8FAFC' : '#0B1220',
            borderBottom: `1px solid ${palette.borderSoft}`,
            flexShrink: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                {SWEEP_STAGES.map((label, idx) => {
                  const done = activeStageIdx > idx || (!isRunning && activeStageIdx === 4 && idx === 4)
                  const active = isRunning && activeStageIdx === idx
                  return (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: done || active ? 700 : 500, color: done ? '#059669' : active ? '#2563EB' : palette.textSubtle }}>
                      <span style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: done ? '#059669' : active ? '#2563EB' : (isLight ? '#E2E8F0' : '#1E293B'),
                        color: done || active ? '#FFFFFF' : palette.textSubtle,
                        fontSize: 8.5
                      }}>
                        {done ? <SvgCheck size={9} /> : idx + 1}
                      </span>
                      <span>{label}</span>
                    </div>
                  )
                })}
              </div>
              {sweepStats && mode === 'sweep' && (
                <div style={{ fontSize: 11, color: palette.textSubtle, fontVariantNumeric: 'tabular-nums' }}>
                  {progressText ? `${progressText} · ` : ''}
                  Mailbox: {sweepStats.totalMailboxMessages?.toLocaleString()} · Headers: {sweepStats.scannedHeaders} · Parsed: {sweepStats.parsedResumes || 0} · Failed: {sweepStats.failedFetches}
                </div>
              )}
            </div>
            {isRunning && (
              <div style={{ height: 2, marginTop: 6, backgroundColor: isLight ? '#E2E8F0' : '#1E293B', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: '35%', height: '100%', background: 'linear-gradient(90deg, #0EA5E9, #2563EB, #4F46E5)', animation: 'shPulseSlide 1.2s ease-in-out infinite' }} />
              </div>
            )}
          </div>
        )}

        {/* Inline Status / Error Banner */}
        {(errorMessage || statusMessage) && (
          <div style={{
            padding: '7px 20px',
            backgroundColor: errorMessage ? (isLight ? '#FEF2F2' : 'rgba(220,38,38,0.16)') : (isLight ? '#ECFDF5' : 'rgba(5,150,105,0.16)'),
            borderBottom: `1px solid ${errorMessage ? '#FECACA' : '#A7F3D0'}`,
            color: errorMessage ? '#B91C1C' : '#047857',
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0
          }}>
            {errorMessage ? <SvgAlert size={14} /> : <SvgCheck size={14} />}
            <span>{errorMessage || statusMessage}</span>
          </div>
        )}

        {/* Reactive KPI Telemetry Strip */}
        {rawRows.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
            gap: 8,
            padding: '10px 20px',
            backgroundColor: palette.surface,
            borderBottom: `1px solid ${palette.borderSoft}`,
            flexShrink: 0
          }}>
            {[
              { label: 'Analyzed', val: kpis.total, accent: '#2563EB' },
              { label: 'Strong Fit (85+)', val: kpis.strong, accent: '#059669' },
              { label: 'Good Fit (70-84)', val: kpis.good, accent: '#0284C7' },
              { label: 'Eligible', val: kpis.eligible, accent: '#0D9488' },
              { label: 'Dupes Flagged', val: kpis.dupes, accent: '#D97706' },
              { label: 'Avg Match Score', val: kpis.hasScores ? `${kpis.avgScore}%` : '--', accent: '#4F46E5' }
            ].map((item) => (
              <div key={item.label} style={{
                padding: '7px 12px',
                borderRadius: 7,
                border: `1px solid ${palette.borderSoft}`,
                backgroundColor: palette.surfaceAlt,
                borderTop: `2px solid ${item.accent}`
              }}>
                <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: palette.textSubtle }}>
                  {item.label}
                </div>
                <div style={{ fontSize: 17, fontWeight: 800, color: palette.text, fontVariantNumeric: 'tabular-nums lining-nums', marginTop: 1 }}>
                  {item.val}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filter & Action Toolbar */}
        {rawRows.length > 0 && (
          <div style={{
            padding: '9px 20px',
            backgroundColor: palette.surface,
            borderBottom: `1px solid ${palette.borderSoft}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            flexShrink: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ position: 'relative', width: 210 }}>
                <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: palette.textSubtle, display: 'flex' }}>
                  <SvgSearch size={13} />
                </span>
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Filter name, skill, vendor..."
                  style={{
                    width: '100%',
                    padding: '5px 8px 5px 28px',
                    borderRadius: 6,
                    border: `1px solid ${palette.border}`,
                    backgroundColor: palette.inputBg,
                    color: palette.text,
                    fontSize: 12,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 3, backgroundColor: palette.surfaceAlt, padding: 3, borderRadius: 6, border: `1px solid ${palette.borderSoft}` }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'strong', label: '85+' },
                  { id: 'good', label: '70+' },
                  { id: 'partial', label: '50+' },
                  { id: 'eligible', label: 'Eligible' },
                  { id: 'needs_review', label: 'Parse Flag' }
                ].map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => setFitFilter(fp.id)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 4,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 11,
                      fontWeight: 700,
                      backgroundColor: fitFilter === fp.id ? '#2563EB' : 'transparent',
                      color: fitFilter === fp.id ? '#FFFFFF' : palette.textMuted
                    }}
                  >
                    {fp.label}
                  </button>
                ))}
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: palette.textMuted }}>
                <span>Min {minScore}%</span>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={minScore}
                  onChange={(e) => setMinScore(parseInt(e.target.value, 10))}
                  style={{ width: 76, accentColor: '#2563EB', cursor: 'pointer' }}
                />
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: palette.textMuted, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={hideDuplicates}
                  onChange={(e) => setHideDuplicates(e.target.checked)}
                  style={{ accentColor: '#2563EB' }}
                />
                <span>Hide Dupes</span>
              </label>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  padding: '4px 8px',
                  borderRadius: 6,
                  border: `1px solid ${palette.border}`,
                  backgroundColor: palette.inputBg,
                  color: palette.text,
                  fontSize: 11,
                  fontWeight: 600
                }}
              >
                <option value="score">Sort: Score</option>
                <option value="experience">Sort: Experience</option>
                <option value="date">Sort: Date</option>
                <option value="name">Sort: Name</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <button
                type="button"
                disabled={isDeepEnriching || !targetReqId}
                onClick={() => handleRunDeepAi(checkedIds.size > 0 ? Array.from(checkedIds) : [], checkedIds.size > 0 ? 15 : 5)}
                style={{
                  padding: '5px 11px',
                  borderRadius: 6,
                  border: '1px solid #4F46E5',
                  backgroundColor: isLight ? '#EEF2FF' : 'rgba(79,70,229,0.22)',
                  color: isLight ? '#4338CA' : '#C7D2FE',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: isDeepEnriching ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <SvgSparkles size={13} />
                <span>
                  {isDeepEnriching
                    ? 'Running Deep AI...'
                    : checkedIds.size > 0
                      ? `Deep AI Selected (${Math.min(15, checkedIds.size)})`
                      : 'Deep AI Top 5'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                style={{
                  padding: '5px 11px',
                  borderRadius: 6,
                  border: `1px solid ${palette.border}`,
                  backgroundColor: palette.inputBg,
                  color: palette.text,
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5
                }}
              >
                <SvgDownload size={13} />
                <span>Export CSV</span>
              </button>

              {mode === 'sweep' && (
                <button
                  type="button"
                  disabled={isImporting}
                  onClick={handleImportSelected}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 6,
                    border: 'none',
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: isImporting ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <SvgPlus size={13} />
                  <span>
                    {isImporting
                      ? 'Importing...'
                      : checkedIds.size > 0
                        ? `Import Selected (${checkedIds.size})`
                        : 'Import Strong Fits (70+)'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Workspace: Excel-Style Grid + Slide-Over Inspector */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden', position: 'relative' }}>
          <div style={{ flex: 1, overflow: 'auto', minWidth: 0 }}>
            {rawRows.length === 0 ? (
              <div style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 36,
                textAlign: 'center',
                color: palette.textSubtle
              }}>
                <div style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  backgroundColor: isLight ? '#EFF6FF' : 'rgba(37,99,235,0.16)',
                  border: `1px solid ${isLight ? '#BFDBFE' : 'rgba(59,130,246,0.3)'}`,
                  color: '#2563EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14
                }}>
                  {mode === 'sweep' ? <SvgRadar size={26} /> : <SvgLayers size={26} />}
                </div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: palette.text }}>
                  {mode === 'sweep'
                    ? 'Ready to sweep Yahoo Inbox & Spam for resume attachments'
                    : `Ready to batch-rank ${batchSourceCandidates.length} candidate(s)`}
                </div>
                <div style={{ fontSize: 12.5, maxWidth: 540, marginTop: 6, lineHeight: 1.5 }}>
                  {mode === 'sweep'
                    ? 'Enter a keyword (e.g. "Salesforce"), choose your timeframe (3D-30D), and run Scan & Rank Live. Attachments are parsed in memory without saving bloat to disk or changing Yahoo read status until you import winners.'
                    : 'Choose an active requisition above and click Run Batch Match. Stage 1 computes exact match scores, skills matrices, and eligibility gates locally in milliseconds — then click Deep AI Top 5 for Groq executive notes and screening questions.'}
                </div>
                {activeJob && (
                  <div style={{
                    marginTop: 14,
                    padding: '6px 14px',
                    borderRadius: 999,
                    backgroundColor: palette.surfaceAlt,
                    border: `1px solid ${palette.border}`,
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: palette.textMuted
                  }}>
                    Selected: Req #{activeJob.id} · {activeJob.title} · {activeJob.skills.length} JD skill(s)
                  </div>
                )}
              </div>
            ) : (
              <table style={{
                width: '100%',
                minWidth: 1160,
                borderCollapse: 'collapse',
                fontSize: 11.5,
                textAlign: 'left',
                tableLayout: 'fixed'
              }}>
                <thead>
                  <tr style={{
                    backgroundColor: palette.headerBg,
                    color: isLight ? '#334155' : '#CBD5E1',
                    fontSize: 10,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}>
                    <th style={{ width: 34, padding: '8px 6px', textAlign: 'center', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>
                      <input
                        type="checkbox"
                        checked={allVisibleChecked}
                        onChange={toggleAllVisible}
                        style={{ cursor: 'pointer', accentColor: '#2563EB' }}
                      />
                    </th>
                    <th style={{ width: 38, padding: '8px 6px', textAlign: 'center', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>#</th>
                    <th style={{ width: 195, padding: '8px 9px', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Candidate / Vendor</th>
                    <th style={{ width: 92, padding: '8px 8px', textAlign: 'center', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Score</th>
                    <th style={{ width: 120, padding: '8px 8px', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Fit / Gate</th>
                    <th style={{ width: 205, padding: '8px 8px', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Matched / Extracted Skills</th>
                    <th style={{ width: 150, padding: '8px 8px', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Missing Skills</th>
                    <th style={{ width: 150, padding: '8px 8px', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Exp / Visa / Loc</th>
                    <th style={{ width: 105, padding: '8px 8px', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Status / Dup</th>
                    <th style={{ width: 82, padding: '8px 6px', textAlign: 'center', border: `1px solid ${palette.border}`, position: 'sticky', top: 0, zIndex: 5, backgroundColor: palette.headerBg }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, idx) => {
                    const tone = getScoreTone(row.score, row.isHardFailure)
                    const rowBg = idx % 2 === 0 ? palette.surface : palette.rowAlt
                    const isSelected = checkedIds.has(row.itemId)
                    const isInspected = inspectedRow?.itemId === row.itemId
                    const matchedOrExtracted = (row.matchingSkills && row.matchingSkills.length > 0)
                      ? row.matchingSkills
                      : (row.skills || [])
                    return (
                      <tr
                        key={row.itemId}
                        className="sh-bulk-row"
                        onClick={() => setInspectedRow(row)}
                        style={{
                          cursor: 'pointer',
                          backgroundColor: isInspected ? palette.rowHover : rowBg
                        }}
                      >
                        <td
                          onClick={(e) => { e.stopPropagation(); toggleRowCheck(row.itemId) }}
                          style={{ padding: '7px 6px', textAlign: 'center', border: `1px solid ${palette.border}`, verticalAlign: 'middle' }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            style={{ cursor: 'pointer', accentColor: '#2563EB' }}
                          />
                        </td>
                        <td style={{ padding: '7px 6px', textAlign: 'center', border: `1px solid ${palette.border}`, color: palette.textSubtle, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {idx + 1}
                        </td>
                        <td style={{ padding: '7px 9px', border: `1px solid ${palette.border}`, overflow: 'hidden' }}>
                          <div style={{ fontWeight: 700, color: palette.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span>{row.name}</span>
                            {row.aiEnriched && (
                              <span title="Deep AI Enriched" style={{ color: '#4F46E5', display: 'inline-flex', flexShrink: 0 }}>
                                <SvgSparkles size={11} />
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 10.5, color: palette.textSubtle, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
                            {row.vendorName || row.vendorEmail || row.email || row.role}
                          </div>
                          <div style={{ fontSize: 9.5, color: palette.textSubtle, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {row.folder ? `${row.folder} · ${formatShortDate(row.date)}` : formatShortDate(row.date)}
                          </div>
                        </td>
                        <td style={{ padding: '7px 8px', textAlign: 'center', border: `1px solid ${palette.border}`, verticalAlign: 'middle' }}>
                          <div style={{
                            display: 'inline-block',
                            padding: '2px 7px',
                            borderRadius: 4,
                            backgroundColor: tone.bg,
                            border: `1px solid ${tone.border}`,
                            color: tone.text,
                            fontWeight: 800,
                            fontSize: 12,
                            fontVariantNumeric: 'tabular-nums lining-nums'
                          }}>
                            {typeof row.score === 'number' ? `${row.score}%` : '--'}
                          </div>
                          {typeof row.score === 'number' && (
                            <div style={{ height: 3, width: '100%', backgroundColor: isLight ? '#E2E8F0' : '#1E293B', borderRadius: 2, marginTop: 4, overflow: 'hidden' }}>
                              <div style={{ width: `${row.score}%`, height: '100%', backgroundColor: tone.bar }} />
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '7px 8px', border: `1px solid ${palette.border}`, overflow: 'hidden' }}>
                          <div style={{ fontWeight: 700, color: tone.text, fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {row.fitCategory}
                          </div>
                          <div style={{ fontSize: 10, color: row.isHardFailure ? '#B91C1C' : palette.textSubtle, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {row.isHardFailure ? 'Hard Gate Fail' : row.recommendation}
                          </div>
                        </td>
                        <td style={{ padding: '6px 8px', border: `1px solid ${palette.border}`, overflow: 'hidden' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                            {matchedOrExtracted.slice(0, 4).map((sk, sIdx) => (
                              <span key={sIdx} style={{
                                padding: '1px 5px',
                                borderRadius: 3,
                                backgroundColor: isLight ? '#ECFDF5' : 'rgba(5,150,105,0.18)',
                                border: `1px solid ${isLight ? '#A7F3D0' : 'rgba(5,150,105,0.4)'}`,
                                color: isLight ? '#047857' : '#6EE7B7',
                                fontSize: 9.5,
                                fontWeight: 600,
                                maxWidth: 105,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}>
                                {sk}
                              </span>
                            ))}
                            {matchedOrExtracted.length > 4 && (
                              <span style={{ fontSize: 9.5, color: palette.textSubtle, fontWeight: 700 }}>
                                +{matchedOrExtracted.length - 4}
                              </span>
                            )}
                            {matchedOrExtracted.length === 0 && (
                              <span style={{ fontSize: 10, color: '#B45309' }}>No skills parsed</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '6px 8px', border: `1px solid ${palette.border}`, overflow: 'hidden' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                            {(row.missingSkills || []).slice(0, 3).map((sk, sIdx) => (
                              <span key={sIdx} style={{
                                padding: '1px 5px',
                                borderRadius: 3,
                                backgroundColor: isLight ? '#FEF2F2' : 'rgba(220,38,38,0.16)',
                                border: `1px solid ${isLight ? '#FECACA' : 'rgba(220,38,38,0.4)'}`,
                                color: isLight ? '#B91C1C' : '#FCA5A5',
                                fontSize: 9.5,
                                fontWeight: 600,
                                maxWidth: 96,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}>
                                {sk}
                              </span>
                            ))}
                            {(row.missingSkills || []).length > 3 && (
                              <span style={{ fontSize: 9.5, color: palette.textSubtle, fontWeight: 700 }}>
                                +{row.missingSkills.length - 3}
                              </span>
                            )}
                            {(row.missingSkills || []).length === 0 && (
                              <span style={{ fontSize: 10, color: palette.textSubtle }}>—</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '7px 8px', border: `1px solid ${palette.border}`, overflow: 'hidden' }}>
                          <div style={{ fontWeight: 700, color: palette.text, fontSize: 10.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {row.experience || 'Not Specified'} · {row.visaStatus || 'Not Specified'}
                          </div>
                          <div style={{ fontSize: 10, color: palette.textSubtle, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
                            {row.location || 'Not Specified'}
                          </div>
                        </td>
                        <td style={{ padding: '7px 8px', border: `1px solid ${palette.border}`, overflow: 'hidden' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {row.duplicateInfo?.alreadyInDb ? (
                              <span style={{ fontSize: 9.5, fontWeight: 700, color: '#2563EB', backgroundColor: isLight ? '#EFF6FF' : 'rgba(37,99,235,0.2)', border: '1px solid #BFDBFE', borderRadius: 3, padding: '1px 5px', width: 'fit-content' }}>
                                In DB
                              </span>
                            ) : row.duplicateInfo?.isDuplicateInBatch ? (
                              <span style={{ fontSize: 9.5, fontWeight: 700, color: '#B45309', backgroundColor: isLight ? '#FFFBEB' : 'rgba(217,119,6,0.2)', border: '1px solid #FDE68A', borderRadius: 3, padding: '1px 5px', width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                <SvgCopy size={9} />
                                {row.duplicateInfo.duplicateCount} Vendors
                              </span>
                            ) : (
                              <span style={{ fontSize: 9.5, fontWeight: 600, color: '#047857' }}>Unique</span>
                            )}
                            {row.needsManualReview && (
                              <span style={{ fontSize: 9.5, fontWeight: 700, color: '#B45309' }}>Parse Flag</span>
                            )}
                          </div>
                        </td>
                        <td
                          onClick={(e) => e.stopPropagation()}
                          style={{ padding: '6px 6px', textAlign: 'center', border: `1px solid ${palette.border}`, verticalAlign: 'middle' }}
                        >
                          <button
                            type="button"
                            onClick={() => setInspectedRow(row)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 4,
                              border: `1px solid ${palette.border}`,
                              backgroundColor: palette.inputBg,
                              color: '#2563EB',
                              fontSize: 10.5,
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td colSpan={10} style={{ padding: 32, textAlign: 'center', color: palette.textSubtle, border: `1px solid ${palette.border}` }}>
                        No rows match the active filters. Lower the Min Score slider or clear your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* Slide-Over Skill & Evidence Inspector Drawer */}
          {inspectedRow && (
            <div style={{
              width: 400,
              maxWidth: '46%',
              flexShrink: 0,
              borderLeft: `1px solid ${palette.border}`,
              backgroundColor: palette.surface,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '-8px 0 28px rgba(15, 23, 42, 0.12)'
            }}>
              <div style={{
                padding: '14px 16px',
                borderBottom: `1px solid ${palette.borderSoft}`,
                backgroundColor: palette.surfaceAlt,
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}>
                <ScoreRing score={inspectedRow.score} color={getScoreTone(inspectedRow.score, inspectedRow.isHardFailure).bar} isLight={isLight} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: palette.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {inspectedRow.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: palette.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {inspectedRow.role}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '2px 6px',
                      borderRadius: 4,
                      backgroundColor: getScoreTone(inspectedRow.score, inspectedRow.isHardFailure).bg,
                      color: getScoreTone(inspectedRow.score, inspectedRow.isHardFailure).text,
                      border: `1px solid ${getScoreTone(inspectedRow.score, inspectedRow.isHardFailure).border}`
                    }}>
                      {inspectedRow.fitCategory}
                    </span>
                    <span style={{ fontSize: 10, color: palette.textSubtle, fontWeight: 600 }}>
                      {inspectedRow.aiEnriched ? 'Groq Deep AI' : 'Local Engine'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedRow(null)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: palette.textSubtle,
                    cursor: 'pointer',
                    padding: 4
                  }}
                >
                  <SvgClose />
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Metadata Card */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  padding: 10,
                  borderRadius: 8,
                  backgroundColor: palette.surfaceAlt,
                  border: `1px solid ${palette.borderSoft}`,
                  fontSize: 11
                }}>
                  <div>
                    <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.textSubtle, textTransform: 'uppercase' }}>Experience</div>
                    <div style={{ fontWeight: 700, color: palette.text }}>{inspectedRow.experience || 'Not Specified'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.textSubtle, textTransform: 'uppercase' }}>Visa Status</div>
                    <div style={{ fontWeight: 700, color: palette.text }}>{inspectedRow.visaStatus || 'Not Specified'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.textSubtle, textTransform: 'uppercase' }}>Location</div>
                    <div style={{ fontWeight: 700, color: palette.text }}>{inspectedRow.location || 'Not Specified'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.textSubtle, textTransform: 'uppercase' }}>Vendor / Source</div>
                    <div style={{ fontWeight: 700, color: palette.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {inspectedRow.vendorName || inspectedRow.folder || 'Database'}
                    </div>
                  </div>
                  {inspectedRow.email && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.textSubtle, textTransform: 'uppercase' }}>Candidate Email</div>
                      <div style={{ fontWeight: 600, color: '#2563EB', wordBreak: 'break-all' }}>{inspectedRow.email}</div>
                    </div>
                  )}
                  {inspectedRow.vendorEmail && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.textSubtle, textTransform: 'uppercase' }}>Vendor Email</div>
                      <div style={{ fontWeight: 600, color: palette.textMuted, wordBreak: 'break-all' }}>{inspectedRow.vendorEmail}</div>
                    </div>
                  )}
                </div>

                {/* Cross-Vendor Duplicate Notice */}
                {inspectedRow.duplicateInfo?.isDuplicateInBatch && (
                  <div style={{
                    padding: 10,
                    borderRadius: 8,
                    backgroundColor: isLight ? '#FFFBEB' : 'rgba(217,119,6,0.16)',
                    border: '1px solid #FDE68A',
                    fontSize: 11.5,
                    color: '#92400E'
                  }}>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <SvgCopy size={12} />
                      <span>Multi-Vendor Submission Detected ({inspectedRow.duplicateInfo.duplicateCount})</span>
                    </div>
                    <div style={{ fontSize: 11, marginTop: 3 }}>
                      Submitted by: {(inspectedRow.duplicateInfo.duplicateVendors || []).join(', ') || 'Multiple sources'}
                    </div>
                  </div>
                )}

                {/* Eligibility & Recommendation */}
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: palette.textSubtle, marginBottom: 4 }}>
                    Recommendation & Eligibility
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: inspectedRow.isHardFailure ? '#B91C1C' : palette.text }}>
                    {inspectedRow.recommendation} · {inspectedRow.eligibilityStatus}
                  </div>
                  <div style={{ fontSize: 11.5, color: palette.textMuted, lineHeight: 1.48, marginTop: 4 }}>
                    {inspectedRow.recommendationExplanation || inspectedRow.eligibilityNotes || 'Evaluated by SmartHire deterministic matching engine.'}
                  </div>
                </div>

                {/* Skills Evidence Breakdown */}
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: palette.textSubtle, marginBottom: 6 }}>
                    Matched Skills ({inspectedRow.matchingSkills?.length || 0})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(inspectedRow.matchingSkills || []).length > 0 ? inspectedRow.matchingSkills.map((sk, i) => (
                      <span key={i} style={{ padding: '2px 7px', borderRadius: 4, fontSize: 10.5, fontWeight: 600, backgroundColor: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>{sk}</span>
                    )) : (
                      <span style={{ fontSize: 11, color: palette.textSubtle }}>Run batch ranking against a requisition to populate matches.</span>
                    )}
                  </div>
                </div>

                {(inspectedRow.missingSkills || []).length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: palette.textSubtle, marginBottom: 6 }}>
                      Missing / Unverified ({inspectedRow.missingSkills.length})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {inspectedRow.missingSkills.map((sk, i) => (
                        <span key={i} style={{ padding: '2px 7px', borderRadius: 4, fontSize: 10.5, fontWeight: 600, backgroundColor: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }}>{sk}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Deep AI Strengths / Gaps / Interview Questions */}
                {(inspectedRow.strengths || []).length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: palette.textSubtle, marginBottom: 4 }}>
                      Key Strengths
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11.5, color: palette.textMuted, lineHeight: 1.5 }}>
                      {inspectedRow.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}

                {(inspectedRow.interviewQuestions || []).length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: palette.textSubtle, marginBottom: 4 }}>
                      Targeted Screening Questions
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11.5, color: palette.textMuted, lineHeight: 1.5 }}>
                      {inspectedRow.interviewQuestions.map((q, i) => (
                        <li key={i}>{typeof q === 'string' ? q : (q.question || q.text || JSON.stringify(q))}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Extracted Skills from Resume */}
                {(inspectedRow.skills || []).length > 0 && (
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: palette.textSubtle, marginBottom: 6 }}>
                      All Extracted Resume Skills ({inspectedRow.skills.length})
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {inspectedRow.skills.map((sk, i) => (
                        <span key={i} style={{ padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600, backgroundColor: palette.surfaceAlt, color: palette.textMuted, border: `1px solid ${palette.border}` }}>{sk}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Footer Actions */}
              <div style={{
                padding: '10px 14px',
                borderTop: `1px solid ${palette.borderSoft}`,
                backgroundColor: palette.surfaceAlt,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
                <button
                  type="button"
                  disabled={singleEnrichingId === inspectedRow.itemId || !targetReqId}
                  onClick={() => handleRunDeepAi([inspectedRow.itemId], 1)}
                  style={{
                    flex: 1,
                    padding: '7px 10px',
                    borderRadius: 6,
                    border: '1px solid #4F46E5',
                    backgroundColor: '#4F46E5',
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: singleEnrichingId === inspectedRow.itemId ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5
                  }}
                >
                  <SvgSparkles size={12} />
                  <span>{singleEnrichingId === inspectedRow.itemId ? 'Analyzing...' : 'Run Deep AI'}</span>
                </button>

                {mode === 'batch' && inspectedRow.candidateId && typeof onOpenCandidate === 'function' && (
                  <button
                    type="button"
                    onClick={() => onOpenCandidate(inspectedRow.candidateId)}
                    style={{
                      padding: '7px 11px',
                      borderRadius: 6,
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.inputBg,
                      color: palette.text,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Open Profile
                  </button>
                )}

                {inspectedRow.vendorEmail && (
                  <a
                    href={`mailto:${inspectedRow.vendorEmail}?subject=${encodeURIComponent(`RE: ${inspectedRow.subject || inspectedRow.name}`)}`}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 6,
                      border: `1px solid ${palette.border}`,
                      backgroundColor: palette.inputBg,
                      color: '#2563EB',
                      fontSize: 11.5,
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                    title="Reply to vendor email"
                  >
                    <SvgMail size={13} />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Summary Bar */}
        <div style={{
          padding: '8px 20px',
          backgroundColor: palette.surfaceAlt,
          borderTop: `1px solid ${palette.borderSoft}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 11,
          color: palette.textSubtle,
          flexShrink: 0
        }}>
          <span>
            {lastJobMeta
              ? `Last ranked against Req #${lastJobMeta.id} · ${lastJobMeta.title}`
              : 'Authoritative local engine · Zero disk bloat during Yahoo email sweep'}
          </span>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            Showing {filteredRows.length} of {rawRows.length} · Selected {checkedIds.size}
          </span>
        </div>
      </div>
    </div>
  )
}
