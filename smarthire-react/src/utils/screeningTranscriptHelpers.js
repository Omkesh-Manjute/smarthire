const LEGACY_PLACEHOLDER_SUBSTRING = 'Spoken answer captured during continuous interview'

const PURE_HALLUCINATION_RE = /^(?:thank you(?: very much| so much)?|thanks(?: for watching)?|thank you for watching|please subscribe|subscribe|like and subscribe|subtitles by.*|amara\.org.*|bye(?: bye)?|goodbye|you|okay|ok|um+|uh+|hmm+|music|applause|silence)$/i

const LEADING_HALLUCINATION_RE = /^(?:thank you(?: very much| so much)?|thanks for watching|thank you for watching)[.,!\s]+(.+)$/i

const FILLER_ONLY_RE = /^(?:so|um+|uh+|ah+|well|okay|ok|yes|yeah|no)$/i

function normalizeWord(word) {
  return String(word || '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

function tokenizeWithPositions(text) {
  const tokens = []
  const re = /\S+/g
  let match
  while ((match = re.exec(text)) !== null) {
    tokens.push({
      raw: match[0],
      norm: normalizeWord(match[0]),
      start: match.index,
      end: match.index + match[0].length
    })
  }
  return tokens.filter(t => t.norm.length > 0)
}

export function isWhisperSilenceHallucination(seg) {
  if (!seg) return true
  const rawText = String(seg.text || '').trim()
  if (!rawText) return true

  const start = Number(seg.start) || 0
  const end = Number(seg.end) || start
  const duration = Math.max(0, end - start)
  const noSpeechProb = typeof seg.no_speech_prob === 'number' ? seg.no_speech_prob : null
  const avgLogProb = typeof seg.avg_logprob === 'number' ? seg.avg_logprob : null
  const compRatio = typeof seg.compression_ratio === 'number' ? seg.compression_ratio : null

  if (noSpeechProb !== null && noSpeechProb > 0.65 && (avgLogProb === null || avgLogProb < -0.7 || rawText.length < 40)) {
    return true
  }

  const strippedText = rawText.replace(/^[\s.,!?-]+|[\s.,!?-]+$/g, '').trim()
  if (PURE_HALLUCINATION_RE.test(strippedText)) {
    if (duration >= 10) return true
    if (compRatio !== null && compRatio > 0 && compRatio < 0.72) return true
    if (noSpeechProb !== null && noSpeechProb > 0.45) return true
  }

  if (duration >= 15 && (compRatio === null || compRatio < 0.85)) {
    const leading = strippedText.match(LEADING_HALLUCINATION_RE)
    if (leading) {
      const remainder = leading[1].replace(/^[\s.,!?-]+|[\s.,!?-]+$/g, '').trim()
      const remWords = remainder.split(/\s+/).filter(Boolean)
      if (remWords.length <= 1 && FILLER_ONLY_RE.test(remainder)) {
        return true
      }
    }
  }

  return false
}

export function cleanWhisperSegments(segments = []) {
  if (!Array.isArray(segments) || segments.length === 0) return []

  const cleaned = []
  for (const seg of segments) {
    if (!seg || isWhisperSilenceHallucination(seg)) continue

    let text = String(seg.text || '').trim()
    const start = Number(seg.start) || 0
    const end = Number(seg.end) || start
    const duration = Math.max(0, end - start)
    const compRatio = typeof seg.compression_ratio === 'number' ? seg.compression_ratio : null

    if (duration >= 15 && (compRatio === null || compRatio < 0.85)) {
      const leading = text.match(LEADING_HALLUCINATION_RE)
      if (leading && leading[1]) {
        text = leading[1].trim()
      }
    }

    if (!text) continue
    cleaned.push({ ...seg, start, end, text })
  }

  cleaned.sort((a, b) => a.start - b.start)
  return cleaned
}

function findCumulativePrefixCutIndex(prevRaw, currRaw) {
  const prevTokens = tokenizeWithPositions(prevRaw)
  const currTokens = tokenizeWithPositions(currRaw)
  if (prevTokens.length < 5 || currTokens.length <= prevTokens.length * 0.5) return -1

  // 1. Exact normalized prefix match
  if (currTokens.length >= prevTokens.length) {
    let exactMatch = true
    for (let i = 0; i < prevTokens.length; i++) {
      if (currTokens[i].norm !== prevTokens[i].norm) {
        exactMatch = false
        break
      }
    }
    if (exactMatch) {
      return currTokens[prevTokens.length - 1].end
    }
  }

  // 2. Resilient match for browser Web Speech API minor mid-sentence revisions
  const maxAnchor = Math.min(10, prevTokens.length)
  for (let anchorLen = maxAnchor; anchorLen >= 5; anchorLen--) {
    const anchor = prevTokens.slice(prevTokens.length - anchorLen).map(t => t.norm)
    const searchStart = Math.max(0, Math.floor(prevTokens.length * 0.5) - anchorLen)
    const searchEnd = Math.min(currTokens.length - anchorLen, Math.ceil(prevTokens.length * 1.35))

    for (let j = searchStart; j <= searchEnd; j++) {
      let matched = true
      for (let k = 0; k < anchorLen; k++) {
        if (currTokens[j + k].norm !== anchor[k]) {
          matched = false
          break
        }
      }
      if (!matched) continue

      const headLen = Math.min(5, prevTokens.length, j)
      let headMatches = 0
      for (let h = 0; h < headLen; h++) {
        if (currTokens[h].norm === prevTokens[h].norm) headMatches++
      }
      const prevSet = new Set(prevTokens.map(t => t.norm))
      let prefixOverlap = 0
      const prefixCount = j + anchorLen
      for (let p = 0; p < prefixCount; p++) {
        if (prevSet.has(currTokens[p].norm)) prefixOverlap++
      }
      const overlapRatio = prefixCount > 0 ? prefixOverlap / prefixCount : 0
      if ((headLen > 0 && headMatches / headLen >= 0.6) && overlapRatio >= 0.72) {
        return currTokens[j + anchorLen - 1].end
      }
    }
  }

  return -1
}

export function stripCumulativeTranscriptOverlap(responses = []) {
  if (!Array.isArray(responses) || responses.length === 0) return responses

  const originalTexts = responses.map(r => {
    const raw = String(r?.transcript || '').trim()
    return raw.includes(LEGACY_PLACEHOLDER_SUBSTRING) ? '' : raw
  })

  return responses.map((resp, idx) => {
    const raw = originalTexts[idx]
    if (!raw || idx === 0) {
      if (raw !== String(resp?.transcript || '').trim()) {
        resp.transcript = raw
      }
      return resp
    }

    let bestCut = -1
    for (let prevIdx = idx - 1; prevIdx >= 0; prevIdx--) {
      const prevRaw = originalTexts[prevIdx]
      if (!prevRaw) continue
      const cut = findCumulativePrefixCutIndex(prevRaw, raw)
      if (cut > bestCut) bestCut = cut
    }

    if (bestCut >= 0) {
      const trimmed = raw.slice(bestCut).replace(/^[\s,.;:!?-]+/, '').trim()
      resp.transcript = trimmed
    } else {
      resp.transcript = raw
    }
    return resp
  })
}

export function distributeTranscriptionToQuestions(responses, segments = [], fullText = '') {
  if (!Array.isArray(responses) || responses.length === 0) return responses

  const cleanedSegments = cleanWhisperSegments(segments)

  if (cleanedSegments.length > 0) {
    const windows = responses.map((resp, idx) => {
      const start = typeof resp.startTime === 'number' ? resp.startTime : null
      if (start === null) return null

      const nextWithStart = responses.slice(idx + 1).find(n => typeof n?.startTime === 'number' && n.startTime > start)
      let end
      if (nextWithStart) {
        end = nextWithStart.startTime
      } else if (typeof resp.endTime === 'number' && resp.endTime > start) {
        end = resp.endTime
      } else {
        end = start + 180
      }
      return { idx, start, end }
    }).filter(Boolean)

    if (windows.length > 0) {
      const buckets = responses.map(() => [])
      for (const seg of cleanedSegments) {
        const segMid = (seg.start + seg.end) / 2
        let targetWindow = windows.find(w => segMid >= w.start && segMid < w.end)
        if (!targetWindow) {
          if (segMid < windows[0].start) {
            targetWindow = windows[0]
          } else {
            targetWindow = windows[windows.length - 1]
          }
        }
        buckets[targetWindow.idx].push(seg.text)
      }

      responses.forEach((resp, idx) => {
        const joined = buckets[idx].join(' ').trim()
        resp.transcript = joined
        resp.transcriptSource = 'whisper'
      })
      return responses
    }
  }

  // Fallback when Whisper returned no timestamped segments
  responses.forEach(resp => {
    if (resp.transcript && resp.transcript.includes(LEGACY_PLACEHOLDER_SUBSTRING)) {
      resp.transcript = ''
    }
  })
  stripCumulativeTranscriptOverlap(responses)

  const hasAnyTranscript = responses.some(r => r.transcript && r.transcript.trim().length > 0)
  if (!hasAnyTranscript && fullText) {
    const trimmedFull = String(fullText).trim()
    if (responses.length === 1) {
      responses[0].transcript = trimmedFull
      responses[0].transcriptSource = 'whisper'
    } else if (trimmedFull) {
      const words = trimmedFull.split(/\s+/)
      const chunkSize = Math.max(1, Math.floor(words.length / responses.length))
      responses.forEach((r, i) => {
        const startIdx = i * chunkSize
        const slice = i === responses.length - 1
          ? words.slice(startIdx)
          : words.slice(startIdx, startIdx + chunkSize)
        if (slice.length > 0) {
          r.transcript = slice.join(' ')
          r.transcriptSource = 'whisper_split'
        }
      })
    }
  }

  return responses
}

export function buildEvaluationFallbackTakeaway(recommendation, aiScore, aiSummary = [], responseCount = 0) {
  const firstBullet = Array.isArray(aiSummary)
    ? aiSummary.find(item => typeof item === 'string' && item.trim().length > 0)
    : null
  if (firstBullet) return firstBullet.trim()

  const rec = String(recommendation || '').trim()
  const scoreLabel = typeof aiScore === 'number' ? ` (${aiScore}%)` : ''
  const countLabel = responseCount > 0 ? ` across ${responseCount} screening question${responseCount === 1 ? '' : 's'}` : ''

  if (/follow-?up|review|weak|low|reject/i.test(rec) || (typeof aiScore === 'number' && aiScore < 70)) {
    return `${rec || 'Follow-up Needed'}${scoreLabel}: Recruiter review recommended based on candidate responses${countLabel}.`
  }
  if (/strong/i.test(rec) || (typeof aiScore === 'number' && aiScore >= 85)) {
    return `${rec || 'Strong Match'}${scoreLabel}: Candidate demonstrated strong technical alignment${countLabel}.`
  }
  return `${rec || 'Recommended'}${scoreLabel}: Screening evaluation completed${countLabel} and ready for recruiter review.`
}

// Per-question SpeechRecognition state controller.
// Guarantees advancing to the next question resets the transcript buffer cleanly
// and invalidates any late async events from the previous question's recognizer.
export function createQuestionTranscriptController() {
  let token = 0
  let accumulatedFinal = ''
  let currentRunFinal = ''
  let latestCombined = ''

  return {
    beginQuestion() {
      token += 1
      accumulatedFinal = ''
      currentRunFinal = ''
      latestCombined = ''
      return token
    },
    invalidate() {
      token += 1
      currentRunFinal = ''
      return token
    },
    getCurrentToken() {
      return token
    },
    applyResult(eventToken, finalText = '', interimText = '') {
      if (eventToken !== token) return null
      currentRunFinal = String(finalText || '')
      latestCombined = `${accumulatedFinal}${currentRunFinal}${String(interimText || '')}`.replace(/\s+/g, ' ').trim()
      return latestCombined
    },
    commitCurrentRun(eventToken) {
      if (eventToken !== token) return false
      if (currentRunFinal.trim()) {
        accumulatedFinal = `${accumulatedFinal}${currentRunFinal.trim()} `
      }
      currentRunFinal = ''
      return true
    },
    getTranscript() {
      return latestCombined
    },
    resetAll() {
      token += 1
      accumulatedFinal = ''
      currentRunFinal = ''
      latestCombined = ''
      return token
    }
  }
}
