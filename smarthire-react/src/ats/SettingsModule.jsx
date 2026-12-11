import React, { useState, useEffect } from 'react'

const DEFAULT_TEAM_RECRUITERS = [
  { name: 'SmartHire System Dispatch', email: 'support@smarthireus.com', role: 'admin', refCode: 'system-dispatch' },
  { name: 'Omkesh', email: 'omkesh@coolsofttech.com', role: 'superadmin', refCode: 'omkesh' },
  { name: 'Omkesh Manjute', email: 'omkesh.manjute@smarthire.com', role: 'superadmin', refCode: 'omkesh' },
  { name: 'Gourav', email: 'gourav@coolsofttech.com', role: 'recruiter', parentRecruiterName: 'Omkesh', refCode: 'gourav' },
  { name: 'Sukamal Chatterjee', email: 'kamal@coolsofttech.com', role: 'recruiter', refCode: 'sukamal-chatterjee' },
  { name: 'Vaibhav Bisen', email: 'vaibhav@coolsofttech.com', role: 'recruiter', refCode: 'vaibhav-bisen' },
  { name: 'Naveen Bhardwaj', email: 'naveen@coolsofttech.com', role: 'employee', parentRecruiterName: 'Sukamal Chatterjee', refCode: 'naveen-bhardwaj' },
  { name: 'Rahul Sharma', email: 'rahul@coolsofttech.com', role: 'employee', parentRecruiterName: 'Vaibhav Bisen', refCode: 'rahul-sharma' },
  { name: 'Pankaj', email: 'pankajm@coolsofttech.com', role: 'recruiter', refCode: 'pankaj' },
  { name: 'Priya Verma', email: 'priya@coolsofttech.com', role: 'employee', parentRecruiterName: 'Sukamal Chatterjee', refCode: 'priya-verma' },
  { name: 'Alok Manager', email: 'manager@coolsofttech.com', role: 'manager', refCode: 'alok-manager' }
]

function getRecruiterTeamList() {
  try {
    const raw = localStorage.getItem('smarthire_recruiters')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existingEmails = new Set(parsed.map(p => (p.email || '').toLowerCase().trim()))
        const merged = [...parsed]
        DEFAULT_TEAM_RECRUITERS.forEach(d => {
          if (!existingEmails.has(d.email.toLowerCase())) {
            merged.push(d)
            existingEmails.add(d.email.toLowerCase())
          }
        })
        return merged
      }
    }
  } catch (e) {}
  return DEFAULT_TEAM_RECRUITERS
}

function getInitialRecruiterEmail() {
  try {
    const raw = localStorage.getItem('smarthire_user')
    if (raw) {
      const u = JSON.parse(raw)
      if (u.email) return u.email.toLowerCase().trim()
    }
  } catch (e) {}
  return 'omkesh@coolsofttech.com'
}

function SettingsModule() {
  const [savedToast, setSavedToast] = useState(false)
  const [activeSettingsTab, setActiveSettingsTab] = useState('email')

  const [stages, setStages] = useState(['New', 'Matched', 'Submitted', 'Interview', 'Offer', 'Placed', 'Rejected'])
  const [newStage, setNewStage] = useState('')

  // Email Config State
  const [teamList, setTeamList] = useState(getRecruiterTeamList)
  const [recruiterEmailKey, setRecruiterEmailKey] = useState(getInitialRecruiterEmail)
  const [emailCfg, setEmailCfg] = useState(() => {
    const initialEmail = getInitialRecruiterEmail()
    const rec = DEFAULT_TEAM_RECRUITERS.find(r => r.email.toLowerCase() === initialEmail.toLowerCase())
    return {
      displayName: rec ? rec.name : '',
      fromEmail: initialEmail,
      provider: 'yahoo',
      smtpHost: 'smtp.bizmail.yahoo.com',
      smtpPort: 465,
      security: 'SSL',
      imapHost: 'imap.mail.yahoo.com',
      imapPort: 993,
      appPassword: '',
      signature: `With Regards,\n${rec ? rec.name : 'Technical Recruiter'}\nSmartHire ATS`
    }
  })
  const [emailCfgSaving, setEmailCfgSaving] = useState(false)
  const [emailCfgMsg, setEmailCfgMsg] = useState('')
  const [testingEmail, setTestingEmail] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Email Resume Ingestion States
  const [syncingResumes, setSyncingResumes] = useState(false)
  const [syncResumesMsg, setSyncResumesMsg] = useState('')
  const [autoAckEnabled, setAutoAckEnabled] = useState(false)

  // Email Templates State
  const [emailTemplates, setEmailTemplates] = useState([])
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [tplName, setTplName] = useState('')
  const [tplCategory, setTplCategory] = useState('RTR')
  const [tplSubject, setTplSubject] = useState('')
  const [tplBody, setTplBody] = useState('')

  // Monster Credentials State
  const [monsterEmail, setMonsterEmail] = useState('')
  const [monsterPass, setMonsterPass] = useState('')
  const [monsterSaving, setMonsterSaving] = useState(false)
  const [monsterMsg, setMonsterMsg] = useState('')

  // Recruiter Credits & Sourcing Extension Usage States
  const [creditSummary, setCreditSummary] = useState(null)
  const [recruiterCreditsList, setRecruiterCreditsList] = useState([])
  const [loadingCredits, setLoadingCredits] = useState(false)
  const [refillLoadingEmail, setRefillLoadingEmail] = useState('')
  const [customQuotaModal, setCustomQuotaModal] = useState(null)
  const [customQuotaVal, setCustomQuotaVal] = useState(100)

  const fetchRecruiterCreditsAdmin = async () => {
    setLoadingCredits(true)
    try {
      const res = await fetch('/api/admin/credits/all')
      const data = await res.json()
      if (data && data.success) {
        setCreditSummary(data.summary || null)
        setRecruiterCreditsList(data.recruiters || [])
      }
    } catch (err) {
      console.error('Error fetching recruiter credits:', err)
    } finally {
      setLoadingCredits(false)
    }
  }

  const handleCreditRefill = async (email, payload) => {
    setRefillLoadingEmail(email)
    try {
      const res = await fetch('/api/admin/credits/refill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, ...payload })
      })
      const data = await res.json()
      if (data && data.success) {
        setSavedToast(data.message || 'Credits updated successfully!')
        setTimeout(() => setSavedToast(false), 3000)
        fetchRecruiterCreditsAdmin()
      } else {
        alert(data?.message || 'Failed to update credits')
      }
    } catch (err) {
      alert('Network error updating credits: ' + err.message)
    } finally {
      setRefillLoadingEmail('')
    }
  }

  useEffect(() => {
    if (activeSettingsTab === 'extension') {
      fetchRecruiterCreditsAdmin()
    }
  }, [activeSettingsTab])

  useEffect(() => {
    fetch(`/api/recruiter/monster-credentials?email=${encodeURIComponent(recruiterEmailKey)}`)
      .then(res => res.json())
      .then(d => {
        if (d && d.success && d.config) {
          setMonsterEmail(d.config.monsterEmail || recruiterEmailKey)
          setMonsterPass(d.config.hasPassword ? '••••••••••••' : '')
        }
      })
      .catch(() => {})
  }, [recruiterEmailKey])

  const handleSaveMonsterConfig = async () => {
    setMonsterSaving(true)
    setMonsterMsg('')
    try {
      const res = await fetch('/api/recruiter/monster-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recruiterEmailKey,
          monsterEmail: monsterEmail,
          monsterPassword: monsterPass
        })
      })
      const d = await res.json()
      setMonsterMsg(d.success ? 'Monster account credentials saved!' : (d.error || 'Failed to save'))
    } catch(e) {
      setMonsterMsg('Network error saving Monster credentials')
    }
    setMonsterSaving(false)
    setTimeout(() => setMonsterMsg(''), 5000)
  }

  useEffect(() => {
    fetch('/api/admin/recruiters')
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.recruiters) && data.recruiters.length > 0) {
          const existingEmails = new Set(data.recruiters.map(u => (u.email || '').toLowerCase().trim()))
          const extras = DEFAULT_TEAM_RECRUITERS.filter(d => !existingEmails.has(d.email.toLowerCase()))
          setTeamList([...data.recruiters, ...extras])
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchEmailConfig(recruiterEmailKey)
    fetchEmailTemplates()
  }, [recruiterEmailKey])

  const fetchEmailConfig = async (emailToFetch = recruiterEmailKey) => {
    try {
      const res = await fetch(`/api/recruiter/email-config?email=${encodeURIComponent(emailToFetch)}`)
      const data = await res.json()
      if (data.success && data.config) {
        setEmailCfg(prev => ({ ...prev, ...data.config }))
      } else {
        const rec = teamList.find(r => (r.email || '').toLowerCase() === emailToFetch.toLowerCase())
        const isHostinger = emailToFetch.toLowerCase().includes('smarthire') || emailToFetch.toLowerCase().includes('hostinger')
        setEmailCfg(prev => ({
          ...prev,
          displayName: rec ? rec.name : (emailToFetch.split('@')[0] || ''),
          fromEmail: emailToFetch,
          provider: isHostinger ? 'hostinger' : 'yahoo',
          smtpHost: isHostinger ? 'smtp.hostinger.com' : 'smtp.bizmail.yahoo.com',
          smtpPort: 465,
          security: 'SSL',
          imapHost: isHostinger ? 'imap.hostinger.com' : 'imap.mail.yahoo.com',
          imapPort: 993,
          appPassword: '',
          signature: isHostinger ? `Best regards,\nSmartHire Support Team\nsupport@smarthireus.com` : `With Regards,\n${rec ? rec.name : 'Technical Recruiter'}\nSmartHire ATS`
        }))
      }
    } catch(e) {}
  }

  const fetchEmailTemplates = async () => {
    try {
      const res = await fetch('/api/email-templates')
      const data = await res.json()
      if (data.success) setEmailTemplates(data.templates || [])
    } catch(e) {}
  }

  const handleSaveEmailConfig = async () => {
    setEmailCfgSaving(true)
    setEmailCfgMsg('')
    try {
      const payload = { ...emailCfg, recruiterEmail: recruiterEmailKey }
      if (emailCfg.appPassword === '••••••••••••') delete payload.appPassword
      const res = await fetch('/api/recruiter/email-config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json()

      // Also save Monster credentials if configured
      if (monsterEmail || monsterPass) {
        await fetch('/api/recruiter/monster-credentials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: recruiterEmailKey,
            monsterEmail: monsterEmail,
            monsterPassword: monsterPass
          })
        }).catch(() => {})
      }

      setEmailCfgMsg(data.success ? 'Email and Monster account credentials saved successfully!' : (data.message || 'Failed to save configuration'))
    } catch(e) { setEmailCfgMsg('Network error saving configuration') }
    setEmailCfgSaving(false)
    setTimeout(() => setEmailCfgMsg(''), 5000)
  }

  const handleTestEmail = async () => {
    setTestingEmail(true)
    setEmailCfgMsg('')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 14000)

    try {
      const testConfigPayload = { ...emailCfg }
      if (String(testConfigPayload.appPassword || '').includes('••••')) {
        delete testConfigPayload.appPassword
      }
      const res = await fetch('/api/recruiter/test-email', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ 
          recruiterEmail: recruiterEmailKey,
          config: testConfigPayload 
        }),
        signal: controller.signal
      })
      clearTimeout(timer)
      const data = await res.json()
      setEmailCfgMsg(data.message || (data.success ? 'Test email sent successfully!' : 'Test email failed'))
    } catch(e) {
      clearTimeout(timer)
      if (e.name === 'AbortError') {
        setEmailCfgMsg('Test timed out after 14s. Suggestion: For Yahoo, use Port 465 and SSL, and verify your 16-letter App Password.')
      } else {
        setEmailCfgMsg('Network error: ' + e.message)
      }
    } finally {
      setTestingEmail(false)
      setTimeout(() => setEmailCfgMsg(''), 8000)
    }
  }

  const handleSyncEmailResumes = async () => {
    setSyncingResumes(true)
    setSyncResumesMsg('')
    try {
      const res = await fetch('/api/recruiter/sync-email-resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recruiterEmail: recruiterEmailKey,
          sendAutoAck: autoAckEnabled
        })
      })
      const data = await res.json()
      setSyncResumesMsg(data.message || (data.success ? 'Resumes synchronized successfully!' : 'Failed to sync resumes'))
    } catch(e) {
      setSyncResumesMsg('Network error scanning email resumes')
    } finally {
      setSyncingResumes(false)
    }
  }

  const handleSaveTemplate = async () => {
    if (!tplName || !tplSubject || !tplBody) return alert('Name, Subject, and Body are required')
    const payload = { id: editingTemplate?.id, name: tplName, category: tplCategory, subject: tplSubject, body: tplBody }
    const res = await fetch('/api/email-templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    const data = await res.json()
    if (data.success) { fetchEmailTemplates(); setEditingTemplate(null); setTplName(''); setTplSubject(''); setTplBody('') }
  }

  const handleEditTemplate = (tpl) => {
    setEditingTemplate(tpl)
    setTplName(tpl.name)
    setTplCategory(tpl.category)
    setTplSubject(tpl.subject)
    setTplBody(tpl.body)
  }

  const handleDeleteTemplate = async (id) => {
    if (!window.confirm('Delete this template?')) return
    await fetch(`/api/email-templates/${id}`, { method: 'DELETE' })
    fetchEmailTemplates()
  }

  const addStage = () => {
    if (newStage.trim() && !stages.includes(newStage.trim())) {
      setStages(prev => [...prev.slice(0, -1), newStage.trim(), prev[prev.length - 1]])
      setNewStage('')
    }
  }

  const removeStage = (stageToRemove) => {
    if (['New', 'Rejected'].includes(stageToRemove)) { alert('Cannot remove required stages (New, Rejected).'); return }
    setStages(prev => prev.filter(s => s !== stageToRemove))
  }

  const [guideProvider, setGuideProvider] = useState('gmail')

  const PROVIDER_DEFAULTS = {
    hostinger: { smtpHost: 'smtp.hostinger.com', smtpPort: 465, security: 'SSL', imapHost: 'imap.hostinger.com', imapPort: 993 },
    gmail: { smtpHost: 'smtp.gmail.com', smtpPort: 587, security: 'TLS' },
    outlook: { smtpHost: 'smtp-mail.outlook.com', smtpPort: 587, security: 'TLS' },
    office365: { smtpHost: 'smtp.office365.com', smtpPort: 587, security: 'TLS' },
    yahoo: { smtpHost: 'smtp.mail.yahoo.com', smtpPort: 465, security: 'SSL' },
    yahooBiz: { smtpHost: 'smtp.bizmail.yahoo.com', smtpPort: 465, security: 'SSL' },
    custom: { smtpHost: '', smtpPort: 587, security: 'TLS' }
  }

  const TAB_BTNS = [
    { id: 'email', label: 'Email & Monster Config' },
    { id: 'extension', label: 'Sourcing Extension' },
    { id: 'templates', label: 'Email Templates' },
    { id: 'pipeline', label: 'Pipeline' },
    { id: 'export', label: 'Export' }
  ]

  const inputStyle = { width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13, fontFamily: 'inherit', background: '#fff', color: '#0f172a', boxSizing: 'border-box', outline: 'none' }
  const labelStyle = { fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }

  return (
    <div className="settings-module-layout">
      <div className="settings-header">
        <div>
          <h3 style={{ margin: 0, fontSize: 18, lineHeight: '26px', fontWeight: 700, fontStyle: 'normal' }}>ATS Settings</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--ink-soft)' }}>
            Configure your email settings, sourcing extension, email templates, pipeline stages, and data export.
          </p>
        </div>
        {savedToast && <div className="settings-toast">{typeof savedToast === 'string' ? savedToast : 'Settings saved successfully!'}</div>}
      </div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, borderBottom: '2px solid #e2e8f0', paddingBottom: 0, flexWrap: 'wrap' }}>
        {TAB_BTNS.map(t => (
          <button key={t.id} onClick={() => setActiveSettingsTab(t.id)}
            style={{ padding: '8px 16px', fontSize: 13, fontWeight: 700, border: 'none', background: 'none', cursor: 'pointer', borderBottom: `3px solid ${activeSettingsTab === t.id ? '#2563eb' : 'transparent'}`, color: activeSettingsTab === t.id ? '#2563eb' : '#64748b', marginBottom: -2 }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── EMAIL CONFIG TAB ── */}
      {activeSettingsTab === 'email' && (
        <div style={{ maxWidth: 860 }}>
          {/* Quick Extension Download Banner */}
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 18px', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <strong style={{ fontSize: 13, color: '#0F172A' }}>SmartHire Sourcing Chrome Extension v4.3</strong>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748B' }}>
                Extract Monster+ & Dice candidate profiles in 1 click. Outreach emails send automatically using your configured work email below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSettingsTab('extension')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: '#2563EB', color: '#FFFFFF', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>View Extension & Download</span>
            </button>
          </div>

          {/* Hostinger Notification Dispatcher Banner */}
          <div style={{ background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: 12, padding: '12px 18px', marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 4, background: '#7C3AED', color: '#FFFFFF' }}>HOSTINGER SMTP</span>
                <strong style={{ fontSize: 13, color: '#4C1D95' }}>Interview Completion Notifications: support@smarthireus.com</strong>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#6D28D9' }}>
                All candidate video screening submissions and completion notifications are sent from <strong>support@smarthireus.com</strong> via Hostinger (<code>smtp.hostinger.com:465 SSL</code>).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRecruiterEmailKey('support@smarthireus.com')
                fetchEmailConfig('support@smarthireus.com')
                setGuideProvider('hostinger')
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: '#7C3AED', color: '#FFFFFF', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Configure support@smarthireus.com
            </button>
          </div>
          {/* Step-by-Step App Password Tutorial Guide */}
          <div style={{ background: '#fff', border: '1px solid #bfdbfe', borderRadius: 14, padding: '18px 20px', marginBottom: 20, boxShadow: '0 2px 10px rgba(37,99,235,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  Step-by-Step Setup Guide: How to Generate App Password
                </h4>
                <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748b' }}>
                  Select your email provider to see exact instructions for generating an App Password for SMTP sending.
                </p>
              </div>
              {/* Guide Tabs */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  { id: 'hostinger', label: 'Hostinger (support@smarthireus.com)', color: '#7c3aed' },
                  { id: 'gmail', label: 'Gmail', color: '#ea4335' },
                  { id: 'yahoo', label: 'Yahoo Mail (SSL 465)', color: '#6001d2' },
                  { id: 'yahooBiz', label: 'Yahoo Biz / Turbify', color: '#4f46e5' },
                  { id: 'outlook', label: 'Outlook / Office 365', color: '#0078d4' }
                ].map(g => (
                  <button
                    key={g.id}
                    onClick={() => {
                      setGuideProvider(g.id.startsWith('yahoo') ? 'yahoo' : g.id)
                      const targetProv = g.id === 'outlook' ? 'outlook' : g.id
                      setEmailCfg(prev => ({ ...prev, provider: targetProv, ...PROVIDER_DEFAULTS[targetProv] }))
                    }}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 8,
                      border: '1px solid',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: guideProvider === (g.id.startsWith('yahoo') ? 'yahoo' : g.id) ? g.color : '#f8fafc',
                      color: guideProvider === (g.id.startsWith('yahoo') ? 'yahoo' : g.id) ? '#fff' : '#475569',
                      borderColor: guideProvider === (g.id.startsWith('yahoo') ? 'yahoo' : g.id) ? g.color : '#cbd5e1'
                    }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* HOSTINGER INSTRUCTIONS */}
            {guideProvider === 'hostinger' && (
              <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 10, padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#5b21b6', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Hostinger Mail Settings for support@smarthireus.com (mail.hostinger.com)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 12, color: '#334155' }}>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #c4b5fd' }}>
                    <div style={{ fontWeight: 800, color: '#6d28d9', marginBottom: 4 }}>1. Hostinger Mailbox</div>
                    Email: <strong>support@smarthireus.com</strong><br/>
                    Login: <a href="https://mail.hostinger.com" target="_blank" rel="noreferrer" style={{ color: '#6d28d9', fontWeight: 700 }}>mail.hostinger.com</a>
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #c4b5fd' }}>
                    <div style={{ fontWeight: 800, color: '#6d28d9', marginBottom: 4 }}>2. Outgoing SMTP</div>
                    Host: <code>smtp.hostinger.com</code><br/>
                    Port: <strong>465 (SSL)</strong>
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #c4b5fd' }}>
                    <div style={{ fontWeight: 800, color: '#6d28d9', marginBottom: 4 }}>3. Incoming IMAP</div>
                    Host: <code>imap.hostinger.com</code><br/>
                    Port: <strong>993 (SSL)</strong>
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #c4b5fd' }}>
                    <div style={{ fontWeight: 800, color: '#6d28d9', marginBottom: 4 }}>4. Password Entry</div>
                    Enter your Hostinger email password in <strong>App Password</strong> below and click <strong>Test Connection</strong>.
                  </div>
                </div>
              </div>
            )}

            {/* GMAIL INSTRUCTIONS */}
            {guideProvider === 'gmail' && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#991b1b', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Gmail App Password Instructions (5 Steps)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 12, color: '#334155' }}>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #fca5a5' }}>
                    <div style={{ fontWeight: 800, color: '#b91c1c', marginBottom: 4 }}>1. Open Google Security</div>
                    Go to <a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 700 }}>myaccount.google.com/security</a> in your browser.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #fca5a5' }}>
                    <div style={{ fontWeight: 800, color: '#b91c1c', marginBottom: 4 }}>2. Enable 2-Step Verification</div>
                    Ensure <strong>2-Step Verification</strong> is turned <strong>ON</strong> on your Google Account (mandatory).
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #fca5a5' }}>
                    <div style={{ fontWeight: 800, color: '#b91c1c', marginBottom: 4 }}>3. Go to App Passwords</div>
                    Visit <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 700 }}>Google App Passwords</a> or search "App Passwords".
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #fca5a5' }}>
                    <div style={{ fontWeight: 800, color: '#b91c1c', marginBottom: 4 }}>4. Create App Password</div>
                    Type App Name <strong>SmartHire ATS</strong> and click <strong>Create</strong>. Copy the yellow 16-character code.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #fca5a5' }}>
                    <div style={{ fontWeight: 800, color: '#b91c1c', marginBottom: 4 }}>5. Paste & Test Email</div>
                    Paste the 16-letter code into <strong>App Password</strong> below and click <strong>Save & Send Test Email</strong>.
                  </div>
                </div>
              </div>
            )}

            {/* YAHOO INSTRUCTIONS */}
            {guideProvider === 'yahoo' && (
              <div style={{ background: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: 10, padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#6b21a8', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Yahoo Mail & Yahoo Small Business / Turbify App Password Instructions
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 12, color: '#334155' }}>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #d8b4fe' }}>
                    <div style={{ fontWeight: 800, color: '#7e22ce', marginBottom: 4 }}>1. Open Yahoo Security</div>
                    Log in to <a href="https://login.yahoo.com/account/security" target="_blank" rel="noreferrer" style={{ color: '#7e22ce', fontWeight: 700 }}>login.yahoo.com/account/security</a>.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #d8b4fe' }}>
                    <div style={{ fontWeight: 800, color: '#7e22ce', marginBottom: 4 }}>2. Generate App Password</div>
                    Scroll down and click on <strong>Generate and manage app passwords</strong>.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #d8b4fe' }}>
                    <div style={{ fontWeight: 800, color: '#7e22ce', marginBottom: 4 }}>3. Enter App Name</div>
                    Enter <strong>SmartHire ATS</strong> in the text box and click the <strong>Generate password</strong> button.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #d8b4fe' }}>
                    <div style={{ fontWeight: 800, color: '#7e22ce', marginBottom: 4 }}>4. Copy 16-Letter Code</div>
                    Copy the generated one-time code provided by Yahoo (e.g. <code>xxxx xxxx xxxx xxxx</code>).
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #d8b4fe' }}>
                    <div style={{ fontWeight: 800, color: '#7e22ce', marginBottom: 4 }}>5. Port 465 (SSL) Standard</div>
                    Paste into <strong>App Password</strong> below. Standard Yahoo: <code>smtp.mail.yahoo.com</code> (Port 465 SSL). Business: <code>smtp.bizmail.yahoo.com</code> (Port 465 SSL).
                  </div>
                </div>
              </div>
            )}

            {/* OUTLOOK / OFFICE 365 INSTRUCTIONS */}
            {guideProvider === 'outlook' && (
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#1e40af', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Microsoft Outlook / Office 365 App Password Instructions
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 12, color: '#334155' }}>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #93c5fd' }}>
                    <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: 4 }}>1. Microsoft Security</div>
                    Sign in to <a href="https://account.live.com/proofs/manage/additional" target="_blank" rel="noreferrer" style={{ color: '#1d4ed8', fontWeight: 700 }}>Microsoft Security Options</a>.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #93c5fd' }}>
                    <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: 4 }}>2. Enable 2-Step Verification</div>
                    Ensure Two-step verification is turned on under Additional security.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #93c5fd' }}>
                    <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: 4 }}>3. Create App Password</div>
                    Under the <strong>App passwords</strong> section, click <strong>Create a new app password</strong>.
                  </div>
                  <div style={{ background: '#fff', padding: '10px 12px', borderRadius: 8, border: '1px solid #93c5fd' }}>
                    <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: 4 }}>4. Paste & Save</div>
                    Paste into <strong>App Password</strong> below. Host: <code>smtp-mail.outlook.com</code> (or <code>smtp.office365.com</code>), Port: <code>587</code>.
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 24, marginBottom: 16 }}>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Select Recruiter Account</label>
              <select
                value={recruiterEmailKey}
                onChange={e => {
                  const newEmail = e.target.value
                  setRecruiterEmailKey(newEmail)
                }}
                style={inputStyle}
              >
                {teamList.map(r => (
                  <option key={r.email} value={r.email}>
                    {r.name} ({r.email})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label style={labelStyle}>Display Name (From Name)</label>
                <input
                  value={emailCfg.displayName}
                  onChange={e => setEmailCfg(p => ({ ...p, displayName: e.target.value }))}
                  placeholder="e.g. John Doe / Recruiter Name"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>From Email Address</label>
                <input
                  value={emailCfg.fromEmail}
                  onChange={e => setEmailCfg(p => ({ ...p, fromEmail: e.target.value }))}
                  placeholder="e.g. your.email@gmail.com"
                  type="email"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Email Provider</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['hostinger', 'gmail', 'outlook', 'office365', 'yahoo', 'yahooBiz', 'custom'].map(p => (
                  <button key={p} onClick={() => {
                    setEmailCfg(prev => ({ ...prev, provider: p, ...PROVIDER_DEFAULTS[p] }))
                    if (p === 'hostinger') setGuideProvider('hostinger')
                    else if (p === 'gmail' || p === 'yahoo' || p === 'yahooBiz') setGuideProvider(p.startsWith('yahoo') ? 'yahoo' : p)
                    else if (p === 'outlook' || p === 'office365') setGuideProvider('outlook')
                  }}
                    style={{ padding: '6px 14px', fontSize: 12, fontWeight: 700, borderRadius: 8, cursor: 'pointer', border: '1px solid', background: emailCfg.provider === p ? '#2563eb' : '#f8fafc', color: emailCfg.provider === p ? '#fff' : '#334155', borderColor: emailCfg.provider === p ? '#2563eb' : '#cbd5e1', textTransform: 'capitalize' }}>
                    {p === 'hostinger' ? 'Hostinger Mail (SSL 465)' : p === 'office365' ? 'Office 365' : p === 'yahooBiz' ? 'Yahoo Business / Turbify' : p === 'yahoo' ? 'Yahoo Mail (SSL 465)' : p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 120px', gap: 12, marginBottom: 14 }}>
              <div>
                <label style={labelStyle}>SMTP Host</label>
                <input value={emailCfg.smtpHost} onChange={e => setEmailCfg(p => ({ ...p, smtpHost: e.target.value }))} placeholder="smtp.gmail.com" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Port</label>
                <input type="number" value={emailCfg.smtpPort} onChange={e => setEmailCfg(p => ({ ...p, smtpPort: parseInt(e.target.value) }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Security</label>
                <select value={emailCfg.security} onChange={e => setEmailCfg(p => ({ ...p, security: e.target.value }))} style={inputStyle}>
                  <option>SSL</option><option>TLS</option><option>STARTTLS</option><option>None</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>App Password {emailCfg.provider === 'gmail' ? '(Gmail App Password — not your Gmail password!)' : '(App-specific password)'}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type={showPassword ? 'text' : 'password'} value={emailCfg.appPassword} onChange={e => setEmailCfg(p => ({ ...p, appPassword: e.target.value }))} placeholder="xxxx xxxx xxxx xxxx" style={{ ...inputStyle, flex: 1, fontFamily: 'monospace' }} />
                <button onClick={() => setShowPassword(p => !p)} style={{ padding: '8px 12px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer' }}>{showPassword ? 'Hide' : 'Show'}</button>
              </div>
              {emailCfg.provider === 'gmail' && (
                <p style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>
                  <strong>How to generate Gmail App Password:</strong> Go to Google Account → Security → 2-Step Verification → App Passwords → Generate new password for "Mail".
                </p>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Email Signature (optional)</label>
              <textarea
                rows={5}
                value={emailCfg.signature}
                onChange={e => setEmailCfg(p => ({ ...p, signature: e.target.value }))}
                placeholder={`e.g. (Demo Signature)\nJohn Doe\nTechnical Recruiter | SmartHire\nPhone: (555) 000-0000\nEmail: recruiter@smarthire.com`}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            {emailCfgMsg && (
              <div style={{ background: (!emailCfgMsg.toLowerCase().includes('error') && !emailCfgMsg.toLowerCase().includes('fail') && !emailCfgMsg.toLowerCase().includes('timed out')) ? '#f0fdf4' : '#fef2f2', border: `1px solid ${(!emailCfgMsg.toLowerCase().includes('error') && !emailCfgMsg.toLowerCase().includes('fail') && !emailCfgMsg.toLowerCase().includes('timed out')) ? '#bbf7d0' : '#fca5a5'}`, color: (!emailCfgMsg.toLowerCase().includes('error') && !emailCfgMsg.toLowerCase().includes('fail') && !emailCfgMsg.toLowerCase().includes('timed out')) ? '#15803d' : '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, fontWeight: 700, marginBottom: 12 }}>
                {emailCfgMsg}
              </div>
            )}

            {/* Monster+ Employer Account Configuration */}
            <div style={{ marginTop: 20, marginBottom: 20, padding: '16px 18px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10 }}>
              <div style={{ marginBottom: 12 }}>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  Monster+ Employer Account Credentials
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' }}>
                    Monster+ Sourcing & Outreach
                  </span>
                </h4>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>
                  Connect your Monster employer login for candidate sourcing and direct outreach under your own profile ({recruiterEmailKey}).
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 6 }}>
                <div>
                  <label style={labelStyle}>Monster Employer Email / Username</label>
                  <input
                    type="email"
                    value={monsterEmail}
                    onChange={e => setMonsterEmail(e.target.value)}
                    placeholder="e.g. omkesh@coolsofttech.com"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Monster Employer Password</label>
                  <input
                    type="password"
                    value={monsterPass}
                    onChange={e => setMonsterPass(e.target.value)}
                    placeholder="••••••••••••"
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleSaveEmailConfig} disabled={emailCfgSaving}
                style={{ flex: 2, padding: '11px 0', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 800, cursor: 'pointer' }}>
                {emailCfgSaving ? 'Saving...' : 'Save Email & Monster Settings'}
              </button>
              <button onClick={handleTestEmail} disabled={testingEmail}
                style={{ flex: 1, padding: '11px 0', background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                {testingEmail ? 'Testing...' : 'Send Test Email'}
              </button>
            </div>

            {/* EMAIL RESUME HARVESTER & AUTO-MESSAGING CARD */}
            <div style={{ marginTop: 24, padding: '20px 22px', background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)', border: '1px solid #bbf7d0', borderRadius: 12, boxShadow: '0 2px 10px rgba(22, 163, 74, 0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#166534', display: 'flex', alignItems: 'center', gap: 8 }}>
                    Email Resume Harvester & Auto-Ingestion Engine
                    <span style={{ background: '#dcfce7', color: '#15803d', fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 10, border: '1px solid #86efac' }}>
                      ● ZERO RESUMES DROPPED
                    </span>
                  </h4>
                  <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#475569' }}>
                    Automatically scans incoming emails sent to <strong>{emailCfg.fromEmail || recruiterEmailKey}</strong>, extracts attached candidate resumes (PDF/DOCX), creates ATS candidate profiles, and matches them to open requisitions.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, background: '#fff', padding: '10px 14px', borderRadius: 8, border: '1px solid #dcfce7' }}>
                <input 
                  type="checkbox" 
                  id="autoAckCheck" 
                  checked={autoAckEnabled} 
                  onChange={e => setAutoAckEnabled(e.target.checked)}
                  style={{ width: 16, height: 16, cursor: 'pointer' }}
                />
                <label htmlFor="autoAckCheck" style={{ fontSize: 12.5, fontWeight: 600, color: '#1e293b', cursor: 'pointer' }}>
                  Send Instant Auto-Acknowledgement Email to Candidates upon Resume Ingestion
                </label>
              </div>

              {syncResumesMsg && (
                <div style={{ background: (!syncResumesMsg.toLowerCase().includes('error') && !syncResumesMsg.toLowerCase().includes('fail')) ? '#f0fdf4' : '#fef2f2', border: `1px solid ${(!syncResumesMsg.toLowerCase().includes('error') && !syncResumesMsg.toLowerCase().includes('fail')) ? '#bbf7d0' : '#fca5a5'}`, color: (!syncResumesMsg.toLowerCase().includes('error') && !syncResumesMsg.toLowerCase().includes('fail')) ? '#15803d' : '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, fontWeight: 700, marginBottom: 12 }}>
                  {syncResumesMsg}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  onClick={handleSyncEmailResumes}
                  disabled={syncingResumes}
                  style={{
                    padding: '10px 20px',
                    background: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 8,
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)'
                  }}
                >
                  {syncingResumes ? '⏳ Scanning Recruiter Email Inbox...' : 'Scan & Ingest Resumes from Email Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MONSTER ACCOUNT TAB ── */}

      {/* ── EMAIL TEMPLATES TAB ── */}
      {activeSettingsTab === 'templates' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 20, alignItems: 'flex-start' }}>
            {/* Template List */}
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 12px' }}>Saved Templates ({emailTemplates.length})</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {emailTemplates.map(tpl => (
                  <div key={tpl.id} style={{ background: '#fff', border: `1px solid ${editingTemplate?.id === tpl.id ? '#2563eb' : '#e2e8f0'}`, borderRadius: 10, padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{tpl.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                          <span style={{ background: '#f1f5f9', padding: '1px 7px', borderRadius: 10, fontWeight: 700 }}>{tpl.category}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => handleEditTemplate(tpl)} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 6, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', cursor: 'pointer', fontWeight: 700 }}>Edit</button>
                        <button onClick={() => handleDeleteTemplate(tpl.id)} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 6, border: '1px solid #fca5a5', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontWeight: 700 }}>Delete</button>
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#475569', marginTop: 6, fontStyle: 'italic' }}>{tpl.subject.substring(0, 60)}...</div>
                  </div>
                ))}
                <button onClick={() => { setEditingTemplate(null); setTplName(''); setTplSubject(''); setTplBody(''); setTplCategory('RTR') }}
                  style={{ padding: '10px 0', border: '2px dashed #cbd5e1', borderRadius: 10, background: 'none', color: '#64748b', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                  + New Template
                </button>
              </div>
            </div>

            {/* Template Editor */}
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
              <h4 style={{ fontSize: 14, fontWeight: 800, margin: '0 0 14px' }}>
                {editingTemplate ? `Edit: ${editingTemplate.name}` : 'Create New Template'}
              </h4>
              <div style={{ marginBottom: 10 }}>
                <label style={labelStyle}>Template Name</label>
                <input value={tplName} onChange={e => setTplName(e.target.value)} placeholder="e.g. RTR Agreement" style={inputStyle} />
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={labelStyle}>Category</label>
                <select value={tplCategory} onChange={e => setTplCategory(e.target.value)} style={inputStyle}>
                  <option>RTR</option><option>Interview</option><option>Rejection</option><option>Submission</option><option>Follow-up</option><option>Custom</option>
                </select>
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={labelStyle}>Subject Line</label>
                <input value={tplSubject} onChange={e => setTplSubject(e.target.value)} placeholder="Subject with {{candidate_name}} placeholders..." style={inputStyle} />
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={labelStyle}>Body (use {'{{placeholders}}'} like {'{{candidate_name}}'}, {'{{job_title}}'}, {'{{recruiter_name}}'})</label>
                <textarea rows={10} value={tplBody} onChange={e => setTplBody(e.target.value)} placeholder="Dear {{candidate_name}},..." style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={handleSaveTemplate} style={{ flex: 1, padding: '10px 0', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                  Save Template
                </button>
                {editingTemplate && (
                  <button onClick={() => { setEditingTemplate(null); setTplName(''); setTplSubject(''); setTplBody('') }}
                    style={{ padding: '10px 16px', border: '1px solid #cbd5e1', background: '#f8fafc', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SOURCING CHROME EXTENSION TAB ── */}
      {activeSettingsTab === 'extension' && (
        <div style={{ maxWidth: 1040 }}>
          {/* Main Download & Status Card */}
          <div style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 12, padding: '24px', marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
              <div style={{ flex: 1, minWidth: 280 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <h4 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A', fontFamily: 'inherit' }}>
                    SmartHire Sourcing Copilot
                  </h4>
                  <span style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4 }}>
                    v4.4 Production
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                  AI-powered candidate profile extraction, document parsing, contact sniffing, and 1-click requisition matching for Monster+ and Dice.
                </p>
              </div>

              <div>
                <a
                  href="/smarthire-extension.zip"
                  download="smarthire-extension.zip"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 20px',
                    background: '#2563EB',
                    color: '#FFFFFF',
                    borderRadius: 8,
                    fontWeight: 700,
                    fontSize: 13,
                    textDecoration: 'none',
                    boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#1D4ED8'}
                  onMouseLeave={e => e.currentTarget.style.background = '#2563EB'}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Download Extension Package (.zip)</span>
                </a>
                <div style={{ fontSize: 11, color: '#64748B', textAlign: 'center', marginTop: 4 }}>
                  Size: ~685 KB · Direct Download
                </div>
              </div>
            </div>

            {/* Feature Highlights Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 20, paddingTop: 18, borderTop: '1px solid #E2E8F0' }}>
              <div style={{ padding: '10px 12px', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', marginBottom: 2 }}>Monster+ & Dice Extraction</div>
                <div style={{ fontSize: 12, color: '#334155' }}>Extract candidate contacts (direct phone, email) and resumes straight from search results.</div>
              </div>
              <div style={{ padding: '10px 12px', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', marginBottom: 2 }}>Requisition Matching</div>
                <div style={{ fontSize: 12, color: '#334155' }}>Real-time match scoring against 500+ active requisitions from your SmartHire ATS.</div>
              </div>
              <div style={{ padding: '10px 12px', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', marginBottom: 2 }}>Direct Email Outreach</div>
                <div style={{ fontSize: 12, color: '#334155' }}>Send personalized JD outreach emails delivered through your own configured corporate email.</div>
              </div>
            </div>
          </div>

          {/* Unified Authentication Notice Card */}
          <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 12, padding: '18px 20px', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <h5 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#166534' }}>
                Team Login: Exact Same ATS Email & Password
              </h5>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: 12.5, color: '#15803D', lineHeight: 1.5 }}>
              All recruiters and sourcing specialists log into the Chrome Extension using their exact same SmartHire ATS corporate credentials. No separate account or password setup is required.
            </p>
            <div style={{ fontSize: 12, color: '#166534', background: '#DCFCE7', padding: '8px 12px', borderRadius: 6 }}>
              <strong>Automatic Sender Routing:</strong> When any recruiter dispatches candidate emails via the extension, the platform automatically routes the email through that recruiter's configured work email address and SMTP settings from the <em>Email & Monster Config</em> tab.
            </div>
          </div>

          {/* Recruiter Usage Telemetry & Sourcing Credit Management (Admin Control) */}
          <div style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 12, padding: '24px', marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div>
                <h4 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700, color: '#0F172A', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>Team Extension Usage & Credit Management</span>
                </h4>
                <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
                  Live candidate extraction counters, outreach email volume, and 1-click credit refills across all recruiters.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={fetchRecruiterCreditsAdmin}
                  disabled={loadingCredits}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 14px',
                    background: '#F8FAFC',
                    border: '1px solid #CBD5E1',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#334155',
                    cursor: loadingCredits ? 'not-allowed' : 'pointer'
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M23 4v6h-6" />
                    <path d="M1 20v-6h6" />
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                  </svg>
                  <span>{loadingCredits ? 'Refreshing...' : 'Refresh Data'}</span>
                </button>
              </div>
            </div>

            {/* Telemetry Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 }}>Candidates Sourced Today</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#2563EB', fontFamily: 'inherit' }}>
                  {creditSummary?.candidatesScrapedToday || 0}
                </div>
                <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                  All-time Sourced: <strong>{creditSummary?.totalCandidatesScraped || 0}</strong>
                </div>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 }}>Outreach Emails Sent Today</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#059669', fontFamily: 'inherit' }}>
                  {creditSummary?.emailsSentToday || 0}
                </div>
                <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                  All-time Emails: <strong>{creditSummary?.totalEmailsSent || 0}</strong>
                </div>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', marginBottom: 4 }}>Active Team Members Today</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', fontFamily: 'inherit' }}>
                  {creditSummary?.activeToday || 0} <span style={{ fontSize: 14, fontWeight: 600, color: '#64748B' }}>/ {creditSummary?.totalRecruiters || recruiterCreditsList.length || 0}</span>
                </div>
                <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                  Credits: 1/cand scrape · 2/email dispatch
                </div>
              </div>
            </div>

            {/* Excel-Style Recruiter Credits Table */}
            <div style={{ overflowX: 'auto', border: '1px solid #CBD5E1', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 12.5, fontFamily: 'inherit' }}>
                <thead>
                  <tr style={{ background: '#F1F5F9', borderBottom: '1px solid #CBD5E1' }}>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', borderRight: '1px solid #CBD5E1', width: 40, textTransform: 'uppercase', fontSize: 11 }}>#</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', borderRight: '1px solid #CBD5E1', minWidth: 180, textTransform: 'uppercase', fontSize: 11 }}>Recruiter & Email</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', borderRight: '1px solid #CBD5E1', width: 110, textAlign: 'center', textTransform: 'uppercase', fontSize: 11 }}>Sourced Today</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', borderRight: '1px solid #CBD5E1', width: 100, textAlign: 'center', textTransform: 'uppercase', fontSize: 11 }}>Total Sourced</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', borderRight: '1px solid #CBD5E1', width: 110, textAlign: 'center', textTransform: 'uppercase', fontSize: 11 }}>Emails Today</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', borderRight: '1px solid #CBD5E1', width: 100, textAlign: 'center', textTransform: 'uppercase', fontSize: 11 }}>Total Emails</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', borderRight: '1px solid #CBD5E1', width: 130, textAlign: 'center', textTransform: 'uppercase', fontSize: 11 }}>Credits Balance</th>
                    <th style={{ padding: '10px 12px', fontWeight: 700, color: '#334155', minWidth: 200, textTransform: 'uppercase', fontSize: 11 }}>Refill Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recruiterCreditsList.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                        {loadingCredits ? 'Loading recruiter usage roster...' : 'No recruiter activity recorded yet.'}
                      </td>
                    </tr>
                  ) : (
                    recruiterCreditsList.map((rec, idx) => {
                      const isUnl = rec.isUnlimited === true
                      const remaining = typeof rec.remainingCredits === 'number' ? rec.remainingCredits : 0
                      const quota = rec.dailyQuota || 100
                      const isRefilling = refillLoadingEmail === rec.email

                      return (
                        <tr
                          key={rec.email || idx}
                          style={{
                            background: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                            borderBottom: '1px solid #CBD5E1',
                            height: 40,
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#EFF6FF'}
                          onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'}
                        >
                          <td style={{ padding: '8px 12px', color: '#64748B', fontWeight: 600, borderRight: '1px solid #CBD5E1', textAlign: 'center' }}>
                            {idx + 1}
                          </td>
                          <td style={{ padding: '8px 12px', borderRight: '1px solid #CBD5E1' }}>
                            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 13 }}>{rec.name || rec.email.split('@')[0]}</div>
                            <div style={{ color: '#64748B', fontSize: 11 }}>{rec.email}</div>
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: rec.candidatesScrapedToday > 0 ? '#2563EB' : '#64748B', borderRight: '1px solid #CBD5E1' }}>
                            {rec.candidatesScrapedToday || 0}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 600, color: '#334155', borderRight: '1px solid #CBD5E1' }}>
                            {rec.totalCandidatesScraped || 0}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: rec.emailsSentToday > 0 ? '#059669' : '#64748B', borderRight: '1px solid #CBD5E1' }}>
                            {rec.emailsSentToday || 0}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 600, color: '#334155', borderRight: '1px solid #CBD5E1' }}>
                            {rec.totalEmailsSent || 0}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', borderRight: '1px solid #CBD5E1' }}>
                            {isUnl ? (
                              <span style={{ display: 'inline-block', background: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: 11.5 }}>
                                Unlimited
                              </span>
                            ) : remaining <= 0 ? (
                              <span style={{ display: 'inline-block', background: '#FEE2E2', color: '#991B1B', border: '1px solid #FCA5A5', padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: 11.5 }}>
                                0 / {quota}
                              </span>
                            ) : remaining < 20 ? (
                              <span style={{ display: 'inline-block', background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D', padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: 11.5 }}>
                                {remaining} / {quota}
                              </span>
                            ) : (
                              <span style={{ display: 'inline-block', background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: 11.5 }}>
                                {remaining} / {quota}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '8px 12px' }}>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                disabled={isRefilling}
                                onClick={() => handleCreditRefill(rec.email, { addCredits: 50 })}
                                style={{
                                  padding: '3px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: '#EFF6FF',
                                  color: '#1D4ED8',
                                  border: '1px solid #BFDBFE',
                                  borderRadius: 4,
                                  cursor: isRefilling ? 'not-allowed' : 'pointer'
                                }}
                                title="Add 50 credits"
                              >
                                +50
                              </button>
                              <button
                                type="button"
                                disabled={isRefilling}
                                onClick={() => handleCreditRefill(rec.email, { addCredits: 100 })}
                                style={{
                                  padding: '3px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: '#EFF6FF',
                                  color: '#1D4ED8',
                                  border: '1px solid #BFDBFE',
                                  borderRadius: 4,
                                  cursor: isRefilling ? 'not-allowed' : 'pointer'
                                }}
                                title="Add 100 credits"
                              >
                                +100
                              </button>
                              <button
                                type="button"
                                disabled={isRefilling}
                                onClick={() => handleCreditRefill(rec.email, { mode: 'unlimited', isUnlimited: true })}
                                style={{
                                  padding: '3px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: '#F0FDF4',
                                  color: '#166534',
                                  border: '1px solid #BBF7D0',
                                  borderRadius: 4,
                                  cursor: isRefilling ? 'not-allowed' : 'pointer'
                                }}
                                title="Grant unlimited credits"
                              >
                                Unlimited
                              </button>
                              <button
                                type="button"
                                disabled={isRefilling}
                                onClick={() => {
                                  setCustomQuotaModal(rec)
                                  setCustomQuotaVal(rec.dailyQuota || 100)
                                }}
                                style={{
                                  padding: '3px 8px',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  background: '#F8FAFC',
                                  color: '#475569',
                                  border: '1px solid #CBD5E1',
                                  borderRadius: 4,
                                  cursor: isRefilling ? 'not-allowed' : 'pointer'
                                }}
                                title="Set specific quota or custom credits"
                              >
                                Set Quota
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Custom Quota Inline Dialog / Modal */}
            {customQuotaModal && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(15, 23, 42, 0.6)',
                backdropFilter: 'blur(3px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 99999,
                padding: 16
              }}>
                <div style={{ background: '#FFFFFF', borderRadius: 10, width: 420, maxWidth: '100%', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)', border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A', fontFamily: 'inherit' }}>
                        Set Daily Sourcing Quota
                      </h4>
                      <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748B' }}>
                        {customQuotaModal.name} ({customQuotaModal.email})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomQuotaModal(null)}
                      style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: 18, cursor: 'pointer', padding: 4 }}
                    >
                      &times;
                    </button>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                      Daily Credits Quota
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={customQuotaVal}
                      onChange={e => setCustomQuotaVal(parseInt(e.target.value) || 0)}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #CBD5E1', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }}
                    />
                    <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
                      Sets daily reset quota and immediately restores balance to this number.
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setCustomQuotaModal(null)}
                      style={{ padding: '8px 14px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#475569', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={refillLoadingEmail === customQuotaModal.email}
                      onClick={() => {
                        handleCreditRefill(customQuotaModal.email, { setQuota: customQuotaVal, mode: 'set' })
                        setCustomQuotaModal(null)
                      }}
                      style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#2563EB', color: '#FFFFFF', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
                    >
                      {refillLoadingEmail === customQuotaModal.email ? 'Saving...' : 'Apply Quota'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step-by-Step Installation Guide */}
          <div style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 12, padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <h4 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
              <span>3-Step Team Installation Guide</span>
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Step 1 */}
              <div style={{ display: 'flex', gap: 14 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#2563EB', color: '#FFFFFF', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  1
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0F172A', marginBottom: 3 }}>
                    Download & Unzip the Extension
                  </div>
                  <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
                    Click the blue <strong>"Download Extension Package (.zip)"</strong> button above. Once downloaded, open your downloads folder, right-click the zip file, and choose <strong>"Extract All"</strong> (or double-click to unzip on macOS) into a folder of your choice.
                  </div>
                </div>
              </div>

              {/* Step 2 */}
              <div style={{ display: 'flex', gap: 14 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#2563EB', color: '#FFFFFF', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  2
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0F172A', marginBottom: 3 }}>
                    Load the Extension in Google Chrome
                  </div>
                  <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
                    In Google Chrome, navigate to <code style={{ background: '#F1F5F9', padding: '2px 6px', borderRadius: 4, color: '#2563EB', fontWeight: 600 }}>chrome://extensions/</code> in your address bar. In the upper-right corner, toggle <strong>Developer mode</strong> to <strong>ON</strong>. Then click the <strong>"Load unpacked"</strong> button in the top-left, and select the extracted <code style={{ background: '#F1F5F9', padding: '2px 6px', borderRadius: 4 }}>smarthire-extension</code> folder.
                  </div>
                </div>
              </div>

              {/* Step 3 */}
              <div style={{ display: 'flex', gap: 14 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#2563EB', color: '#FFFFFF', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  3
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0F172A', marginBottom: 3 }}>
                    Open Monster or Dice & Sign In
                  </div>
                  <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
                    Open Monster (<a href="https://monster.com" target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB' }}>monster.com</a>) or Dice (<a href="https://dice.com" target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB' }}>dice.com</a>). You will see the floating <strong>SmartHire ATS Copilot dock</strong> on the right edge of the screen. Click to open it, enter your SmartHire ATS email & password, and start candidate extraction!
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PIPELINE TAB ── */}
      {activeSettingsTab === 'pipeline' && (
        <div className="settings-grid">
          <article className="card settings-card">
            <h4 className="settings-card-title">Pipeline Stages</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              {stages.map(stage => (
                <div key={stage} style={{ display: 'flex', alignItems: 'center', gap: 4, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '5px 10px', fontSize: 12, fontWeight: 700 }}>
                  <span>{stage}</span>
                  {!['New', 'Rejected'].includes(stage) && (
                    <button onClick={() => removeStage(stage)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input value={newStage} onChange={e => setNewStage(e.target.value)} onKeyDown={e => e.key === 'Enter' && addStage()} placeholder="New stage name..." style={{ ...inputStyle, flex: 1 }} />
              <button onClick={addStage} style={{ padding: '8px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Add</button>
            </div>
          </article>
        </div>
      )}

      {/* ── EXPORT TAB ── */}
      {activeSettingsTab === 'export' && (
        <div className="settings-grid">
          <article className="card settings-card">
            <h4 className="settings-card-title">Data Export</h4>
            <div className="settings-form">
              {[['Export All Candidates', 'Download complete candidate database as CSV'], ['Export Submissions', 'Download all submission records as CSV'], ['Export Job Listings', 'Download active and closed job postings']].map(([label, desc]) => (
                <div key={label} className="export-option">
                  <div><strong>{label}</strong><p style={{ fontSize: 12, color: 'var(--ink-soft)', margin: '2px 0 0' }}>{desc}</p></div>
                  <button className="btn btn-sm btn-ghost">Export</button>
                </div>
              ))}
            </div>
          </article>
        </div>
      )}
    </div>
  )
}

export default SettingsModule


