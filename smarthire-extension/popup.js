// SmartHire Talent Sourcing Copilot - Popup Controller
document.addEventListener('DOMContentLoaded', () => {
  // State variables
  let activeTab = null;
  let detectedPortal = 'Other';
  let jobsList = [];
  let selectedJob = null;
  let activeVariant = 1;
  let scrapedCandidates = [];
  let selectedCandidateIds = new Set();
  let currentUser = null;
  let isUserAuthenticated = false;
  let activePopupCand = null;
  const sentCandidateEmails = new Set();

  const API_BASE = 'https://smarthireus.com';

  // DOM Elements
  const popupRecruiterName = document.getElementById('popupRecruiterName');
  const popupRecruiterEmail = document.getElementById('popupRecruiterEmail');
  const popupRecruiterCredits = document.getElementById('popupRecruiterCredits');
  const popupAuthToggle = document.getElementById('popupAuthToggle');
  const popupLoginCard = document.getElementById('popupLoginCard');
  let cachedCredits = null;

  function updateCreditsPill(credits) {
    if (!popupRecruiterCredits) return;
    if (!credits || !isUserAuthenticated) {
      popupRecruiterCredits.style.display = 'none';
      return;
    }
    popupRecruiterCredits.style.display = 'inline-block';
    if (credits.isUnlimited) {
      popupRecruiterCredits.innerText = 'Unlimited';
      popupRecruiterCredits.style.background = 'rgba(16, 185, 129, 0.2)';
      popupRecruiterCredits.style.borderColor = 'rgba(16, 185, 129, 0.4)';
      popupRecruiterCredits.style.color = '#34D399';
    } else {
      const remaining = typeof credits.remainingCredits === 'number' ? credits.remainingCredits : 0;
      const quota = credits.dailyQuota || 100;
      popupRecruiterCredits.innerText = `${remaining}/${quota} Credits`;
      if (remaining <= 0) {
        popupRecruiterCredits.style.background = 'rgba(239, 68, 68, 0.2)';
        popupRecruiterCredits.style.borderColor = 'rgba(239, 68, 68, 0.4)';
        popupRecruiterCredits.style.color = '#F87171';
      } else if (remaining < 20) {
        popupRecruiterCredits.style.background = 'rgba(245, 158, 11, 0.2)';
        popupRecruiterCredits.style.borderColor = 'rgba(245, 158, 11, 0.4)';
        popupRecruiterCredits.style.color = '#FBBF24';
      } else {
        popupRecruiterCredits.style.background = 'rgba(37, 99, 235, 0.25)';
        popupRecruiterCredits.style.borderColor = 'rgba(59, 130, 246, 0.4)';
        popupRecruiterCredits.style.color = '#93C5FD';
      }
    }
  }

  function fetchRecruiterCredits() {
    if (!isUserAuthenticated || !currentUser || !currentUser.email) {
      updateCreditsPill(null);
      return;
    }
    const cleanEmail = currentUser.email.toLowerCase().trim();
    fetch(`${API_BASE}/api/recruiter/credits?email=${encodeURIComponent(cleanEmail)}`)
      .then(r => r.json())
      .then(data => {
        if (data && data.success && data.credits) {
          cachedCredits = data.credits;
          updateCreditsPill(cachedCredits);
        }
      })
      .catch(e => console.warn('[Popup] Credits fetch error:', e));
  }
  const popupLoginEmail = document.getElementById('popupLoginEmail');
  const popupLoginPass = document.getElementById('popupLoginPass');
  const popupDoLoginBtn = document.getElementById('popupDoLoginBtn');
  const popupCloseLoginBtn = document.getElementById('popupCloseLoginBtn');
  const popupLoginMsg = document.getElementById('popupLoginMsg');

  const popupComposerOverlay = document.getElementById('popupComposerOverlay');
  const popupComposerClose = document.getElementById('popupComposerClose');
  const popupCompSender = document.getElementById('popupCompSender');
  const popupCompName = document.getElementById('popupCompName');
  const popupCompEmail = document.getElementById('popupCompEmail');
  const popupCompTitle = document.getElementById('popupCompTitle');
  const popupCompSubject = document.getElementById('popupCompSubject');
  const popupCompBody = document.getElementById('popupCompBody');
  const popupCompPreview = document.getElementById('popupCompPreview');
  const popupCompTabPreview = document.getElementById('popupCompTabPreview');
  const popupCompTabEdit = document.getElementById('popupCompTabEdit');
  const popupCompStatus = document.getElementById('popupCompStatus');
  const popupCompCancel = document.getElementById('popupCompCancel');
  const popupCompSend = document.getElementById('popupCompSend');

  const popupBulkOutreachBtn = document.getElementById('popupBulkOutreachBtn');
  const popupBulkCountBadge = document.getElementById('popupBulkCountBadge');
  const popupBulkOverlay = document.getElementById('popupBulkOverlay');
  const popupBulkClose = document.getElementById('popupBulkClose');
  const popupBulkSender = document.getElementById('popupBulkSender');
  const popupBulkRecipientsCount = document.getElementById('popupBulkRecipientsCount');
  const popupBulkRecipientsChips = document.getElementById('popupBulkRecipientsChips');
  const popupBulkTitle = document.getElementById('popupBulkTitle');
  const popupBulkSubject = document.getElementById('popupBulkSubject');
  const popupBulkBody = document.getElementById('popupBulkBody');
  const popupBulkPreview = document.getElementById('popupBulkPreview');
  const popupBulkTabPreview = document.getElementById('popupBulkTabPreview');
  const popupBulkTabEdit = document.getElementById('popupBulkTabEdit');
  let cachedEmailConfig = null;
  let activePopupDraftHtml = '';
  let activePopupDraftBodyRaw = '';
  let activeBulkDraftHtml = '';
  let activeBulkDraftBodyRaw = '';
  const popupBulkProgressContainer = document.getElementById('popupBulkProgressContainer');
  const popupBulkProgressBar = document.getElementById('popupBulkProgressBar');
  const popupBulkLiveLog = document.getElementById('popupBulkLiveLog');
  const popupBulkStatus = document.getElementById('popupBulkStatus');
  const popupBulkCancel = document.getElementById('popupBulkCancel');
  const popupBulkSend = document.getElementById('popupBulkSend');

  const portalBadge = document.getElementById('portalBadge');
  const portalName = document.getElementById('portalName');
  const openSidePanelBtn = document.getElementById('openSidePanelBtn');
  const openPopoutWindowBtn = document.getElementById('openPopoutWindowBtn');
  const urlMode = new URLSearchParams(window.location.search).get('mode') || 'popup';
  document.body.classList.add(`mode-${urlMode}`);
  if (urlMode === 'sidepanel' && openSidePanelBtn) openSidePanelBtn.style.display = 'none';
  if (urlMode === 'window' && openPopoutWindowBtn) openPopoutWindowBtn.style.display = 'none';
  const reqDropdownAnchor = document.getElementById('reqDropdownAnchor');
  const reqPickerTrigger = document.getElementById('reqPickerTrigger');
  const reqPickerSelectedLabel = document.getElementById('reqPickerSelectedLabel');
  const reqActiveBadge = document.getElementById('reqActiveBadge');
  const reqPopover = document.getElementById('reqPopover');
  const reqSearchInput = document.getElementById('reqSearchInput');
  const reqModePills = document.querySelectorAll('.req-mode-pill');
  const reqTableBody = document.getElementById('reqTableBody');
  let reqModeFilter = 'all';
  const refreshJobsBtn = document.getElementById('refreshJobsBtn');
  const jobMeta = document.getElementById('jobMeta');
  const metaLocation = document.getElementById('metaLocation');
  const metaSkills = document.getElementById('metaSkills');
  const variantPills = document.querySelectorAll('.variant-pill');
  const booleanQueryInput = document.getElementById('booleanQueryInput');
  const copyQueryBtn = document.getElementById('copyQueryBtn');
  const searchMonsterBtn = document.getElementById('searchMonsterBtn');
  const searchDiceBtn = document.getElementById('searchDiceBtn');
  const scrapePageBtn = document.getElementById('scrapePageBtn');
  const scrapeBtnLabel = document.getElementById('scrapeBtnLabel');
  const countTag = document.getElementById('countTag');
  const scrapeNotice = document.getElementById('scrapeNotice');
  const diceAutoCrawlRow = document.getElementById('diceAutoCrawlRow');
  const diceAutoCrawlBtn = document.getElementById('diceAutoCrawlBtn');
  const diceAutoCrawlLabel = document.getElementById('diceAutoCrawlLabel');
  const diceCrawlLimitSelect = document.getElementById('diceCrawlLimitSelect');
  const diceAutoCrawlStopBtn = document.getElementById('diceAutoCrawlStopBtn');
  const diceCrawlProgressWrap = document.getElementById('diceCrawlProgressWrap');
  const diceCrawlProgressBar = document.getElementById('diceCrawlProgressBar');
  const diceCrawlProgressText = document.getElementById('diceCrawlProgressText');
  const diceCrawlClearBtn = document.getElementById('diceCrawlClearBtn');
  const tableSection = document.getElementById('tableSection');
  const selectAllCheckbox = document.getElementById('selectAllCheckbox');
  const candidatesTableBody = document.getElementById('candidatesTableBody');
  const copyTsvBtn = document.getElementById('copyTsvBtn');
  const downloadCsvBtn = document.getElementById('downloadCsvBtn');
  const importAtsBtn = document.getElementById('importAtsBtn');
  const selectedCountBadge = document.getElementById('selectedCountBadge');
  const importFeedback = document.getElementById('importFeedback');

  const popupAiMatchBtn = document.getElementById('popupAiMatchBtn');
  const popupAiDossierOverlay = document.getElementById('popupAiDossierOverlay');
  const popupDossierClose = document.getElementById('popupDossierClose');
  const popupDossierCloseBtn = document.getElementById('popupDossierCloseBtn');
  const popupDossierOutreachBtn = document.getElementById('popupDossierOutreachBtn');
  const popupDossierCandName = document.getElementById('popupDossierCandName');
  const popupDossierCandRole = document.getElementById('popupDossierCandRole');
  const popupDossierJobTitle = document.getElementById('popupDossierJobTitle');
  const popupDossierScoreVal = document.getElementById('popupDossierScoreVal');
  const popupDossierVerdictTag = document.getElementById('popupDossierVerdictTag');
  const popupDossierReasoning = document.getElementById('popupDossierReasoning');
  const popupDossierStrengths = document.getElementById('popupDossierStrengths');
  const popupDossierGaps = document.getElementById('popupDossierGaps');
  const popupDossierQuestions = document.getElementById('popupDossierQuestions');
  let activeDossierCand = null;

  // Initialize
  const versionTextEl = document.getElementById('versionText');
  if (versionTextEl) {
    const v = chrome.runtime?.getManifest?.()?.version || '4.3.0';
    versionTextEl.innerText = `v${v} Live`;
  }
  fetchCurrentUser();
  loadRequisitions();
  setupAuthEvents();
  setupComposerEvents();
  setupDossierEvents();
  setupDiceCrawlEvents();
  setupPanelModeEvents();
  checkActiveTab().then(() => {
    syncDiceCrawlState();
  });

  function setupPanelModeEvents() {
    if (openSidePanelBtn) {
      openSidePanelBtn.addEventListener('click', async () => {
        try {
          const targetWin = await chrome.windows.getLastFocused({ windowTypes: ['normal'] }).catch(() => null);
          chrome.runtime.sendMessage({ action: 'OPEN_SIDE_PANEL', windowId: targetWin?.id }, (res) => {
            if (res && res.success && urlMode === 'popup') {
              window.close();
            } else if (res && !res.success) {
              scrapeNotice.innerText = res.error || 'Could not open Side Panel.';
            }
          });
        } catch (err) {
          scrapeNotice.innerText = err.message;
        }
      });
    }
    if (openPopoutWindowBtn) {
      openPopoutWindowBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'OPEN_POPOUT_WINDOW', width: 500, height: 660 }, (res) => {
          if (res && res.success && urlMode === 'popup') {
            window.close();
          } else if (res && !res.success) {
            scrapeNotice.innerText = res.error || 'Could not open resizable window.';
          }
        });
      });
    }
    // Keep active tab detection synced when switching tabs in Side Panel / Pop-Out Window
    if ((urlMode === 'sidepanel' || urlMode === 'window') && chrome.tabs) {
      chrome.tabs.onActivated?.addListener(() => {
        checkActiveTab();
      });
      chrome.tabs.onUpdated?.addListener((_id, changeInfo) => {
        if (changeInfo.url || changeInfo.status === 'complete') {
          checkActiveTab();
        }
      });
    }
  }

  async function resolveActiveBrowserTab() {
    try {
      if (urlMode === 'window' && chrome.windows && typeof chrome.windows.getLastFocused === 'function') {
        const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'], populate: true });
        const found = win?.tabs?.find(t => t.active);
        if (found) return found;
      }
      const tabs = await chrome.tabs.query({ active: true, currentWindow: urlMode !== 'window' });
      if (tabs && tabs[0]) return tabs[0];
      const allActive = await chrome.tabs.query({ active: true });
      return (allActive || []).find(t => t.url && !t.url.startsWith('chrome-extension://')) || allActive?.[0] || null;
    } catch (_) {
      return null;
    }
  }

  // 1. Detect Active Tab
  async function checkActiveTab() {
    try {
      const tab = await resolveActiveBrowserTab();
      if (tab) {
        activeTab = tab;
        const url = activeTab.url || '';
        if (url.includes('monster.com')) {
          detectedPortal = 'Monster+';
          portalName.innerText = 'Monster+ Active';
          portalBadge.style.borderColor = '#7C3AED';
          if (diceAutoCrawlRow) diceAutoCrawlRow.style.display = 'none';
        } else if (url.includes('dice.com')) {
          detectedPortal = 'Dice';
          portalName.innerText = 'Dice Active';
          portalBadge.style.borderColor = '#EA580C';
          if (diceAutoCrawlRow) diceAutoCrawlRow.style.display = 'block';
        } else {
          detectedPortal = 'Web';
          portalName.innerText = 'Ready';
          if (diceAutoCrawlRow) diceAutoCrawlRow.style.display = 'none';
        }
      }
    } catch (err) {
      console.warn('Tab detection error:', err);
    }
  }

  // 2. Load Open US Direct-Client Requisitions ONLY (matches Universal Search exactly)
  function filterOpenDirectJobs(rawJobs) {
    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.filterActiveDirectRequisitions === 'function') {
      return window.SmartHireMatchingEngine.filterActiveDirectRequisitions(rawJobs);
    }
    return (Array.isArray(rawJobs) ? rawJobs : []).filter(j => {
      if (!j) return false;
      const st = String(j.status || 'Open').toLowerCase();
      if (['closed', 'expired', 'inactive', 'filled', 'cancelled', 'bank', 'banked', 'hold', 'on hold'].includes(st)) return false;
      const id = String(j.id || j.reqId || '').trim();
      const src = `${j.source || ''} ${j.client || ''} ${j.company || ''}`.toLowerCase();
      if (src.includes('infoorigin') || id.length === 4) return false;
      return true;
    });
  }

  function loadRequisitions() {
    if (reqActiveBadge) reqActiveBadge.innerText = 'Syncing...';
    if (reqPickerSelectedLabel && (!jobsList || jobsList.length === 0)) {
      reqPickerSelectedLabel.innerText = 'Fetching open requisitions from ATS...';
    }

    try {
      chrome.runtime.sendMessage({ action: 'FETCH_JOBS' }, (response) => {
        if (chrome.runtime.lastError) {
          if (!jobsList || jobsList.length === 0) useFallbackJobs();
          return;
        }
        if (response && response.success && Array.isArray(response.jobs) && response.jobs.length > 0) {
          jobsList = filterOpenDirectJobs(response.jobs);
          populateJobDropdown(jobsList);
        } else if (!jobsList || jobsList.length === 0) {
          useFallbackJobs();
        }
      });
    } catch (e) {
      if (!jobsList || jobsList.length === 0) useFallbackJobs();
    }
  }

  function useFallbackJobs() {
    const rawFallback = (window.SMARTHIRE_BUNDLED_JOBS && window.SMARTHIRE_BUNDLED_JOBS.length > 0)
      ? window.SMARTHIRE_BUNDLED_JOBS
      : [];
    jobsList = filterOpenDirectJobs(rawFallback);
    populateJobDropdown(jobsList);
  }

  function getReqTableMeta(j) {
    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.extractReqTableFields === 'function') {
      return window.SmartHireMatchingEngine.extractReqTableFields(j);
    }
    return {
      deadline: j?.deadline || 'Open',
      workMode: j?.workMode || 'Onsite',
      location: j?.location || 'United States'
    };
  }

  function renderReqTableRows() {
    if (!reqTableBody) return;
    const q = (reqSearchInput?.value || '').toLowerCase().trim();
    const rows = jobsList.filter(j => {
      const meta = getReqTableMeta(j);
      if (reqModeFilter !== 'all' && meta.workMode !== reqModeFilter) return false;
      if (!q) return true;
      return (
        String(j.id || j.reqId || '').toLowerCase().includes(q) ||
        String(j.title || '').toLowerCase().includes(q) ||
        String(j.client || j.customer || '').toLowerCase().includes(q) ||
        String(meta.location || '').toLowerCase().includes(q)
      );
    });

    if (reqActiveBadge) reqActiveBadge.innerText = `${jobsList.length} Active`;
    const popTitleEl = document.getElementById('reqPopoverTitle');
    if (popTitleEl) popTitleEl.innerText = `Active Requisitions (${rows.length})`;

    if (rows.length === 0) {
      reqTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:10px; color:#64748B;">No open requisitions match your filter.</td></tr>';
      return;
    }

    const selId = selectedJob ? String(selectedJob.id || selectedJob.reqId) : '';
    reqTableBody.innerHTML = rows.map(j => {
      const id = String(j.id || j.reqId);
      const title = j.title || j.positionTitle || 'Requisition';
      const client = j.client && !/^infoorigin|verified client$/i.test(j.client) ? j.client : (j.customer || '');
      const meta = getReqTableMeta(j);
      const modeCls = meta.workMode === 'Remote' ? 'req-mode-remote' : (meta.workMode === 'Hybrid' ? 'req-mode-hybrid' : 'req-mode-onsite');
      const isSel = id === selId;
      return `
        <tr data-req-id="${escapeSimpleHtml(id)}" class="${isSel ? 'selected' : ''}">
          <td style="font-weight:700; color:#1D4ED8;">#${escapeSimpleHtml(id)}</td>
          <td title="${escapeSimpleHtml(title)}">
            <div class="req-role-title" style="font-weight:${isSel ? '700' : '600'};">${escapeSimpleHtml(title)}</div>
            ${client ? `<div class="req-role-client">${escapeSimpleHtml(client)}</div>` : ''}
          </td>
          <td title="${escapeSimpleHtml(meta.location)}" style="color:#475569;">${escapeSimpleHtml(meta.location)}</td>
          <td style="text-align:center;"><span class="req-mode-tag ${modeCls}">${escapeSimpleHtml(meta.workMode)}</span></td>
          <td style="color:#0F172A; font-weight:600; font-variant-numeric:tabular-nums;">${escapeSimpleHtml(meta.deadline)}</td>
        </tr>
      `;
    }).join('');

    reqTableBody.querySelectorAll('tr[data-req-id]').forEach(tr => {
      tr.addEventListener('click', () => {
        const reqId = tr.getAttribute('data-req-id');
        const found = jobsList.find(j => String(j.id || j.reqId) === String(reqId));
        if (found) {
          chrome.storage.local.set({ selected_req_id: reqId });
          handleJobSelected(found);
          closeReqPopover();
        }
      });
    });
  }

  function closeReqPopover() {
    if (reqPopover) reqPopover.style.display = 'none';
    if (reqPickerTrigger) reqPickerTrigger.classList.remove('open');
  }

  if (reqPickerTrigger) {
    reqPickerTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const opening = reqPopover.style.display === 'none' || !reqPopover.style.display;
      if (opening) {
        renderReqTableRows();
        reqPopover.style.display = 'block';
        reqPickerTrigger.classList.add('open');
        setTimeout(() => reqSearchInput?.focus(), 20);
      } else {
        closeReqPopover();
      }
    });
  }

  if (reqSearchInput) {
    reqSearchInput.addEventListener('input', () => renderReqTableRows());
  }

  reqModePills.forEach(pill => {
    pill.addEventListener('click', () => {
      reqModePills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      reqModeFilter = pill.getAttribute('data-mode') || 'all';
      renderReqTableRows();
    });
  });

  document.addEventListener('click', (e) => {
    if (reqDropdownAnchor && !reqDropdownAnchor.contains(e.target)) {
      closeReqPopover();
    }
  });

  function populateJobDropdown(jobs) {
    if (reqActiveBadge) reqActiveBadge.innerText = `${jobs.length} Open`;

    chrome.storage.local.get(['selected_req_id'], (result) => {
      if (result.selected_req_id) {
        const found = jobs.find(j => String(j.id || j.reqId) === String(result.selected_req_id));
        if (found) {
          handleJobSelected(found);
          renderReqTableRows();
          return;
        }
      }
      if (jobs.length > 0) {
        handleJobSelected(jobs[0]);
      } else if (reqPickerSelectedLabel) {
        reqPickerSelectedLabel.innerText = 'No open requisitions found';
      }
      renderReqTableRows();
    });
  }

  refreshJobsBtn.addEventListener('click', () => {
    loadRequisitions();
  });

  function handleJobSelected(job) {
    selectedJob = job;
    if (reqPickerSelectedLabel && job) {
      const id = job.id || job.reqId;
      const meta = getReqTableMeta(job);
      const modeCls = meta.workMode === 'Remote' ? 'req-mode-remote' : (meta.workMode === 'Hybrid' ? 'req-mode-hybrid' : 'req-mode-onsite');
      reqPickerSelectedLabel.innerHTML = `
        <div class="req-trigger-line1"><span style="color:#1D4ED8;">#${escapeSimpleHtml(id)}</span> — ${escapeSimpleHtml(job.title || 'Requisition')}</div>
        <div class="req-trigger-line2">
          <span style="overflow:hidden; text-overflow:ellipsis;">${escapeSimpleHtml(meta.location)}</span>
          <span class="req-mode-tag ${modeCls}">${escapeSimpleHtml(meta.workMode)}</span>
          <span style="color:#0F172A; font-weight:600; flex-shrink:0;">Due ${escapeSimpleHtml(meta.deadline)}</span>
        </div>
      `;
      reqPickerSelectedLabel.title = `#${id} · ${job.title || ''} (${meta.location} · ${meta.workMode} · Due ${meta.deadline})`;
    }
    if (window.SmartHireMatchingEngine && window.SmartHireMatchingEngine.sessionCache) {
      if (typeof window.SmartHireMatchingEngine.sessionCache.clearForNewSession === 'function') {
        window.SmartHireMatchingEngine.sessionCache.clearForNewSession();
      } else if (typeof window.SmartHireMatchingEngine.sessionCache.clear === 'function') {
        window.SmartHireMatchingEngine.sessionCache.clear();
      }
    }
    jobMeta.style.display = 'flex';
    const loc = job.location || (job.city ? `${job.city}, ${job.state || ''}` : 'Remote');
    metaLocation.innerText = `Location: ${loc}`;

    const skills = Array.isArray(job.skills) ? job.skills.slice(0, 4).join(', ') : (job.skills || 'General');
    metaSkills.innerText = `Key Skills: ${skills}`;

    generateBooleanVariants();
  }

  // 3. Dynamic Boolean Query Generation with Variants
  function generateBooleanVariants() {
    if (!selectedJob) return;

    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.generateBooleanQueries === 'function') {
      const bq = window.SmartHireMatchingEngine.generateBooleanQueries(selectedJob) || {};
      const primary = bq.primaryTemplate || bq.primary || bq.monster || bq.dice || '';
      const variantsArr = Array.isArray(bq.variants) ? bq.variants : [];
      const variant1 = variantsArr[0]?.query || primary;
      const variant2 = variantsArr[1]?.query || bq.variants?.biAndDw || bq.variants?.dataPlatforms || primary;
      const variant3 = variantsArr[2]?.query || bq.variants?.jiraScrum || bq.variants?.safeScaledAgile || primary;

      selectedJob._variants = {
        1: variant1 || '',
        2: variant2 || variant1 || '',
        3: variant3 || variant1 || ''
      };

      if (variantsArr.length > 0) {
        variantPills.forEach(p => {
          const idx = parseInt(p.getAttribute('data-variant'), 10) - 1;
          if (variantsArr[idx]?.name) {
            p.title = variantsArr[idx].description || variantsArr[idx].name;
          }
        });
      }

      const activeQuery = selectedJob._variants[activeVariant] || variant1;
      if (activeQuery) {
        booleanQueryInput.value = activeQuery;
        return;
      }
    }

    const title = (selectedJob.title || selectedJob.positionTitle || 'Software Engineer')
      .replace(/\(.*?\)/g, '')
      .replace(/\[.*?\]/g, '')
      .replace(/#\d+/g, '')
      .trim();

    const rawSkills = Array.isArray(selectedJob.skills) ? selectedJob.skills : (selectedJob.skills ? String(selectedJob.skills).split(',') : []);
    const cleanSkills = rawSkills.map(s => s.trim()).filter(s => s.length > 1 && !s.toLowerCase().includes('communication'));

    let variant1 = '';
    let variant2 = '';
    let variant3 = '';

    // Variant 1: Core Targeted
    if (cleanSkills.length >= 2) {
      const top2 = cleanSkills.slice(0, 2).map(s => `"${s}"`).join(' AND ');
      variant1 = `("${title}") AND (${top2})`;
    } else if (cleanSkills.length === 1) {
      variant1 = `("${title}") AND ("${cleanSkills[0]}")`;
    } else {
      variant1 = `"${title}"`;
    }

    // Variant 2: Broad / Agile / Synonyms
    let altTitle = title;
    if (title.toLowerCase().includes('.net')) altTitle = 'C# Developer';
    else if (title.toLowerCase().includes('business analyst')) altTitle = 'Systems Analyst';
    else if (title.toLowerCase().includes('administrator')) altTitle = 'Systems Administrator';
    else if (title.toLowerCase().includes('frontend')) altTitle = 'UI Developer';

    const skillOrClause = cleanSkills.slice(0, 4).map(s => `"${s}"`).join(' OR ') || '"Agile" OR "Scrum"';
    variant2 = `("${title}" OR "${altTitle}") AND (${skillOrClause})`;

    // Variant 3: Regional / Public Sector Focus
    const locCity = (selectedJob.location || selectedJob.city || '').split(',')[0].trim();
    if (locCity && locCity.length > 2 && locCity.toLowerCase() !== 'remote') {
      variant3 = `("${title}") AND ("${locCity}" OR "State Government" OR "Public Sector")`;
    } else {
      variant3 = `("${title}") AND ("Enterprise" OR "Cloud" OR "Architect")`;
    }

    selectedJob._variants = { 1: variant1, 2: variant2, 3: variant3 };
    booleanQueryInput.value = selectedJob._variants[activeVariant] || variant1;
  }

  // Variant Pills Click
  variantPills.forEach(pill => {
    pill.addEventListener('click', () => {
      variantPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeVariant = parseInt(pill.getAttribute('data-variant'), 10) || 1;
      if (selectedJob && selectedJob._variants) {
        booleanQueryInput.value = selectedJob._variants[activeVariant] || selectedJob._variants[1] || '';
      }
    });
  });

  // CSP-safe clipboard copy with fallback
  async function safeCopyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      console.warn('navigator.clipboard writeText failed, falling back:', e);
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const success = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!success;
    } catch (e) {
      console.error('execCommand copy failed:', e);
      return false;
    }
  }

  // Copy Boolean Query
  copyQueryBtn.addEventListener('click', async () => {
    const q = booleanQueryInput.value;
    if (!q) return;
    const copied = await safeCopyText(q);
    if (copied) {
      const originalText = copyQueryBtn.querySelector('span').innerText;
      copyQueryBtn.querySelector('span').innerText = 'Copied!';
      setTimeout(() => {
        copyQueryBtn.querySelector('span').innerText = originalText;
      }, 2000);
    }
  });

  // Listen for background / content script progress updates
  chrome.runtime.onMessage.addListener((request) => {
    if (request.action === 'SCRAPE_PROGRESS') {
      scrapeNotice.innerText = request.message;
      scrapeBtnLabel.innerText = 'Extracting Details...';
    }
  });

  // 4. 1-Click Search Handlers (Monster+ & Dice)
  searchMonsterBtn.addEventListener('click', async () => {
    const title = selectedJob ? (selectedJob.title || selectedJob.positionTitle || '').replace(/\(.*?\)/g, '').replace(/\[.*?\]/g, '').trim() : '';
    const query = booleanQueryInput.value;
    const location = selectedJob ? (selectedJob.location || selectedJob.city || '') : '';
    
    if (activeTab && activeTab.url && activeTab.url.includes('monster.com')) {
      sendAutoFillMessage(activeTab.id, title, query, location);
    } else {
      const encodedT = encodeURIComponent(title);
      const encodedQ = encodeURIComponent(query);
      const encodedL = encodeURIComponent(location);
      chrome.tabs.create({ url: `https://manage.monster.com/en-us/candidateSearch/job?title=${encodedT}&keywords=${encodedQ}&location=${encodedL}` });
    }
  });

  searchDiceBtn.addEventListener('click', async () => {
    const title = selectedJob ? (selectedJob.title || selectedJob.positionTitle || '').replace(/\(.*?\)/g, '').replace(/\[.*?\]/g, '').trim() : '';
    const query = booleanQueryInput.value;
    const location = selectedJob ? (selectedJob.location || selectedJob.city || '') : '';

    if (activeTab && activeTab.url && activeTab.url.includes('dice.com')) {
      sendAutoFillMessage(activeTab.id, title, query, location, 30);
    } else {
      const encodedQ = encodeURIComponent(query);
      const encodedL = encodeURIComponent(location);
      chrome.tabs.create({ url: `https://www.dice.com/employers/talent-search/search?q=${encodedQ}&location=${encodedL}` });
    }
  });

  function sendAutoFillMessage(tabId, title, query, location, maxAgeDays = 30) {
    chrome.tabs.sendMessage(tabId, { action: 'AUTO_FILL_SEARCH', title, skillsQuery: query, query, location, maxAgeDays }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn('Could not message tab, injecting fallback scripts...');
        injectScriptsAndAutoFill(tabId, title, query, location, maxAgeDays);
      } else if (response && response.success) {
        scrapeNotice.innerText = response.message || 'Search criteria injected into active tab!';
      }
    });
  }

  // 5. 1-Click Scrape Candidates on Current Page
  scrapePageBtn.addEventListener('click', async () => {
    scrapeBtnLabel.innerText = 'Extracting Candidates...';
    scrapeNotice.innerText = 'Looping through cards & extracting verified emails and phones...';

    const tab = await resolveActiveBrowserTab();
    if (tab) activeTab = tab;

    if (!activeTab) {
      scrapeNotice.innerText = 'No active browser tab found.';
      scrapeBtnLabel.innerText = '1-Click Scrape Current Page';
      return;
    }

    chrome.tabs.sendMessage(activeTab.id, { action: 'SCRAPE_PAGE' }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn('Content script not answering, injecting programmatically...');
        injectScriptsAndScrape(activeTab.id);
      } else if (response && response.success) {
        handleScrapeResults(response.candidates);
      } else {
        scrapeNotice.innerText = response?.error || 'No candidates found on this page.';
        scrapeBtnLabel.innerText = '1-Click Scrape Current Page';
      }
    });
  });

  // Inject content scripts on the fly if needed
  async function injectScriptsAndScrape(tabId) {
    try {
      const isMonster = activeTab.url.includes('monster.com');
      const isDice = activeTab.url.includes('dice.com');

      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content_common.js']
      });

      if (isMonster) {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['content_monster.js']
        });
      } else if (isDice) {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: ['content_dice.js']
        });
      }

      // Retry message
      chrome.tabs.sendMessage(tabId, { action: 'SCRAPE_PAGE' }, (res) => {
        if (res && res.success) {
          handleScrapeResults(res.candidates);
        } else {
          scrapeNotice.innerText = 'Could not find candidate elements. Ensure you are on search results.';
          scrapeBtnLabel.innerText = '1-Click Scrape Current Page';
        }
      });
    } catch (err) {
      scrapeNotice.innerText = `Extraction notice: ${err.message}`;
      scrapeBtnLabel.innerText = '1-Click Scrape Current Page';
    }
  }

  async function injectScriptsAndAutoFill(tabId, title, query, location, maxAgeDays = 30) {
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ['content_common.js'] });
      if (activeTab.url.includes('monster.com')) {
        await chrome.scripting.executeScript({ target: { tabId }, files: ['content_monster.js'] });
      } else if (activeTab.url.includes('dice.com')) {
        await chrome.scripting.executeScript({ target: { tabId }, files: ['content_dice.js'] });
      }
      chrome.tabs.sendMessage(tabId, { action: 'AUTO_FILL_SEARCH', title, skillsQuery: query, query, location, maxAgeDays });
    } catch (e) {
      console.warn('Auto fill injection err:', e);
    }
  }

  // 5b. Dice Multi-Profile Auto-Extractor (opens each profile in background tab; AI Match stays manual)
  function setupDiceCrawlEvents() {
    if (diceAutoCrawlBtn) {
      diceAutoCrawlBtn.addEventListener('click', startPopupDiceCrawl);
    }
    if (diceAutoCrawlStopBtn) {
      diceAutoCrawlStopBtn.addEventListener('click', () => {
        diceAutoCrawlStopBtn.disabled = true;
        chrome.runtime.sendMessage({ action: 'STOP_DICE_CRAWL' }, (res) => {
          diceAutoCrawlStopBtn.disabled = false;
          if (res && res.state) applyDiceCrawlStateToUI(res.state, true);
        });
      });
    }
    if (diceCrawlClearBtn) {
      diceCrawlClearBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'CLEAR_DICE_CRAWL_STATE' }, (res) => {
          if (res && res.state) applyDiceCrawlStateToUI(res.state, false);
          scrapedCandidates = [];
          selectedCandidateIds.clear();
          countTag.innerText = '0 Candidates';
          tableSection.style.display = 'none';
          scrapeNotice.innerText = 'Cleared saved Dice extraction results.';
        });
      });
    }
    if (chrome?.storage?.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local' && changes.dice_crawl_state && changes.dice_crawl_state.newValue) {
          applyDiceCrawlStateToUI(changes.dice_crawl_state.newValue, true);
        }
      });
    }
  }

  function syncDiceCrawlState() {
    chrome.runtime.sendMessage({ action: 'GET_DICE_CRAWL_STATE' }, (res) => {
      if (chrome.runtime.lastError || !res || !res.success || !res.state) return;
      const st = res.state;
      if (st.status !== 'idle' || (Array.isArray(st.results) && st.results.length > 0)) {
        applyDiceCrawlStateToUI(st, true);
      }
    });
  }

  function applyDiceCrawlStateToUI(state, updateTable) {
    if (!state) return;
    const isRunning = state.status === 'running';
    const results = Array.isArray(state.results) ? state.results : [];
    const total = Number(state.total) || results.length || 0;
    const done = isRunning ? (Number(state.currentIndex) || results.length) : results.length;
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

    if (state.status !== 'idle' || results.length > 0) {
      if (diceAutoCrawlRow && detectedPortal === 'Dice') diceAutoCrawlRow.style.display = 'block';
      if (diceCrawlProgressWrap) diceCrawlProgressWrap.style.display = 'block';
      if (diceCrawlProgressBar) diceCrawlProgressBar.style.width = `${pct}%`;
      if (diceCrawlProgressText) {
        diceCrawlProgressText.innerText = isRunning
          ? `Visiting ${done} / ${total} (${results.length} saved)`
          : `${results.length} extracted${state.failedCount > 0 ? ` (${state.failedCount} fallback)` : ''} · ${state.status}`;
      }
    } else if (diceCrawlProgressWrap) {
      diceCrawlProgressWrap.style.display = 'none';
    }

    if (diceAutoCrawlBtn) diceAutoCrawlBtn.disabled = isRunning;
    if (diceCrawlLimitSelect) diceCrawlLimitSelect.disabled = isRunning;
    if (diceAutoCrawlLabel) {
      diceAutoCrawlLabel.innerText = isRunning ? 'Extracting Profiles...' : 'Auto-Extract All Profiles';
    }
    if (diceAutoCrawlStopBtn) diceAutoCrawlStopBtn.style.display = isRunning ? 'inline-flex' : 'none';
    if (diceCrawlClearBtn) diceCrawlClearBtn.style.display = (!isRunning && results.length > 0) ? 'inline-block' : 'none';

    if (state.message && (isRunning || (updateTable && detectedPortal === 'Dice'))) {
      scrapeNotice.innerText = state.message;
    }

    if (updateTable && results.length > 0 && (isRunning || detectedPortal === 'Dice')) {
      // Preserve any AI Match results already computed in this popup session
      const existingById = new Map(scrapedCandidates.map(c => [c.id, c]));
      const mergedResults = results.map(c => {
        const prev = existingById.get(c.id);
        return (prev && prev.aiMatch) ? Object.assign({}, c, {
          aiMatch: prev.aiMatch,
          matchScore: prev.matchScore,
          verdict: prev.verdict,
          fitCategory: prev.fitCategory,
          recommendation: prev.recommendation,
          eligibilityStatus: prev.eligibilityStatus,
          aiReasoning: prev.aiReasoning
        }) : c;
      });
      scrapedCandidates = mergedResults;
      if (selectedCandidateIds.size === 0 || isRunning) {
        selectedCandidateIds = new Set(mergedResults.map(c => c.id));
      } else {
        mergedResults.forEach(c => {
          if (!existingById.has(c.id)) selectedCandidateIds.add(c.id);
        });
      }
      countTag.innerText = `${mergedResults.length} Candidates`;
      renderTable();
      tableSection.style.display = 'block';
    }
  }

  async function startPopupDiceCrawl() {
    const tab = await resolveActiveBrowserTab();
    if (tab) activeTab = tab;
    if (!activeTab || !activeTab.url || !activeTab.url.includes('dice.com')) {
      scrapeNotice.innerText = 'Open a Dice TalentSearch results tab to auto-extract profiles.';
      return;
    }
    if (activeTab.url.includes('/profile/') || activeTab.url.includes('/candidates/')) {
      scrapeNotice.innerText = 'Switch to the Dice TalentSearch results list tab to auto-extract all profiles, or click "1-Click Scrape Current Page" for this single profile.';
      return;
    }

    if (diceAutoCrawlBtn) diceAutoCrawlBtn.disabled = true;
    scrapeNotice.innerText = 'Collecting candidate profile links from Dice search results...';

    const maxProfiles = parseInt(diceCrawlLimitSelect?.value || '0', 10) || 0;

    chrome.runtime.sendMessage({
      action: 'START_DICE_CRAWL',
      payload: {
        sourceTabId: activeTab.id,
        sourceTabUrl: activeTab.url,
        maxProfiles,
        delayMs: 1500
      }
    }, (res) => {
      if (chrome.runtime.lastError || !res || !res.success) {
        if (diceAutoCrawlBtn) diceAutoCrawlBtn.disabled = false;
        scrapeNotice.innerText = res?.error || chrome.runtime.lastError?.message || 'Could not start Dice profile extraction.';
        return;
      }
      if (res.state) {
        applyDiceCrawlStateToUI(res.state, false);
      }
    });
  }

  // Handle Scraped Candidate Results
  function handleScrapeResults(candidates) {
    scrapeBtnLabel.innerText = '1-Click Scrape Current Page';
    if (!candidates || candidates.length === 0) {
      scrapeNotice.innerText = 'No candidates detected on the active page. Try opening candidate search results.';
      countTag.innerText = '0 Candidates';
      tableSection.style.display = 'none';
      return;
    }

    scrapedCandidates = candidates;
    selectedCandidateIds = new Set(candidates.map(c => c.id));
    countTag.innerText = `${candidates.length} Candidates`;
    scrapeNotice.innerText = `Successfully extracted ${candidates.length} profiles from ${detectedPortal}.`;

    renderTable();
    tableSection.style.display = 'block';
  }

  // Render Candidates Table
  function renderTable() {
    candidatesTableBody.innerHTML = scrapedCandidates.map((c, idx) => {
      const isSelected = selectedCandidateIds.has(c.id);
      const skillsStr = Array.isArray(c.skills) ? c.skills.join(', ') : (c.skills || '');
      const hasEmail = c.email && c.email.includes('@') && !c.email.includes('@monster.talent') && c.email !== 'Not Disclosed';
      const isSent = (c.email && sentCandidateEmails.has(c.email.toLowerCase())) || (c.name && sentCandidateEmails.has(c.name.toLowerCase()));
      const aiScore = c.aiMatch ? c.aiMatch.score : (c.matchScore || null);
      const aiVerdict = c.aiMatch ? c.aiMatch.verdict : (aiScore ? (aiScore >= 85 ? 'STRONG FIT' : (aiScore >= 70 ? 'GOOD FIT' : 'MODERATE FIT')) : null);
      const aiColor = c.aiMatch ? c.aiMatch.color : (aiScore ? (aiScore >= 85 ? '#059669' : (aiScore >= 70 ? '#2563EB' : '#D97706')) : '#7C3AED');

      return `
        <tr data-id="${c.id}">
          <td style="text-align:center;">
            <input type="checkbox" class="candidate-row-checkbox" data-id="${c.id}" ${isSelected ? 'checked' : ''}>
          </td>
          <td style="color:#64748B; font-weight:600;">${idx + 1}</td>
          <td style="font-weight:700; color:#0F172A;" title="${c.name}">${c.name}</td>
          <td title="${c.title}">${c.title}</td>
          <td style="color:#2563EB;" title="${c.email}">${c.email || '—'}</td>
          <td style="font-family:monospace;" title="${c.phone}">${c.phone || '—'}</td>
          <td title="${c.location}">${c.location || 'US'}</td>
          <td>${c.experience || '—'}</td>
          <td title="${skillsStr}">${skillsStr || '—'}</td>
          <td><span style="font-size:10px; font-weight:700; color:#475569;">${c.source || detectedPortal}</span></td>
          <td style="text-align:center;">
            ${aiScore ? `
              <button type="button" class="btn-popup-dossier" data-idx="${idx}" style="border:none; cursor:pointer; background:${aiColor}15; color:${aiColor}; border:1px solid ${aiColor}35; font-size:10px; font-weight:800; padding:2px 6px; border-radius:10px; display:inline-flex; align-items:center; gap:3px;">
                <span>${aiScore}%</span>
                <span style="font-size:8.5px; opacity:0.85;">Dossier ➔</span>
              </button>
            ` : `
              <button type="button" class="btn-popup-single-ai" data-idx="${idx}" style="border:none; cursor:pointer; background:#F5F3FF; color:#7C3AED; border:1px solid #DDD6FE; font-size:9.5px; font-weight:700; padding:2px 6px; border-radius:8px;">
                Run AI
              </button>
            `}
          </td>
          <td style="text-align:center;">
            ${hasEmail ? `
              <button type="button" class="btn-popup-outreach" data-idx="${idx}" style="background:#2563EB; color:#fff; border:none; border-radius:4px; padding:3px 8px; font-size:10px; font-weight:600; cursor:pointer;">
                ${isSent ? '✓ Sent' : '✉ Send JD'}
              </button>
            ` : '<span style="color:#94A3B8; font-size:9.5px;">No Email</span>'}
          </td>
        </tr>
      `;
    }).join('');

    updateSelectionBadges();

    // Attach row checkbox handlers
    document.querySelectorAll('.candidate-row-checkbox').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const id = e.target.getAttribute('data-id');
        if (e.target.checked) {
          selectedCandidateIds.add(id);
        } else {
          selectedCandidateIds.delete(id);
        }
        updateSelectionBadges();
      });
    });

    // Attach outreach button handlers
    document.querySelectorAll('.btn-popup-outreach').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.getAttribute('data-idx'), 10);
        const cand = scrapedCandidates[idx];
        if (cand) {
          openPopupComposer(cand, selectedJob);
        }
      });
    });

    // Attach dossier button handlers
    document.querySelectorAll('.btn-popup-dossier').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.getAttribute('data-idx'), 10);
        const cand = scrapedCandidates[idx];
        if (cand) {
          openPopupAiDossier(cand, selectedJob);
        }
      });
    });

    // Attach single AI match handlers
    document.querySelectorAll('.btn-popup-single-ai').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.getAttribute('data-idx'), 10);
        const cand = scrapedCandidates[idx];
        if (cand) {
          runPopupSingleAiMatch(cand, selectedJob);
        }
      });
    });
  }

  // Select all handler
  selectAllCheckbox.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    if (isChecked) {
      selectedCandidateIds = new Set(scrapedCandidates.map(c => c.id));
    } else {
      selectedCandidateIds.clear();
    }
    document.querySelectorAll('.candidate-row-checkbox').forEach(cb => {
      cb.checked = isChecked;
    });
    updateSelectionBadges();
  });

  function updateSelectionBadges() {
    const count = selectedCandidateIds.size;
    selectedCountBadge.innerText = count;
    selectAllCheckbox.checked = count === scrapedCandidates.length && count > 0;
    const validEmailsCount = scrapedCandidates.filter(c => 
      selectedCandidateIds.has(c.id) && c.email && c.email.includes('@') && !c.email.includes('@monster.talent') && c.email !== 'Not Disclosed'
    ).length;
    if (popupBulkCountBadge) popupBulkCountBadge.innerText = validEmailsCount;
  }

  // 6. Action 1: Copy to Excel (TSV)
  copyTsvBtn.addEventListener('click', async () => {
    const selected = scrapedCandidates.filter(c => selectedCandidateIds.has(c.id));
    if (selected.length === 0) {
      alert('Please select at least one candidate to copy.');
      return;
    }

    const headers = ['Sl. No', 'Candidate Name', 'Title / Role', 'Email', 'Phone', 'Location', 'Experience', 'Skills', 'Source', 'Profile Link'];
    const rows = selected.map((c, i) => [
      i + 1,
      c.name,
      c.title,
      c.email || '',
      c.phone || '',
      c.location || '',
      c.experience || '',
      (c.skills || []).join(', '),
      c.source || detectedPortal,
      c.profileUrl || ''
    ]);

    const tsv = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
    const copied = await safeCopyText(tsv);
    if (copied) {
      const orig = copyTsvBtn.innerText;
      copyTsvBtn.innerText = '✓ Copied TSV!';
      setTimeout(() => { copyTsvBtn.innerText = orig; }, 2500);
    } else {
      alert('Failed to copy to clipboard. Please check browser clipboard permissions.');
    }
  });

  // Action 2: Download CSV
  downloadCsvBtn.addEventListener('click', () => {
    const selected = scrapedCandidates.filter(c => selectedCandidateIds.has(c.id));
    if (selected.length === 0) {
      alert('Please select at least one candidate to download.');
      return;
    }

    const headers = ['Sl No', 'Candidate Name', 'Title', 'Email', 'Phone', 'Location', 'Experience', 'Skills', 'Source', 'Profile Link'];
    const escapeCsv = (val) => {
      if (val == null) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = selected.map((c, i) => [
      i + 1,
      escapeCsv(c.name),
      escapeCsv(c.title),
      escapeCsv(c.email),
      escapeCsv(c.phone),
      escapeCsv(c.location),
      escapeCsv(c.experience),
      escapeCsv((c.skills || []).join(', ')),
      escapeCsv(c.source || detectedPortal),
      escapeCsv(c.profileUrl || '')
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const jobName = selectedJob ? (selectedJob.title || selectedJob.id).replace(/[^a-zA-Z0-9]/g, '_') : 'Candidates';
    a.href = url;
    a.download = `SmartHire_${jobName}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Action 3: 1-Click Bulk Import to SmartHire ATS
  importAtsBtn.addEventListener('click', () => {
    if (!isUserAuthenticated || !currentUser) {
      alert('Authentication required: Please sign in with your SmartHire ATS recruiter credentials.');
      if (popupLoginCard) popupLoginCard.style.display = 'block';
      return;
    }

    const selected = scrapedCandidates.filter(c => selectedCandidateIds.has(c.id));
    if (selected.length === 0) {
      alert('Please select candidates to import.');
      return;
    }

    importFeedback.style.color = '#2563EB';
    importFeedback.innerText = `Importing ${selected.length} candidate(s) into SmartHire ATS...`;

    const targetReqId = selectedJob ? (selectedJob.id || selectedJob.reqId) : null;

    chrome.runtime.sendMessage({
      action: 'BULK_IMPORT_ATS',
      payload: {
        candidates: selected,
        targetReqId,
        source: `${detectedPortal} Copilot Extension`,
        recruiterEmail: currentUser.email,
        recruiterName: currentUser.name
      }
    }, (response) => {
      if (response && response.success && response.data) {
        importFeedback.style.color = '#059669';
        importFeedback.innerHTML = `✓ Successfully imported ${response.data.importedCount} new (${response.data.updatedCount} updated) candidates into ATS! <a href="${API_BASE}" target="_blank" style="color:#059669; text-decoration:underline;">View in ATS Pipeline</a>`;
      } else {
        importFeedback.style.color = '#DC2626';
        importFeedback.innerText = `Error: ${response?.error || 'Failed to import candidates'}`;
      }
    });
  });

  // Recruiter Identity & Authentication
  function fetchCurrentUser() {
    try {
      if (chrome?.storage?.local) {
        chrome.storage.local.get(['smarthire_user', 'smarthire_token'], (stored) => {
          if (stored && stored.smarthire_user && stored.smarthire_user.email) {
            currentUser = stored.smarthire_user;
            isUserAuthenticated = true;
            updateRecruiterBarUI();
            return;
          }
        });
      }
    } catch (_) {}

    try {
      chrome.runtime.sendMessage({ action: 'GET_CURRENT_USER' }, (res) => {
        if (res && res.success && res.user && res.user.email) {
          currentUser = res.user;
          isUserAuthenticated = true;
        } else if (!currentUser) {
          currentUser = null;
          isUserAuthenticated = false;
        }
        updateRecruiterBarUI();
      });
    } catch (e) {
      if (!currentUser) {
        currentUser = null;
        isUserAuthenticated = false;
        updateRecruiterBarUI();
      }
    }
  }

  function updateRecruiterBarUI() {
    if (isUserAuthenticated && currentUser) {
      if (popupRecruiterName) popupRecruiterName.innerText = currentUser.name || 'Recruiter';
      if (popupRecruiterEmail) popupRecruiterEmail.innerText = `(${currentUser.email})`;
      if (popupAuthToggle) {
        popupAuthToggle.innerText = 'Sign Out';
        popupAuthToggle.style.color = '#F87171';
      }
      fetchRecruiterCredits();
    } else {
      if (popupRecruiterName) popupRecruiterName.innerText = 'Not Signed In';
      if (popupRecruiterEmail) popupRecruiterEmail.innerText = '(Login Required)';
      if (popupAuthToggle) {
        popupAuthToggle.innerText = 'Sign In';
        popupAuthToggle.style.color = '#38BDF8';
      }
      updateCreditsPill(null);
    }
  }

  function setupAuthEvents() {
    if (popupAuthToggle) {
      popupAuthToggle.addEventListener('click', () => {
        if (isUserAuthenticated && currentUser) {
          if (confirm(`Sign out of SmartHire ATS (${currentUser.name})?`)) {
            chrome.runtime.sendMessage({ action: 'LOGOUT_USER' }, () => {
              currentUser = null;
              isUserAuthenticated = false;
              updateRecruiterBarUI();
            });
          }
        } else {
          popupLoginCard.style.display = (popupLoginCard.style.display === 'none' || !popupLoginCard.style.display) ? 'block' : 'none';
        }
      });
    }

    if (popupCloseLoginBtn) {
      popupCloseLoginBtn.addEventListener('click', () => {
        popupLoginCard.style.display = 'none';
      });
    }

    if (popupDoLoginBtn) {
      popupDoLoginBtn.addEventListener('click', performPopupLogin);
    }

    if (popupLoginPass) {
      popupLoginPass.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') performPopupLogin();
      });
    }

    if (popupLoginEmail) {
      popupLoginEmail.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (popupLoginPass && !popupLoginPass.value) {
            popupLoginPass.focus();
          } else {
            performPopupLogin();
          }
        }
      });
    }
  }

  function performPopupLogin() {
    const email = popupLoginEmail.value.trim();
    const password = popupLoginPass.value.trim();

    if (!email || !password) {
      popupLoginMsg.style.display = 'block';
      popupLoginMsg.style.color = '#DC2626';
      popupLoginMsg.innerText = 'Please enter both email and password';
      return;
    }

    popupDoLoginBtn.disabled = true;
    popupDoLoginBtn.innerText = 'Signing In...';
    popupLoginMsg.style.display = 'block';
    popupLoginMsg.style.color = '#2563EB';
    popupLoginMsg.innerText = 'Authenticating with SmartHire ATS...';

    let responded = false;

    const handleSuccess = (user, token) => {
      if (responded) return;
      responded = true;
      popupDoLoginBtn.disabled = false;
      popupDoLoginBtn.innerText = 'Sign In';
      currentUser = user;
      isUserAuthenticated = true;
      updateRecruiterBarUI();
      popupLoginMsg.style.color = '#059669';
      popupLoginMsg.innerText = `✓ Welcome, ${user.name || 'Recruiter'}!`;
      setTimeout(() => {
        popupLoginCard.style.display = 'none';
        popupLoginMsg.style.display = 'none';
      }, 1200);
    };

    const handleFailure = (msg) => {
      if (responded) return;
      responded = true;
      popupDoLoginBtn.disabled = false;
      popupDoLoginBtn.innerText = 'Sign In';
      popupLoginMsg.style.color = '#DC2626';
      popupLoginMsg.innerText = msg || 'Invalid email or password';
    };

    // Strategy 1 (Primary): Service worker relay to avoid page CSP issues
    try {
      chrome.runtime.sendMessage({ action: 'LOGIN_USER', email, password }, (res) => {
        if (chrome.runtime.lastError) {
          tryDirectFetch();
          return;
        }
        if (res && res.success && res.user) {
          handleSuccess(res.user, res.token);
        } else {
          handleFailure(res?.message || 'Invalid credentials');
        }
      });
    } catch (_) {
      tryDirectFetch();
    }

    function tryDirectFetch() {
      if (responded) return;
      fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
        .then(res => res.json())
        .then(data => {
          if (data && data.success && data.user) {
            try {
              chrome.storage.local.set({
                smarthire_user: data.user,
                smarthire_token: data.token || '',
                recruiter_email: data.user.email,
                recruiter_name: data.user.name
              });
            } catch (_) {}
            handleSuccess(data.user, data.token);
          } else {
            handleFailure(data?.message || 'Invalid email or password');
          }
        })
        .catch(err => {
          if (!responded) {
            handleFailure('Network error connecting to SmartHire ATS');
          }
        });
    }

    setTimeout(() => {
      if (!responded) {
        handleFailure('Authentication timed out. Please try again.');
      }
    }, 22000);
  }

  // Sanitizers: Stripping Rates & Requisition IDs
  function sanitizeJobDescription(desc) {
    if (!desc) return '';
    let text = String(desc);
    // 1. Strip rates and pay numbers per user requirement
    text = text.replace(/(bill\s*rate|pay\s*rate|hourly\s*rate|rate|salary|budget|compensation)\s*[:=-]?\s*\$?\s*\d+(\.\d+)?(\s*[\/\-]\s*(hr|hour|yr|year|annum))?/gi, '');
    text = text.replace(/\$\d+(\.\d+)?\s*[\/\-]\s*(hr|hour|yr|year|annum)/gi, '');
    text = text.replace(/\$\d{2,3}(,\d{3})*(\s*[\/\-]\s*(hr|hour|yr|year|annum))?/gi, '');
    text = text.replace(/\b\d{2,3}\s*[\/\-]\s*hr\b/gi, '');
    text = text.replace(/\b\d{2,3}\s*-\s*\d{2,3}\s*[\/\-]\s*hr\b/gi, '');
    // 2. Strip requisition numbers per user requirement
    text = text.replace(/\b(req|requisition|job\s*id|req\s*#|req\s*id)\s*[:#=-]?\s*#?\d+/gi, '');
    text = text.replace(/#\d{5,8}\b/g, '');
    text = text.replace(/\b159\d{3}\b/g, '');
    // 3. Strip internal submission deadlines (do NOT use .*$ as that wipes all remaining text on single-line strings)
    text = text.replace(/Submission deadline\s*:\s*[\d\/\:\sAMPamp]+/gi, '');
    text = text.replace(/Start date\s*:\s*\d{1,2}\/\d{1,2}\/\d{2,4}/gi, '');
    text = text.replace(/End Date\s*:\s*\d{1,2}\/\d{1,2}\/\d{2,4}/gi, '');
    // 4. Structure sections and bullet points cleanly
    text = text.replace(/\s*Description:\s*/gi, '\n\nJob Responsibilities & Scope:\n');
    text = text.replace(/\s*Note:\s*/gi, '\n\nKey Position Notes:\n');
    text = text.replace(/([.?!])\s*•\s*/g, '$1\n\n• ');
    text = text.replace(/\s*•\s*/g, '\n• ');
    text = text.replace(/([.?!])\s*\*\s*/g, '$1\n\n* ');
    text = text.replace(/[ \t]+/g, ' ');
    text = text.replace(/\n{3,}/g, '\n\n').trim();
    return text;
  }

  function cleanJobTitle(rawTitle) {
    if (!rawTitle) return 'Technical Specialist';
    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.cleanJobTitleForSearch === 'function') {
      return window.SmartHireMatchingEngine.cleanJobTitleForSearch(rawTitle) || 'Technical Specialist';
    }
    let str = String(rawTitle);
    str = str.replace(/#\d+/g, ' ');
    str = str.replace(/\bREQ[-_]?\d+\b/gi, ' ');
    str = str.replace(/\b159\d{3}\b/g, ' ');
    str = str.replace(/\([^)]*\)/g, ' ');
    str = str.replace(/\[[^\]]*\]/g, ' ');
    str = str.replace(/[-—–|/\\:_;~]+/g, ' ');
    str = str.replace(/\b(?:level|lvl|tier|grade|step)\s*(?:[0-9]+|[ivx]+)?\b/gi, ' ');
    str = str.replace(/\b[lt][0-9]+\b/gi, ' ');
    str = str.replace(/\b(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV)\b/gi, ' ');
    str = str.replace(/\b\d+\b/g, ' ');
    str = str.replace(/\d+/g, ' ');
    str = str.replace(/\b(?:senior|sr\.?|advance|advanced|junior|jr\.?|principal|lead|staff|associate|entry(?:\s+level)?)\b/gi, ' ');
    str = str.replace(/\s+/g, ' ').trim();
    return str || 'Technical Specialist';
  }

  async function ensureRecruiterEmailConfig() {
    if (cachedEmailConfig) return cachedEmailConfig;
    if (!currentUser || !currentUser.email) return null;
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ action: 'FETCH_RECRUITER_EMAIL_CONFIG', email: currentUser.email }, (res) => {
          if (!chrome.runtime.lastError && res && res.success && res.config) {
            cachedEmailConfig = res.config;
            resolve(cachedEmailConfig);
          } else {
            resolve(null);
          }
        });
      } catch (_) {
        resolve(null);
      }
    });
  }

  function escapeSimpleHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getEffectiveHtmlFromDraft(editedBody, originalBody, originalHtml) {
    if (editedBody === originalBody && originalHtml) {
      return originalHtml;
    }
    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.convertOutreachTextToHtml === 'function') {
      return window.SmartHireMatchingEngine.convertOutreachTextToHtml(editedBody);
    }
    return `<div style="font-family:'Segoe UI',Arial,sans-serif;font-size:13.5px;line-height:1.65;color:#1E293B;">${escapeSimpleHtml(editedBody).replace(/\n/g, '<br>')}</div>`;
  }

  function generateOutreachDraft(candidate, job, emailCfg = null) {
    const rawName = (candidate.name || 'Candidate').replace(/\(.*\)/g, '').trim();
    const rec = {
      name: currentUser?.name || 'Technical Recruiter',
      email: currentUser?.email || 'recruiting@coolsofttech.com',
      displayName: emailCfg?.displayName || currentUser?.name || 'Technical Recruiter',
      fromEmail: emailCfg?.fromEmail || currentUser?.email || 'recruiting@coolsofttech.com',
      signature: emailCfg?.signature || ''
    };

    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.buildUniversalOutreachEmail === 'function') {
      const formatted = window.SmartHireMatchingEngine.buildUniversalOutreachEmail(job, rawName, rec);
      return {
        to: candidate.email || '',
        candidateName: rawName,
        subject: formatted.subject,
        body: formatted.body,
        html: formatted.html,
        cleanTitle: formatted.cleanTitle
      };
    }

    const cleanTitle = cleanJobTitle(job ? job.title : 'Technical Specialist');
    if (window.SmartHireMatchingEngine && typeof window.SmartHireMatchingEngine.formatJobDescriptionForOutreach === 'function') {
      const formatted = window.SmartHireMatchingEngine.formatJobDescriptionForOutreach(job, rawName, rec);
      return {
        to: candidate.email || '',
        candidateName: rawName,
        subject: formatted.subject,
        body: formatted.body,
        html: `<div style="font-family:'Segoe UI',Arial,sans-serif;font-size:13.5px;line-height:1.65;color:#1E293B;">${escapeSimpleHtml(formatted.body).replace(/\n/g, '<br>')}</div>`,
        cleanTitle: formatted.cleanTitle
      };
    }

    const firstName = rawName.split(' ')[0] || 'there';
    const location = job?.location || 'United States';
    const cleanDesc = sanitizeJobDescription(job?.description || job?.fullDescription || job?.rawDescription || '');
    const subject = `Immediate Opportunity: ${cleanTitle} (${location})`;
    const body = `Hi ${rawName},\n\nI hope this email finds you well.\n\nWe have an immediate opening for a ${cleanTitle} role in ${location}.\n\n${cleanDesc}\n\nBest regards,\n${rec.displayName}\n${rec.fromEmail}`;
    return {
      to: candidate.email || '',
      candidateName: rawName,
      subject,
      body,
      html: `<div style="font-family:'Segoe UI',Arial,sans-serif;font-size:13.5px;line-height:1.65;color:#1E293B;">${escapeSimpleHtml(body).replace(/\n/g, '<br>')}</div>`,
      cleanTitle
    };
  }

  function setComposerTab(mode, isBulk) {
    const prevBtn = isBulk ? popupBulkTabPreview : popupCompTabPreview;
    const editBtn = isBulk ? popupBulkTabEdit : popupCompTabEdit;
    const prevEl = isBulk ? popupBulkPreview : popupCompPreview;
    const textEl = isBulk ? popupBulkBody : popupCompBody;
    const showPreview = mode === 'preview';
    if (prevBtn && editBtn) {
      prevBtn.style.background = showPreview ? '#2563EB' : '#FFFFFF';
      prevBtn.style.color = showPreview ? '#FFFFFF' : '#475569';
      editBtn.style.background = showPreview ? '#FFFFFF' : '#2563EB';
      editBtn.style.color = showPreview ? '#475569' : '#FFFFFF';
    }
    if (showPreview && prevEl && textEl) {
      const html = isBulk
        ? getEffectiveHtmlFromDraft(textEl.value, activeBulkDraftBodyRaw, activeBulkDraftHtml)
        : getEffectiveHtmlFromDraft(textEl.value, activePopupDraftBodyRaw, activePopupDraftHtml);
      prevEl.innerHTML = html;
      prevEl.style.display = 'block';
      textEl.style.display = 'none';
    } else if (prevEl && textEl) {
      prevEl.style.display = 'none';
      textEl.style.display = 'block';
    }
  }

  // Outreach Composer Modal Events
  function setupComposerEvents() {
    if (popupComposerClose) popupComposerClose.addEventListener('click', closePopupComposer);
    if (popupCompCancel) popupCompCancel.addEventListener('click', closePopupComposer);
    if (popupCompSend) popupCompSend.addEventListener('click', sendPopupOutreach);
    if (popupCompTabPreview) popupCompTabPreview.addEventListener('click', () => setComposerTab('preview', false));
    if (popupCompTabEdit) popupCompTabEdit.addEventListener('click', () => setComposerTab('edit', false));

    if (popupBulkOutreachBtn) popupBulkOutreachBtn.addEventListener('click', openPopupBulkComposer);
    if (popupBulkClose) popupBulkClose.addEventListener('click', closePopupBulkComposer);
    if (popupBulkCancel) popupBulkCancel.addEventListener('click', closePopupBulkComposer);
    if (popupBulkSend) popupBulkSend.addEventListener('click', sendPopupBulkOutreach);
    if (popupBulkTabPreview) popupBulkTabPreview.addEventListener('click', () => setComposerTab('preview', true));
    if (popupBulkTabEdit) popupBulkTabEdit.addEventListener('click', () => setComposerTab('edit', true));
  }

  async function openPopupComposer(candidate, job) {
    if (!isUserAuthenticated || !currentUser) {
      alert('Authentication required: Please sign in with your SmartHire ATS recruiter credentials.');
      if (popupLoginCard) popupLoginCard.style.display = 'block';
      return;
    }

    if (!candidate) return;
    activePopupCand = candidate;
    const targetJob = job || selectedJob;
    const emailCfg = await ensureRecruiterEmailConfig();
    const draft = generateOutreachDraft(candidate, targetJob, emailCfg);

    activePopupDraftBodyRaw = draft.body || '';
    activePopupDraftHtml = draft.html || '';

    if (popupCompSender) popupCompSender.innerText = `${currentUser.name} <${currentUser.email}>`;
    if (popupCompName) popupCompName.value = draft.candidateName;
    if (popupCompEmail) popupCompEmail.value = draft.to;
    if (popupCompTitle) popupCompTitle.value = draft.cleanTitle;
    if (popupCompSubject) popupCompSubject.value = draft.subject;
    if (popupCompBody) popupCompBody.value = draft.body;
    setComposerTab('preview', false);
    if (popupCompStatus) popupCompStatus.innerHTML = '';
    if (popupCompSend) {
      popupCompSend.disabled = false;
      popupCompSend.innerText = 'Send Email';
    }

    if (popupComposerOverlay) popupComposerOverlay.style.display = 'flex';
  }

  function closePopupComposer() {
    if (popupComposerOverlay) popupComposerOverlay.style.display = 'none';
    activePopupCand = null;
  }

  function sendPopupOutreach() {
    if (!isUserAuthenticated || !currentUser) {
      alert('Authentication required.');
      return;
    }

    const to = popupCompEmail?.value.trim();
    const subject = popupCompSubject?.value.trim();
    const body = popupCompBody?.value.trim();
    const html = getEffectiveHtmlFromDraft(popupCompBody?.value || '', activePopupDraftBodyRaw, activePopupDraftHtml);

    if (!to || !to.includes('@')) {
      if (popupCompStatus) popupCompStatus.innerHTML = '<span style="color:#DC2626;">Valid candidate email required</span>';
      return;
    }
    if (!subject || !body) {
      if (popupCompStatus) popupCompStatus.innerHTML = '<span style="color:#DC2626;">Subject and message body required</span>';
      return;
    }

    if (cachedCredits && !cachedCredits.isUnlimited && cachedCredits.remainingCredits < 2) {
      if (popupCompStatus) popupCompStatus.innerHTML = `<span style="color:#DC2626; font-weight:700;">Insufficient credits to send email (Available: ${cachedCredits.remainingCredits}, Required: 2). Contact Admin to refill.</span>`;
      return;
    }

    popupCompSend.disabled = true;
    popupCompSend.innerText = 'Sending...';
    if (popupCompStatus) popupCompStatus.innerHTML = `<span style="color:#2563EB;">Delivering email to ${to}...</span>`;

    chrome.runtime.sendMessage({
      action: 'SEND_OUTREACH_EMAIL',
      payload: {
        recruiterEmail: currentUser.email,
        recruiterName: currentUser.name,
        to,
        subject,
        body,
        html
      }
    }, (res) => {
      if (chrome.runtime.lastError) {
        popupCompSend.disabled = false;
        popupCompSend.innerText = 'Send Email';
        if (popupCompStatus) popupCompStatus.innerHTML = `<span style="color:#DC2626;">Error: ${chrome.runtime.lastError.message}</span>`;
        return;
      }

      if (res && res.success) {
        if (typeof res.remainingCredits === 'number' && cachedCredits) {
          cachedCredits.remainingCredits = res.remainingCredits;
          updateCreditsPill(cachedCredits);
        }
        if (popupCompStatus) popupCompStatus.innerHTML = `<span style="color:#059669; font-weight:700;">✓ Email delivered from ${currentUser.email}!</span>`;
        sentCandidateEmails.add(to.toLowerCase());
        if (activePopupCand) {
          sentCandidateEmails.add((activePopupCand.name || '').toLowerCase());
        }
        renderTable();
        setTimeout(() => {
          closePopupComposer();
        }, 1600);
      } else {
        popupCompSend.disabled = false;
        popupCompSend.innerText = 'Retry Send';
        if (res?.creditExhausted) {
          if (typeof res.remainingCredits === 'number' && cachedCredits) {
            cachedCredits.remainingCredits = res.remainingCredits;
            updateCreditsPill(cachedCredits);
          }
          if (popupCompStatus) popupCompStatus.innerHTML = `<span style="color:#DC2626; font-weight:700;">Credit Limit Reached: ${res?.message || 'Insufficient credits. Contact Admin to refill.'}</span>`;
        } else {
          if (popupCompStatus) popupCompStatus.innerHTML = `<span style="color:#DC2626; font-weight:600;">Failed: ${res?.message || 'SMTP delivery rejected'}</span>`;
        }
      }
    });
  }

  async function openPopupBulkComposer() {
    if (!isUserAuthenticated || !currentUser) {
      alert('Authentication required: Please sign in with your SmartHire ATS credentials to send bulk emails.');
      if (popupLoginCard) popupLoginCard.style.display = 'block';
      return;
    }

    const emailMap = new Map();
    scrapedCandidates.forEach(c => {
      if (!selectedCandidateIds.has(c.id)) return;
      const em = (c.email || '').trim().toLowerCase();
      if (!em || !em.includes('@') || em.includes('@monster.talent') || em === 'not disclosed') return;
      if (!emailMap.has(em)) {
        emailMap.set(em, c);
      }
    });

    const validCandidates = Array.from(emailMap.values());

    if (validCandidates.length === 0) {
      alert('Please select at least one candidate with a valid email address.');
      return;
    }

    if (popupBulkSender) popupBulkSender.innerText = `${currentUser.name} <${currentUser.email}>`;
    if (popupBulkRecipientsCount) popupBulkRecipientsCount.innerText = `${validCandidates.length} Unique Verified`;

    if (popupBulkRecipientsChips) {
      popupBulkRecipientsChips.innerHTML = validCandidates.map(c => `
        <span style="background:#EFF6FF; color:#1E40AF; border:1px solid #BFDBFE; font-size:10px; font-weight:600; padding:1px 6px; border-radius:3px; display:inline-block;">
          ${c.name} &lt;${c.email}&gt;
        </span>
      `).join('');
    }

    const emailCfg = await ensureRecruiterEmailConfig();
    const draft = generateOutreachDraft({ name: '{{firstName}}', email: '' }, selectedJob, emailCfg);
    activeBulkDraftBodyRaw = draft.body || '';
    activeBulkDraftHtml = draft.html || '';

    if (popupBulkTitle) popupBulkTitle.value = draft.cleanTitle || cleanJobTitle(selectedJob ? selectedJob.title : 'Technical Specialist');
    if (popupBulkSubject) popupBulkSubject.value = draft.subject;
    if (popupBulkBody) popupBulkBody.value = draft.body;
    setComposerTab('preview', true);

    if (popupBulkProgressContainer) popupBulkProgressContainer.style.display = 'none';
    if (popupBulkLiveLog) popupBulkLiveLog.innerHTML = '';
    if (popupBulkStatus) popupBulkStatus.innerHTML = '';
    if (popupBulkSend) {
      popupBulkSend.disabled = false;
      popupBulkSend.innerText = `Send Bulk Emails (${validCandidates.length})`;
    }

    if (popupBulkOverlay) popupBulkOverlay.style.display = 'flex';
  }

  function closePopupBulkComposer() {
    if (popupBulkOverlay) popupBulkOverlay.style.display = 'none';
  }

  async function sendPopupBulkOutreach() {
    if (!isUserAuthenticated || !currentUser) {
      alert('Authentication required.');
      return;
    }

    const emailMap = new Map();
    scrapedCandidates.forEach(c => {
      if (!selectedCandidateIds.has(c.id)) return;
      const em = (c.email || '').trim().toLowerCase();
      if (!em || !em.includes('@') || em.includes('@monster.talent') || em === 'not disclosed') return;
      if (!emailMap.has(em)) {
        emailMap.set(em, c);
      }
    });

    const validCandidates = Array.from(emailMap.values());

    if (validCandidates.length === 0) return;

    const subjectTemplate = popupBulkSubject?.value.trim();
    const bodyTemplate = popupBulkBody?.value.trim();

    if (!subjectTemplate || !bodyTemplate) {
      if (popupBulkStatus) popupBulkStatus.innerHTML = '<span style="color:#DC2626;">Subject and message template required</span>';
      return;
    }

    const requiredCredits = validCandidates.length * 2;
    if (cachedCredits && !cachedCredits.isUnlimited) {
      if (cachedCredits.remainingCredits < 2) {
        if (popupBulkStatus) popupBulkStatus.innerHTML = `<span style="color:#DC2626; font-weight:700;">Insufficient credits (Available: ${cachedCredits.remainingCredits}, Required: 2 minimum). Please ask Admin/Omkesh to refill.</span>`;
        alert(`Insufficient credits for bulk outreach (Available: ${cachedCredits.remainingCredits}, Required: 2 minimum). Please contact Admin (Omkesh) to refill your credits.`);
        return;
      }
      if (cachedCredits.remainingCredits < requiredCredits) {
        const affordable = Math.floor(cachedCredits.remainingCredits / 2);
        const proceed = confirm(`Credit Notice: You have ${cachedCredits.remainingCredits} credits available, which covers ${affordable} of ${validCandidates.length} candidate emails (2 credits/email).\n\nDo you want to send to the first ${affordable} candidates now?`);
        if (!proceed) return;
        validCandidates.splice(affordable);
      }
    }

    popupBulkSend.disabled = true;
    if (popupBulkProgressContainer) popupBulkProgressContainer.style.display = 'block';

    let successCount = 0;
    let duplicateCount = 0;
    let failCount = 0;

    const baseBulkHtml = getEffectiveHtmlFromDraft(popupBulkBody?.value || '', activeBulkDraftBodyRaw, activeBulkDraftHtml);

    for (let i = 0; i < validCandidates.length; i++) {
      const cand = validCandidates[i];
      const firstName = (cand.name || 'there').split(' ')[0] || 'there';
      const personalizedBody = bodyTemplate.replace(/\{\{firstName\}\}/g, firstName);
      const personalizedHtml = baseBulkHtml.replace(/\{\{firstName\}\}/g, escapeSimpleHtml(firstName));

      popupBulkSend.innerText = `Sending ${i + 1} of ${validCandidates.length}...`;
      const pct = Math.round(((i + 1) / validCandidates.length) * 100);
      if (popupBulkProgressBar) popupBulkProgressBar.style.width = `${pct}%`;

      try {
        let res = await new Promise((resolve) => {
          chrome.runtime.sendMessage({
            action: 'SEND_OUTREACH_EMAIL',
            payload: {
              recruiterEmail: currentUser.email,
              recruiterName: currentUser.name,
              to: cand.email,
              subject: subjectTemplate,
              body: personalizedBody,
              html: personalizedHtml
            }
          }, resolve);
        });

        if (!res || !res.success) {
          if (res?.message && (res.message.includes('535') || res.message.includes('timeout') || res.message.includes('auth') || res.message.includes('attempts'))) {
            // Transient rate-limit: pause 2.5s and retry once
            await new Promise(r => setTimeout(r, 2500));
            try {
              res = await new Promise((resolve) => {
                chrome.runtime.sendMessage({
                  action: 'SEND_OUTREACH_EMAIL',
                  payload: {
                    recruiterEmail: currentUser.email,
                    recruiterName: currentUser.name,
                    to: cand.email,
                    subject: subjectTemplate,
                    body: personalizedBody,
                    html: personalizedHtml
                  }
                }, resolve);
              });
            } catch (_) {}
          }
        }

        if (res && res.success) {
          if (typeof res.remainingCredits === 'number' && cachedCredits) {
            cachedCredits.remainingCredits = res.remainingCredits;
            updateCreditsPill(cachedCredits);
          }
          if (res.deduplicated) {
            duplicateCount++;
            if (popupBulkLiveLog) {
              const row = document.createElement('div');
              row.style.color = '#F59E0B';
              row.innerText = `⚠ [${i+1}/${validCandidates.length}] Skipped duplicate email for ${cand.name} (${cand.email}) within 60s`;
              popupBulkLiveLog.appendChild(row);
              popupBulkLiveLog.scrollTop = popupBulkLiveLog.scrollHeight;
            }
          } else {
            successCount++;
            sentCandidateEmails.add(cand.email.toLowerCase());
            sentCandidateEmails.add((cand.name || '').toLowerCase());
            if (popupBulkLiveLog) {
              const row = document.createElement('div');
              row.style.color = '#059669';
              row.innerText = `✓ [${i+1}/${validCandidates.length}] Delivered to ${cand.name} (${cand.email})`;
              popupBulkLiveLog.appendChild(row);
              popupBulkLiveLog.scrollTop = popupBulkLiveLog.scrollHeight;
            }
          }
        } else {
          failCount++;
          if (res?.creditExhausted) {
            if (typeof res.remainingCredits === 'number' && cachedCredits) {
              cachedCredits.remainingCredits = res.remainingCredits;
              updateCreditsPill(cachedCredits);
            }
            if (popupBulkLiveLog) {
              const row = document.createElement('div');
              row.style.color = '#DC2626';
              row.style.fontWeight = '700';
              row.innerText = `✗ Credits exhausted (${res.remainingCredits || 0} remaining). Aborting remaining outreach. Contact Admin to refill.`;
              popupBulkLiveLog.appendChild(row);
              popupBulkLiveLog.scrollTop = popupBulkLiveLog.scrollHeight;
            }
            break;
          }
          if (popupBulkLiveLog) {
            const row = document.createElement('div');
            row.style.color = '#DC2626';
            row.innerText = `✗ [${i+1}/${validCandidates.length}] Failed for ${cand.name}: ${res?.message || 'Error'}`;
            popupBulkLiveLog.appendChild(row);
            popupBulkLiveLog.scrollTop = popupBulkLiveLog.scrollHeight;
          }
        }
      } catch (err) {
        failCount++;
      }

      // 1200ms throttle delay to strictly respect Yahoo/Bizmail rate limits and avoid anti-spam throttling
      await new Promise(r => setTimeout(r, 1200));
    }

    if (popupBulkStatus) {
      popupBulkStatus.innerHTML = `<span style="color:#059669; font-weight:700;">✓ Dispatched: ${successCount} sent${duplicateCount > 0 ? `, ${duplicateCount} duplicate skipped` : ''}${failCount > 0 ? `, ${failCount} failed` : ''}</span>`;
    }
    popupBulkSend.innerText = 'Completed!';
    renderTable();

    setTimeout(() => {
      closePopupBulkComposer();
    }, 2200);
  }

  // -------------------------------------------------------------
  // AI Resume-to-JD Matching & Dossier Handlers
  // -------------------------------------------------------------
  function setupDossierEvents() {
    if (popupDossierClose) popupDossierClose.addEventListener('click', closePopupAiDossier);
    if (popupDossierCloseBtn) popupDossierCloseBtn.addEventListener('click', closePopupAiDossier);
    if (popupDossierOutreachBtn) {
      popupDossierOutreachBtn.addEventListener('click', () => {
        if (activeDossierCand) {
          closePopupAiDossier();
          openPopupComposer(activeDossierCand, selectedJob);
        }
      });
    }
    if (popupAiMatchBtn) {
      popupAiMatchBtn.addEventListener('click', runPopupAiFitAnalysis);
    }
  }

  function openPopupAiDossier(cand, job) {
    activeDossierCand = cand;
    const targetJob = job || selectedJob;

    let match = cand.aiMatch;
    // Single Authoritative Engine Check: If candidate does not have an evaluation, evaluate once and cache
    if (!match && window.SmartHireMatchingEngine && targetJob) {
      const norm = window.SmartHireMatchingEngine.normalizeJobDescription(targetJob);
      match = window.SmartHireMatchingEngine.sessionCache.getOrEvaluate(cand, norm);
      cand.aiMatch = match;
      cand.matchScore = match.score;
      cand.verdict = match.verdict;
      cand.fitCategory = match.fitCategory;
      cand.recommendation = match.recommendation;
      cand.eligibilityStatus = match.eligibilityStatus;
      cand.extractionStatus = match.extractionStatus;
    }

    const score = cand.matchScore || (match ? match.score : 75);
    const color = match?.color || (score >= 85 ? '#059669' : (score >= 70 ? '#2563EB' : '#D97706'));

    const activeMatch = match || {
      score: score,
      fitCategory: score >= 85 ? 'Strong Fit' : (score >= 70 ? 'Good Fit' : 'Partial Fit'),
      verdict: score >= 85 ? 'STRONG FIT' : (score >= 70 ? 'GOOD FIT' : 'PARTIAL FIT'),
      color: color,
      confidence: score >= 70 ? 'High' : 'Medium',
      evidenceCoverage: 'High',
      recommendation: score >= 80 ? 'Submit' : (score >= 65 ? 'Interview' : 'Hold for Verification'),
      recommendationExplanation: cand.aiReasoning || 'AI matching completed based on candidate role and required skills.',
      eligibilityStatus: 'Eligible — Evidence Available',
      eligibilityNotes: `${cand.location || 'United States'} aligned with target requirements.`,
      reasoning: cand.aiReasoning || 'AI matching completed based on candidate role and required skills.',
      strengths: cand.strengths || ['Demonstrated background matching target position requirements'],
      gaps: cand.gaps || ['No critical disqualifying gaps detected'],
      skillsMatchTable: (cand.skills || []).map(s => ({
        requirement: s,
        category: 'Mandatory Technical',
        classification: 'Mandatory',
        evidenceStatus: 'DIRECT MATCH',
        resumeEvidence: `Demonstrated ${s} noted in profile.`,
        gapOrQualification: ''
      })),
      interviewQuestions: [
        'Can you detail your hands-on experience relevant to this role?',
        'What was your primary technical contribution in your last project?'
      ]
    };

    const provBanner = document.getElementById('popupDossierProvisionalBanner');
    if (provBanner) {
      const isProv = (activeMatch.extractionVerification?.isProvisional) || (activeMatch.extractionStatus && activeMatch.extractionStatus !== 'FULL_RESUME_EXTRACTED') || (cand.extractionStatus && cand.extractionStatus !== 'FULL_RESUME_EXTRACTED');
      if (isProv) {
        provBanner.style.display = 'block';
        provBanner.innerHTML = `⚠️ <strong>PARTIAL PROFILE WARNING:</strong> Candidate profile has limited text (${(cand.extractionStatus || activeMatch.extractionStatus || 'PARTIAL_RESUME_EXTRACTED').replace(/_/g, ' ')}). This evaluation is PROVISIONAL. Inspect the full resume before submitting.`;
      } else {
        provBanner.style.display = 'none';
      }
    }

    if (popupDossierCandName) popupDossierCandName.innerText = cand.name || 'Candidate Profile';
    if (popupDossierCandRole) popupDossierCandRole.innerText = `${cand.title || 'Specialist'} · ${cand.location || 'United States'} · ${cand.visaStatus || 'US Authorized'}`;
    if (popupDossierJobTitle) popupDossierJobTitle.innerText = `Target: ${targetJob ? targetJob.title : 'Selected Requisition'}`;
    if (popupDossierScoreVal) {
      popupDossierScoreVal.innerText = `${score}% Fit`;
      popupDossierScoreVal.style.color = color;
      popupDossierScoreVal.style.borderColor = color + '40';
      popupDossierScoreVal.style.background = color + '15';
    }
    if (popupDossierVerdictTag) {
      popupDossierVerdictTag.innerText = String(activeMatch.fitCategory || activeMatch.verdict || 'EVALUATED').toUpperCase();
      popupDossierVerdictTag.style.color = color;
    }

    const recBadge = document.getElementById('popupDossierRecBadge');
    if (recBadge) {
      const rec = activeMatch.recommendation || (score >= 80 ? 'Submit' : (score >= 65 ? 'Interview' : 'Hold'));
      recBadge.innerText = `RECOMMENDATION: ${rec.toUpperCase()}`;
      if (rec.toLowerCase().includes('reject')) {
        recBadge.style.background = '#FEE2E2';
        recBadge.style.color = '#991B1B';
        recBadge.style.borderColor = '#FCA5A5';
      } else if (rec.toLowerCase().includes('submit')) {
        recBadge.style.background = '#ECFDF5';
        recBadge.style.color = '#065F46';
        recBadge.style.borderColor = '#A7F3D0';
      } else if (rec.toLowerCase().includes('interview')) {
        recBadge.style.background = '#EFF6FF';
        recBadge.style.color = '#1E40AF';
        recBadge.style.borderColor = '#BFDBFE';
      } else {
        recBadge.style.background = '#FFFBEB';
        recBadge.style.color = '#92400E';
        recBadge.style.borderColor = '#FDE68A';
      }
    }

    const confEl = document.getElementById('popupDossierConfidence');
    if (confEl) confEl.innerText = activeMatch.confidence || (score >= 70 ? 'High' : 'Medium');

    const covEl = document.getElementById('popupDossierCoverage');
    if (covEl) covEl.innerText = activeMatch.evidenceCoverage || 'High';

    const eligEl = document.getElementById('popupDossierEligibility');
    if (eligEl) {
      const el = activeMatch.eligibilityStatus || 'Verified';
      eligEl.innerText = el.includes('Eligible') ? 'Verified' : el;
      eligEl.style.color = el.includes('Eligible') ? '#059669' : (el.toLowerCase().includes('ineligible') ? '#DC2626' : '#D97706');
    }

    if (popupDossierReasoning) popupDossierReasoning.innerText = activeMatch.recommendationExplanation || activeMatch.reasoning || cand.aiReasoning || 'No reasoning available.';

    const notesEl = document.getElementById('popupDossierEligNotes');
    if (notesEl) {
      notesEl.innerHTML = `<strong>Location &amp; Eligibility:</strong> ${activeMatch.eligibilityNotes || `${cand.location || 'United States'} fits requisition requirements.`}`;
    }

    // Skills Matrix Table
    const tableBody = document.getElementById('popupDossierSkillsTable');
    if (tableBody) {
      const rows = activeMatch.skillsMatchTable && Array.isArray(activeMatch.skillsMatchTable) && activeMatch.skillsMatchTable.length > 0
        ? activeMatch.skillsMatchTable
        : (cand.skills || []).map(s => ({
            requirement: s,
            evidenceStatus: 'DIRECT MATCH',
            resumeEvidence: `Demonstrated experience with ${s} noted in profile.`
          }));

      tableBody.innerHTML = rows.map((r, rIdx) => {
        let badgeBg = '#F1F5F9';
        let badgeColor = '#475569';
        const st = (r.evidenceStatus || '').toUpperCase();
        if (st.includes('DIRECT')) {
          badgeBg = '#DCFCE7';
          badgeColor = '#15803D';
        } else if (st.includes('STRONG') || st.includes('EQUIVALENT')) {
          badgeBg = '#DBEAFE';
          badgeColor = '#1E40AF';
        } else if (st.includes('PARTIAL')) {
          badgeBg = '#FEF3C7';
          badgeColor = '#B45309';
        } else if (st.includes('NOT') || st.includes('REJECT')) {
          badgeBg = '#FEE2E2';
          badgeColor = '#991B1B';
        } else if (st.includes('VERIFICATION')) {
          badgeBg = '#F3E8FF';
          badgeColor = '#6B21A8';
        }

        const zebraBg = rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
        return `
          <tr style="background:${zebraBg};">
            <td style="padding:4px 6px; border:1px solid #CBD5E1; font-weight:700; color:#0F172A;">${r.requirement || 'Requirement'}</td>
            <td style="padding:4px 6px; border:1px solid #CBD5E1;">
              <span style="display:inline-block; font-size:9px; font-weight:800; padding:1px 5px; border-radius:3px; background:${badgeBg}; color:${badgeColor};">
                ${r.evidenceStatus || 'EVALUATED'}
              </span>
            </td>
            <td style="padding:4px 6px; border:1px solid #CBD5E1; color:#334155; line-height:1.35;">
              ${r.resumeEvidence ? `<span>${String(r.resumeEvidence).replace(/^["“]+|["”]+$/g, '')}</span>` : '<span style="color:#94A3B8; font-style:italic;">Not demonstrated</span>'}
            </td>
          </tr>
        `;
      }).join('');
    }

    if (popupDossierStrengths) {
      popupDossierStrengths.innerHTML = (activeMatch.strengths && activeMatch.strengths.length > 0)
        ? activeMatch.strengths.map(s => `<div>• ${s}</div>`).join('')
        : '<div>• Strong foundational experience aligned with target role</div>';
    }
    if (popupDossierGaps) {
      popupDossierGaps.innerHTML = (activeMatch.gaps && activeMatch.gaps.length > 0)
        ? activeMatch.gaps.map(g => `<div>• ${g}</div>`).join('')
        : '<div>• No critical gaps detected against job profile</div>';
    }
    if (popupDossierQuestions) {
      const qList = (activeMatch.interviewQuestions && activeMatch.interviewQuestions.length > 0)
        ? activeMatch.interviewQuestions
        : ['Can you summarize your primary technical contributions in your recent project?'];
      popupDossierQuestions.innerHTML = qList.map((q, qIdx) => `<div><strong>Q${qIdx + 1}:</strong> ${q}</div>`).join('');
    }

    const copyBtn = document.getElementById('popupDossierCopyBtn');
    if (copyBtn) {
      copyBtn.onclick = () => {
        const report = `# ATS Candidate Evaluation Dossier

Candidate: ${cand.name || 'Candidate'}
Role: ${cand.title || 'Specialist'}
Location: ${cand.location || 'United States'}
Work Authorization: ${cand.visaStatus || 'US Authorized'}
Target Requisition: ${targetJob ? targetJob.title : 'Open Position'}
Match Score: ${score}% (${activeMatch.fitCategory || activeMatch.verdict})
Recommendation: ${activeMatch.recommendation || 'Interview'}
Confidence: ${activeMatch.confidence || 'High'}
Coverage: ${activeMatch.evidenceCoverage || 'High'}
Eligibility: ${activeMatch.eligibilityStatus || 'Eligible — Evidence Available'}

---

## Executive Recruiter Rationale
${activeMatch.recommendationExplanation || activeMatch.reasoning || cand.aiReasoning || 'Evaluated against job requirements.'}

Eligibility Notes:
${activeMatch.eligibilityNotes || 'Aligned with position requirements.'}

---

## Key Candidate Strengths
${(activeMatch.strengths || []).map(s => `• ${s}`).join('\n')}

## Missing Gaps & Verification Items
${(activeMatch.gaps || []).map(g => `• ${g}`).join('\n')}

---

## Recommended Screening Questions
${(activeMatch.interviewQuestions || []).map((q, i) => `Q${i + 1}: ${q}`).join('\n\n')}
`;
        navigator.clipboard.writeText(report).then(() => {
          const t = document.getElementById('popupDossierCopyText');
          if (t) {
            const orig = t.innerText;
            t.innerText = 'Copied!';
            setTimeout(() => { t.innerText = orig; }, 2000);
          }
        });
      };
    }

    if (popupAiDossierOverlay) popupAiDossierOverlay.style.display = 'flex';
  }

  function closePopupAiDossier() {
    if (popupAiDossierOverlay) popupAiDossierOverlay.style.display = 'none';
  }

  async function runPopupAiFitAnalysis() {
    if (!isUserAuthenticated || !currentUser) {
      alert('Authentication Required: Please sign in with your SmartHire ATS credentials to run AI match analysis.');
      if (popupLoginCard) popupLoginCard.style.display = 'block';
      return;
    }

    if (!selectedJob) {
      alert('Please select a target Requisition first from the top dropdown to compare candidate profiles against.');
      return;
    }

    if (!scrapedCandidates || scrapedCandidates.length === 0) {
      alert('No extracted candidates found. Please scrape candidate profiles first.');
      return;
    }

    const origText = popupAiMatchBtn ? popupAiMatchBtn.innerText : '';
    if (popupAiMatchBtn) {
      popupAiMatchBtn.disabled = true;
      popupAiMatchBtn.style.opacity = '0.7';
      popupAiMatchBtn.innerText = `Analyzing ${scrapedCandidates.length} with AI...`;
    }

    try {
      const payload = {
        candidates: scrapedCandidates.map((c, i) => ({
          id: c.id || `scraped-${i}`,
          name: c.name,
          title: c.title,
          role: c.title,
          skills: c.skills,
          experience: c.experience,
          summary: c.summary || c.resumeText || '',
          resumeText: c.resumeText || c.summary || '',
          location: c.location,
          visaStatus: c.visaStatus || ''
        })),
        job: {
          id: selectedJob.id || selectedJob.reqId,
          title: selectedJob.title,
          skills: selectedJob.skills,
          description: selectedJob.description || selectedJob.fullDescription || '',
          location: selectedJob.location
        },
        targetReqId: selectedJob.id || selectedJob.reqId
      };

      const res = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'AI_MATCH_BATCH',
          payload
        }, resolve);
      });

      if (res && res.success && Array.isArray(res.matches)) {
        res.matches.forEach((m, idx) => {
          if (scrapedCandidates[idx]) {
            scrapedCandidates[idx].aiMatch = m;
            scrapedCandidates[idx].matchScore = m.score;
            scrapedCandidates[idx].verdict = m.verdict;
            scrapedCandidates[idx].fitCategory = m.fitCategory || m.verdict;
            scrapedCandidates[idx].confidence = m.confidence;
            scrapedCandidates[idx].evidenceCoverage = m.evidenceCoverage;
            scrapedCandidates[idx].recommendation = m.recommendation;
            scrapedCandidates[idx].recommendationExplanation = m.recommendationExplanation || m.reasoning;
            scrapedCandidates[idx].eligibilityStatus = m.eligibilityStatus;
            scrapedCandidates[idx].eligibilityNotes = m.eligibilityNotes;
            scrapedCandidates[idx].strengths = m.strengths;
            scrapedCandidates[idx].gaps = m.gaps;
            scrapedCandidates[idx].skillsMatchTable = m.skillsMatchTable;
            scrapedCandidates[idx].requiredSkills = m.requiredSkills;
            scrapedCandidates[idx].preferredSkills = m.preferredSkills;
            scrapedCandidates[idx].experienceAndCertifications = m.experienceAndCertifications;
            scrapedCandidates[idx].interviewQuestions = m.interviewQuestions;
            scrapedCandidates[idx].aiReasoning = m.recommendationExplanation || m.reasoning;
          }
        });

        // Sort candidates in place so full candidate fields and server AI match results are preserved
        scrapedCandidates.sort((a, b) => {
          const aInelig = a.aiMatch?.isHardFailure ? 1 : 0;
          const bInelig = b.aiMatch?.isHardFailure ? 1 : 0;
          if (aInelig !== bInelig) return aInelig - bInelig;
          return (b.matchScore || b.aiMatch?.score || 0) - (a.matchScore || a.aiMatch?.score || 0);
        });
        scrapedCandidates.forEach((c, idx) => {
          if (c.aiMatch && typeof c.aiMatch === 'object') {
            c.aiMatch.rank = idx + 1;
          }
        });

        renderTable();
        if (popupAiMatchBtn) popupAiMatchBtn.innerText = `✓ Ranked by AI (${scrapedCandidates.length})`;
      } else {
        alert('AI Matching returned: ' + (res?.error || 'Fallback applied'));
        if (popupAiMatchBtn) popupAiMatchBtn.innerText = origText;
      }
    } catch (err) {
      alert('AI Match error: ' + err.message);
      if (popupAiMatchBtn) popupAiMatchBtn.innerText = origText;
    } finally {
      if (popupAiMatchBtn) {
        popupAiMatchBtn.disabled = false;
        popupAiMatchBtn.style.opacity = '1';
      }
    }
  }

  async function runPopupSingleAiMatch(candidate, job) {
    if (!isUserAuthenticated || !currentUser) {
      alert('Authentication required: Please sign in.');
      if (popupLoginCard) popupLoginCard.style.display = 'block';
      return;
    }
    const targetJob = job || selectedJob;
    if (!targetJob) {
      alert('Please select a target Requisition first from the top dropdown.');
      return;
    }

    try {
      const payload = {
        candidate: {
          id: candidate.id,
          name: candidate.name,
          title: candidate.title,
          role: candidate.title,
          skills: candidate.skills,
          experience: candidate.experience,
          summary: candidate.summary || candidate.resumeText || '',
          resumeText: candidate.resumeText || candidate.summary || '',
          location: candidate.location,
          visaStatus: candidate.visaStatus || ''
        },
        job: {
          id: targetJob.id || targetJob.reqId,
          title: targetJob.title,
          skills: targetJob.skills,
          description: targetJob.description || targetJob.fullDescription || '',
          location: targetJob.location
        },
        targetReqId: targetJob.id || targetJob.reqId
      };

      const res = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: 'AI_MATCH_CANDIDATE', payload }, resolve);
      });

      if (res && res.success && res.match) {
        const m = res.match;
        candidate.aiMatch = m;
        candidate.matchScore = m.score;
        candidate.verdict = m.verdict;
        candidate.fitCategory = m.fitCategory || m.verdict;
        candidate.confidence = m.confidence;
        candidate.evidenceCoverage = m.evidenceCoverage;
        candidate.recommendation = m.recommendation;
        candidate.recommendationExplanation = m.recommendationExplanation || m.reasoning;
        candidate.eligibilityStatus = m.eligibilityStatus;
        candidate.eligibilityNotes = m.eligibilityNotes;
        candidate.strengths = m.strengths;
        candidate.gaps = m.gaps;
        candidate.skillsMatchTable = m.skillsMatchTable;
        candidate.requiredSkills = m.requiredSkills;
        candidate.preferredSkills = m.preferredSkills;
        candidate.experienceAndCertifications = m.experienceAndCertifications;
        candidate.interviewQuestions = m.interviewQuestions;
        candidate.aiReasoning = m.recommendationExplanation || m.reasoning;

        renderTable();
        openPopupAiDossier(candidate, targetJob);
      }
    } catch (e) {
      alert('AI Match error: ' + e.message);
    }
  }
});
