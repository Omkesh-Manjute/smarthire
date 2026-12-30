// SmartHire Sourcing Copilot - Service Worker (Background)
chrome.runtime.onInstalled.addListener(() => {
  console.log('[SmartHire Copilot] Extension installed and active.');
  if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === 'function') {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
  }
  chrome.storage.local.get(['smarthire_api_url'], (result) => {
    if (!result.smarthire_api_url) {
      chrome.storage.local.set({ smarthire_api_url: 'https://smarthireus.com' });
    }
  });
});

// Relay messages between popup and active tabs
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'OPEN_TAB') {
    chrome.tabs.create({ url: request.url }, (tab) => {
      sendResponse({ success: true, tabId: tab.id });
    });
    return true;
  }

  if (request.action === 'GET_ACTIVE_TAB_INFO') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs[0]) {
        const tab = tabs[0];
        const isMonster = tab.url && (tab.url.includes('monster.com'));
        const isDice = tab.url && (tab.url.includes('dice.com'));
        sendResponse({
          success: true,
          tabId: tab.id,
          url: tab.url,
          title: tab.title,
          isMonster,
          isDice,
          portal: isMonster ? 'Monster+' : (isDice ? 'Dice' : 'Other')
        });
      } else {
        sendResponse({ success: false, error: 'No active tab found' });
      }
    });
    return true;
  }

  // Bypass page CSP by executing ATS API calls from background service worker
  if (request.action === 'FETCH_JOBS') {
    fetch('https://smarthireus.com/api/jobs')
      .then(res => res.json())
      .then(data => {
        const jobsList = Array.isArray(data) ? data : (Array.isArray(data?.jobs) ? data.jobs : []);
        sendResponse({ success: true, jobs: jobsList, total: jobsList.length });
      })
      .catch(err => {
        console.error('[Background] Failed to fetch jobs:', err);
        sendResponse({ success: false, error: err.message, jobs: [] });
      });
    return true;
  }

  if (request.action === 'GET_CURRENT_USER') {
    chrome.storage.local.get(['smarthire_user', 'smarthire_token'], (res) => {
      if (res && res.smarthire_user && res.smarthire_user.email) {
        sendResponse({ success: true, user: res.smarthire_user, token: res.smarthire_token || '', isLoggedIn: true });
      } else {
        // Strict security: Never default to any user without valid authentication
        sendResponse({ success: false, user: null, token: null, isLoggedIn: false });
      }
    });
    return true;
  }

  if (request.action === 'LOGIN_USER') {
    const { email, password } = request;
    fetch('https://smarthireus.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.user) {
          chrome.storage.local.set({
            smarthire_user: data.user,
            smarthire_token: data.token,
            recruiter_email: data.user.email,
            recruiter_name: data.user.name
          }, () => {
            sendResponse({ success: true, user: data.user, token: data.token });
          });
        } else {
          sendResponse({ success: false, message: data.message || 'Invalid email or password' });
        }
      })
      .catch(err => {
        console.error('[Background] Login error:', err);
        sendResponse({ success: false, message: err.message || 'Network error connecting to SmartHire' });
      });
    return true;
  }

  if (request.action === 'LOGOUT_USER') {
    chrome.storage.local.remove(['smarthire_user', 'smarthire_token', 'recruiter_email', 'recruiter_name'], () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'SEND_OUTREACH_EMAIL') {
    const payload = request.payload || {};
    fetch('https://smarthireus.com/api/recruiter/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recruiterEmail: payload.recruiterEmail,
        recruiterName: payload.recruiterName,
        replyTo: payload.recruiterEmail,
        to: payload.to,
        subject: payload.subject,
        body: payload.body,
        html: payload.html
      })
    })
      .then(res => res.json())
      .then(data => {
        sendResponse(data);
      })
      .catch(err => {
        console.error('[Background] Send outreach error:', err);
        sendResponse({ success: false, message: err.message || 'Failed to dispatch email' });
      });
    return true;
  }

  if (request.action === 'BULK_IMPORT_ATS') {
    fetch('https://smarthireus.com/api/recruiter/sourcing/bulk-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request.payload)
    })
      .then(res => res.json())
      .then(data => sendResponse({ success: true, data }))
      .catch(err => {
        console.error('[Background] Bulk import error:', err);
        sendResponse({ success: false, error: err.message });
      });
    return true;
  }

  if (request.action === 'AI_MATCH_BATCH') {
    fetch('https://smarthireus.com/api/recruiter/ai-match-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request.payload)
    })
      .then(res => res.json())
      .then(data => sendResponse(data))
      .catch(err => {
        console.error('[Background] AI Match Batch error:', err);
        sendResponse({ success: false, error: err.message });
      });
    return true;
  }

  if (request.action === 'AI_MATCH_CANDIDATE') {
    fetch('https://smarthireus.com/api/recruiter/ai-match-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request.payload)
    })
      .then(res => res.json())
      .then(data => sendResponse(data))
      .catch(err => {
        console.error('[Background] AI Match Candidate error:', err);
        sendResponse({ success: false, error: err.message });
      });
    return true;
  }

  if (request.action === 'GET_RECRUITER_CREDITS') {
    const email = request.email || '';
    fetch(`https://smarthireus.com/api/recruiter/credits?email=${encodeURIComponent(email)}`)
      .then(res => res.json())
      .then(data => sendResponse(data))
      .catch(err => {
        console.error('[Background] Get credits error:', err);
        sendResponse({ success: false, error: err.message });
      });
    return true;
  }

  if (request.action === 'FETCH_RECRUITER_EMAIL_CONFIG') {
    const email = request.email || '';
    fetch(`https://smarthireus.com/api/recruiter/email-config?email=${encodeURIComponent(email)}`)
      .then(res => res.json())
      .then(data => sendResponse(data))
      .catch(err => {
        console.error('[Background] Fetch email config error:', err);
        sendResponse({ success: false, error: err.message, config: null });
      });
    return true;
  }

  if (request.action === 'DEDUCT_RECRUITER_CREDITS') {
    fetch('https://smarthireus.com/api/recruiter/credits/deduct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request.payload || {})
    })
      .then(res => res.json())
      .then(data => sendResponse(data))
      .catch(err => {
        console.error('[Background] Deduct credits error:', err);
        sendResponse({ success: false, error: err.message });
      });
    return true;
  }

  // -----------------------------------------------------------------------
  // Dice Multi-Profile Sequential Background Crawler (Manual AI Match Only)
  // -----------------------------------------------------------------------
  if (request.action === 'GET_DICE_CRAWL_STATE') {
    chrome.storage.local.get(['dice_crawl_state'], (res) => {
      sendResponse({ success: true, state: res?.dice_crawl_state || createIdleCrawlState() });
    });
    return true;
  }

  if (request.action === 'CLEAR_DICE_CRAWL_STATE') {
    const idle = createIdleCrawlState();
    chrome.storage.local.set({ dice_crawl_state: idle }, () => {
      sendResponse({ success: true, state: idle });
    });
    return true;
  }

  if (request.action === 'STOP_DICE_CRAWL') {
    requestDiceCrawlStop().then((state) => {
      sendResponse({ success: true, state });
    });
    return true;
  }

  if (request.action === 'OPEN_SIDE_PANEL') {
    (async () => {
      try {
        if (!chrome.sidePanel || typeof chrome.sidePanel.open !== 'function') {
          sendResponse({ success: false, error: 'Side Panel API is not supported in this Chrome version.' });
          return;
        }
        let targetWindowId = request.windowId || sender?.tab?.windowId || null;
        if (!targetWindowId) {
          const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
          targetWindowId = win?.id;
        }
        if (targetWindowId != null) {
          await chrome.sidePanel.open({ windowId: targetWindowId });
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'No browser window found.' });
        }
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  }

  if (request.action === 'OPEN_POPOUT_WINDOW') {
    chrome.windows.create({
      url: chrome.runtime.getURL('popup.html?mode=window'),
      type: 'popup',
      width: Math.max(360, Number(request.width) || 500),
      height: Math.max(460, Number(request.height) || 660),
      focused: true
    }, (win) => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true, windowId: win?.id });
      }
    });
    return true;
  }

  if (request.action === 'START_DICE_CRAWL') {
    startDiceCrawl(request.payload || {})
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

// Dice Multi-Profile Crawler Engine (runs in background service worker so closing popup never stops it)
let diceCrawlRunning = false;
let diceCrawlStopRequested = false;
let diceActiveWorkerTabId = null;

function createIdleCrawlState() {
  return {
    status: 'idle',
    currentIndex: 0,
    total: 0,
    currentName: '',
    message: '',
    results: [],
    failedCount: 0,
    activeWorkerTabId: null,
    startedAt: null,
    finishedAt: null,
    sourceTabUrl: ''
  };
}

function saveDiceCrawlState(state) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ dice_crawl_state: state }, () => resolve(state));
  });
}

function getDiceCrawlState() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['dice_crawl_state'], (res) => {
      resolve(res?.dice_crawl_state || createIdleCrawlState());
    });
  });
}

function bgSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitForTabComplete(tabId, timeoutMs = 15000) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      resolve(ok);
    };

    const onUpdated = (updatedId, changeInfo) => {
      if (updatedId === tabId && changeInfo.status === 'complete') {
        finish(true);
      }
    };

    const timer = setTimeout(() => finish(false), timeoutMs);
    chrome.tabs.onUpdated.addListener(onUpdated);

    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError || !tab) {
        finish(false);
        return;
      }
      if (tab.status === 'complete') {
        finish(true);
      }
    });
  });
}

async function sendTabMessageWithDiceInject(tabId, message) {
  const trySend = () => new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, message, (res) => {
      if (chrome.runtime.lastError) {
        resolve({ __msgError: chrome.runtime.lastError.message });
      } else {
        resolve(res);
      }
    });
  });

  let res = await trySend();
  if (res && !res.__msgError) return res;

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['matching_engine.js', 'content_common.js', 'content_dice.js']
    });
    await bgSleep(250);
    res = await trySend();
    if (res && !res.__msgError) return res;
    return { success: false, error: res?.__msgError || 'Could not communicate with Dice tab.' };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function safeRemoveTab(tabId) {
  if (tabId == null) return;
  try {
    await chrome.tabs.remove(tabId);
  } catch (_) {}
}

async function requestDiceCrawlStop() {
  diceCrawlStopRequested = true;
  if (diceActiveWorkerTabId != null) {
    await safeRemoveTab(diceActiveWorkerTabId);
    diceActiveWorkerTabId = null;
  }
  const current = await getDiceCrawlState();
  const nextState = Object.assign({}, current, {
    status: current.status === 'running' ? 'stopped' : current.status,
    activeWorkerTabId: null,
    finishedAt: Date.now(),
    message: current.status === 'running'
      ? `Stopped at ${current.results?.length || 0} of ${current.total}. Extracted profiles are saved below.`
      : current.message
  });
  diceCrawlRunning = false;
  await saveDiceCrawlState(nextState);
  return nextState;
}

function mergeCandidateWithFallback(fullCand, fallback) {
  if (!fallback) return fullCand;
  const isBlankOrPlaceholder = (val, placeholders) => {
    const s = String(val || '').trim();
    if (!s) return true;
    return placeholders.some(p => s.toLowerCase() === p.toLowerCase());
  };

  const merged = Object.assign({}, fallback, fullCand);

  if (isBlankOrPlaceholder(fullCand.name, ['Candidate', 'Unknown'])) {
    merged.name = fallback.name || fullCand.name;
  }
  const isJsTitleGarbage = (val) => /\(function\s*\(|function\s*\(|=>\s*\{|\$RT=|performance\.now|requestAnimationFrame|[{}]/i.test(String(val || ''));
  if (isBlankOrPlaceholder(fullCand.title, ['Software Professional', 'Candidate Profile', '—']) || isJsTitleGarbage(fullCand.title)) {
    merged.title = (!isBlankOrPlaceholder(fallback.title, ['Software Professional']) && !isJsTitleGarbage(fallback.title))
      ? fallback.title
      : 'Software Professional';
  }
  const isDiceRelay = (val) => /@([a-z0-9-]+\.)*dice\.com$/i.test(String(val || '').trim());
  const isCleanFallbackEmail = (val) => {
    const s = String(val || '').trim().toLowerCase();
    return s.includes('@') && !s.includes('coolsofttech') && !s.includes('smarthireus') && !s.endsWith('@dice.com');
  };
  if ((!merged.email || isDiceRelay(merged.email)) && isCleanFallbackEmail(fallback.email) && (!merged.email || !isDiceRelay(fallback.email))) {
    merged.email = fallback.email;
  }
  if (!merged.phone && fallback.phone) merged.phone = fallback.phone;
  if (isBlankOrPlaceholder(fullCand.location, ['United States', 'US', '—']) && !isBlankOrPlaceholder(fallback.location, ['United States', 'US', '—'])) {
    merged.location = fallback.location;
  }
  if (isBlankOrPlaceholder(fullCand.experience, ['—', 'N/A', '5+ Years']) && !isBlankOrPlaceholder(fallback.experience, ['—', 'N/A'])) {
    merged.experience = fallback.experience;
  }
  if (isBlankOrPlaceholder(fullCand.visaStatus, ['Authorized to Work in US']) && !isBlankOrPlaceholder(fallback.visaStatus, ['Authorized to Work in US'])) {
    merged.visaStatus = fallback.visaStatus;
  }

  const fullSkills = Array.isArray(fullCand.skills) ? fullCand.skills : [];
  const fbSkills = Array.isArray(fallback.skills) ? fallback.skills : [];
  if (fullSkills.length === 0 && fbSkills.length > 0) {
    merged.skills = fbSkills;
  } else if (fullSkills.length > 0 && fbSkills.length > 0) {
    const seen = new Set(fullSkills.map(s => String(s).toLowerCase()));
    merged.skills = [...fullSkills, ...fbSkills.filter(s => !seen.has(String(s).toLowerCase()))].slice(0, 25);
  }

  const sanitizeFallbackSnippet = (txt) => String(txt || '')
    .split(/\r?\n/)
    .filter(line => {
      const l = line.trim().toLowerCase();
      if (!l) return false;
      if (/^keyword\s*:\s*(?:["'(]|[^\n\r]*\b(?:AND|OR|NOT)\b)/i.test(l)) return false;
      if (/^messaging\s*\d*$/i.test(l)) return false;
      if (/remaining\s+views|apply\s+filters|set as defaults|save this search|enhance with ai/i.test(l)) return false;
      if (/hi\s+[a-z]+[.,!]?\s+(?:hope you are doing well[.,!]?\s*)?i recently applied/i.test(l)) return false;
      if (/i recently applied for (?:a|the)\b/i.test(l)) return false;
      return true;
    })
    .join('\n')
    .trim();

  const fullResume = String(fullCand.resumeText || '').trim();
  const fbResume = sanitizeFallbackSnippet(fallback.resumeText || fallback.summary || '');
  if (fullResume.length < fbResume.length) {
    merged.resumeText = fbResume;
    merged.summary = fbResume.slice(0, 5000);
    merged.extractedLength = fbResume.length;
    merged.extractionStatus = fbResume.length >= 800 ? 'FULL_RESUME_EXTRACTED' : 'PARTIAL_RESUME_EXTRACTED';
    merged.isProvisional = fbResume.length < 800;
  } else if (fullResume.length > 0 && fullResume.length < 400 && fbResume.length > 0 && !fullResume.includes(fbResume.slice(0, 40))) {
    // Only append clean card highlights when profile detail text itself is sparse (< 400 chars)
    const combined = `${fullResume}\n\n${fbResume}`;
    merged.resumeText = combined;
    merged.summary = combined.slice(0, 5000);
    merged.extractedLength = combined.length;
  }

  return merged;
}

function isDuplicateCandidate(list, cand) {
  if (!cand) return true;
  const candUrl = (cand.profileUrl || '').split('?')[0].toLowerCase();
  const candEmail = (cand.email || '').trim().toLowerCase();
  const candName = (cand.name || '').trim().toLowerCase();
  return list.some((existing) => {
    if (existing.id && cand.id && existing.id === cand.id) return true;
    const exUrl = (existing.profileUrl || '').split('?')[0].toLowerCase();
    if (candUrl && exUrl && candUrl.includes('/profile/') && candUrl === exUrl) return true;
    const exEmail = (existing.email || '').trim().toLowerCase();
    if (candEmail && exEmail && candEmail.includes('@') && candEmail === exEmail) return true;
    if (candName && existing.name && candName === existing.name.trim().toLowerCase() && !candUrl) return true;
    return false;
  });
}

async function startDiceCrawl(payload) {
  if (diceCrawlRunning) {
    const existing = await getDiceCrawlState();
    return { success: false, error: 'A Dice profile extraction is already running.', state: existing };
  }

  let targets = Array.isArray(payload.targets) ? payload.targets : [];
  const sourceTabUrl = payload.sourceTabUrl || '';

  // Allow caller to pass sourceTabId so background collects targets directly if needed
  if (targets.length === 0 && payload.sourceTabId != null) {
    const collectRes = await sendTabMessageWithDiceInject(payload.sourceTabId, { action: 'COLLECT_DICE_PROFILE_TARGETS' });
    if (!collectRes || !collectRes.success) {
      return { success: false, error: collectRes?.error || 'Could not collect Dice profile links from active tab.' };
    }
    targets = collectRes.targets || [];
  }

  if (targets.length === 0) {
    return { success: false, error: 'No Dice candidate profile links found on the current page.' };
  }

  const maxProfiles = Number(payload.maxProfiles) > 0 ? Math.min(Number(payload.maxProfiles), targets.length) : targets.length;
  const delayMs = Math.max(800, Math.min(5000, Number(payload.delayMs) || 1500));
  const queue = targets.slice(0, maxProfiles);

  diceCrawlRunning = true;
  diceCrawlStopRequested = false;
  diceActiveWorkerTabId = null;

  const state = {
    status: 'running',
    currentIndex: 0,
    total: queue.length,
    currentName: '',
    message: `Starting extraction for ${queue.length} Dice profile(s)...`,
    results: [],
    failedCount: 0,
    activeWorkerTabId: null,
    startedAt: Date.now(),
    finishedAt: null,
    sourceTabUrl
  };
  await saveDiceCrawlState(state);

  // Fire background loop asynchronously so START_DICE_CRAWL responds immediately
  runDiceCrawlLoop(queue, state, delayMs);

  return { success: true, started: true, total: queue.length, state };
}

async function runDiceCrawlLoop(queue, state, delayMs) {
  try {
    for (let i = 0; i < queue.length; i++) {
      if (diceCrawlStopRequested) {
        state.status = 'stopped';
        state.message = `Stopped at ${state.results.length} of ${queue.length}. Extracted profiles are ready for manual AI Match.`;
        break;
      }

      const target = queue[i];
      state.currentIndex = i + 1;
      state.currentName = target.name || `Profile ${i + 1}`;
      state.message = `Opening profile ${i + 1} of ${queue.length}: ${state.currentName}...`;
      await saveDiceCrawlState(state);

      let workerTabId = null;
      try {
        const tab = await chrome.tabs.create({ url: target.profileUrl, active: false });
        workerTabId = tab.id;
        diceActiveWorkerTabId = workerTabId;
        state.activeWorkerTabId = workerTabId;
        await saveDiceCrawlState(state);

        await waitForTabComplete(workerTabId, 18000);
        if (diceCrawlStopRequested) {
          state.status = 'stopped';
          break;
        }

        await bgSleep(1200);
        const detailRes = await sendTabMessageWithDiceInject(workerTabId, {
          action: 'SCRAPE_DICE_PROFILE_DETAIL',
          timeoutMs: 22000
        });

        if (detailRes && detailRes.blocked) {
          state.status = 'blocked';
          state.message = detailRes.error || 'Dice verification/login required. Extraction paused safely.';
          state.finishedAt = Date.now();
          await saveDiceCrawlState(state);
          return;
        }

        if (detailRes && detailRes.success && detailRes.candidate) {
          const merged = mergeCandidateWithFallback(detailRes.candidate, target.fallbackCandidate);
          if (!isDuplicateCandidate(state.results, merged)) {
            state.results.push(merged);
          }
          state.message = `Extracted ${state.results.length} of ${queue.length}: ${merged.name || state.currentName}`;
        } else {
          state.failedCount += 1;
          if (target.fallbackCandidate && !isDuplicateCandidate(state.results, target.fallbackCandidate)) {
            const fb = Object.assign({}, target.fallbackCandidate, {
              notes: `${target.fallbackCandidate.notes || ''} (Detail page timed out; kept card summary.)`.trim()
            });
            state.results.push(fb);
          }
          state.message = `Fallback card kept for ${state.currentName} (${i + 1}/${queue.length})`;
        }
      } catch (err) {
        state.failedCount += 1;
        if (target.fallbackCandidate && !isDuplicateCandidate(state.results, target.fallbackCandidate)) {
          state.results.push(target.fallbackCandidate);
        }
        state.message = `Skipped error on ${state.currentName}: ${err.message}`;
      } finally {
        if (workerTabId != null) {
          await safeRemoveTab(workerTabId);
          if (diceActiveWorkerTabId === workerTabId) diceActiveWorkerTabId = null;
          state.activeWorkerTabId = null;
        }
      }

      await saveDiceCrawlState(state);

      if (i < queue.length - 1 && !diceCrawlStopRequested) {
        await bgSleep(delayMs);
      }
    }

    if (state.status === 'running') {
      state.status = diceCrawlStopRequested ? 'stopped' : 'completed';
      state.message = state.status === 'completed'
        ? `Extracted ${state.results.length} profile(s) from Dice${state.failedCount > 0 ? ` (${state.failedCount} card fallbacks)` : ''}. Click "Run AI Resume Match" when ready.`
        : `Stopped at ${state.results.length} of ${queue.length}. Extracted profiles are saved below.`;
    }
    state.finishedAt = Date.now();
    await saveDiceCrawlState(state);
  } catch (fatalErr) {
    state.status = 'error';
    state.message = `Extraction error: ${fatalErr.message}`;
    state.finishedAt = Date.now();
    await saveDiceCrawlState(state);
  } finally {
    if (diceActiveWorkerTabId != null) {
      await safeRemoveTab(diceActiveWorkerTabId);
      diceActiveWorkerTabId = null;
    }
    state.activeWorkerTabId = null;
    diceCrawlRunning = false;
    diceCrawlStopRequested = false;
  }
}
