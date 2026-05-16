// ── CONFIG ────────────────────────────────────────────────────
const API_BASE = 'http://localhost:3001/api';

const CRITERIA_META = {
  formatting: {
    label: 'Formatting',
    subtitle: 'Structure & IEEE 830 compliance',
    color: '#00d4ff',
    icon: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="3" width="12" height="2" rx="1" fill="#00d4ff"/><rect x="2" y="7" width="16" height="2" rx="1" fill="#00d4ff" opacity=".6"/><rect x="2" y="11" width="10" height="2" rx="1" fill="#00d4ff" opacity=".4"/><rect x="2" y="15" width="14" height="2" rx="1" fill="#00d4ff" opacity=".2"/></svg>`
  },
  grammar: {
    label: 'Grammar',
    subtitle: 'Language quality & style',
    color: '#00e5a0',
    icon: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 14L8 6L12 14M6 11H10" stroke="#00e5a0" stroke-width="1.5" stroke-linecap="round"/><path d="M14 7C14 7 15 6 16 7C17 8 16 9 15 9.5C14 10 14 11 14 11" stroke="#00e5a0" stroke-width="1.5" stroke-linecap="round"/><circle cx="14" cy="13" r="0.75" fill="#00e5a0"/></svg>`
  },
  completeness: {
    label: 'Completeness',
    subtitle: 'Coverage of all SRS sections',
    color: '#ffcc00',
    icon: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7" stroke="#ffcc00" stroke-width="1.5"/><path d="M7 10L9 12L13 8" stroke="#ffcc00" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  clarity: {
    label: 'Clarity & Ambiguity',
    subtitle: 'Precision & testability',
    color: '#ff8844',
    icon: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="9" r="5" stroke="#ff8844" stroke-width="1.5"/><path d="M10 15V17" stroke="#ff8844" stroke-width="1.5" stroke-linecap="round"/><circle cx="10" cy="9" r="2" fill="#ff8844" opacity=".4"/></svg>`
  }
};

// ── SAMPLES ───────────────────────────────────────────────────
const SAMPLES = {
  good: `Software Requirements Specification
Library Management System v2.0
============================================================
Table of Contents
1. Introduction
2. Overall Description
3. Specific Requirements
4. Non-Functional Requirements
5. Glossary

1. Introduction
1.1 Purpose
This Software Requirements Specification (SRS) defines the requirements for the Library Management System (LMS) for the City Public Library. It is intended for use by developers, testers, and project stakeholders.

1.2 Scope
The LMS shall provide a web-based platform for managing book inventory, member registrations, loan transactions, and overdue notices.

1.3 Definitions
- LMS: Library Management System
- Member: A registered library user
- ISBN: International Standard Book Number

2. Overall Description
2.1 Product Perspective
The LMS shall operate as a standalone web application accessible via modern browsers.

2.2 User Classes
- Members: End users who search and borrow books
- Librarians: Staff who manage inventory and process returns
- Administrators: System administrators who manage user accounts

3. Specific Requirements
FR-001: The system shall allow members to search the catalog by title, author, ISBN, and genre within 1 second.
FR-002: The system shall allow librarians to check out books to members by scanning the member card and book ISBN.
FR-003: The system shall send email notifications 3 days before a book is due, and on the due date.
FR-004: The system shall allow members to reserve up to 5 books simultaneously.
FR-005: The system shall display real-time availability status for all catalog items.
FR-006: The system shall generate overdue reports for librarians daily at 08:00 AM.
FR-007: The system shall allow administrators to add, edit, and deactivate member accounts.
FR-008: The system shall calculate and display overdue fines at a rate of $0.25 per day.
FR-009: The system shall maintain a loan history for each member for up to 5 years.
FR-010: The system shall support multi-branch operations with separate inventory per branch.

4. Non-Functional Requirements
NFR-001 Performance: The system shall respond to all search queries within 1 second under a load of 500 concurrent users.
NFR-002 Availability: The system shall maintain 99.5% uptime measured monthly, excluding scheduled maintenance.
NFR-003 Security: The system shall encrypt all member data using AES-256 and all network traffic using TLS 1.3.
NFR-004 Scalability: The system shall support up to 50,000 catalog items and 10,000 registered members.
NFR-005 Usability: The system shall be accessible on screen sizes down to 375px width and comply with WCAG 2.1 AA.

5. Constraints and Assumptions
5.1 Constraints
- The system shall be compatible with Chrome, Firefox, Safari, and Edge browsers (latest 2 versions).
- The system shall integrate with the existing RFID scanning hardware via USB.

5.2 Assumptions
- All library branches have stable internet connectivity of at least 10 Mbps.
- Members have access to email addresses for notification delivery.

6. Use Cases
UC-001: Search Catalog
  Given a member is logged in,
  When they enter a search query,
  Then the system shall display matching results within 1 second.

5. Glossary
- Overdue: A book not returned by the due date
- Loan Period: The duration a book may be borrowed (default: 14 days)`,

  bad: `Library System Requirements

This document is about a library system. The system should be fast and user-friendly and easy to use. It should be able to handle books and members and various other things etc.

The system will have users who are members and librarians. They need to be able to do stuff with the system. Members should be able to search for things quickly. Librarians can manage books and members and so on.

Some requirements:
- It should be fast
- Security should be good
- It must be reliable and scalable
- The system should handle many users
- Books can be borrowed by members
- Librarians can add books
- Reports can be generated

The login feature should be simple. It should not be difficult to use. Data will be stored in a database. The performance should be acceptable. It should generally be available most of the time.

Note: Additional requirements TBD. Pricing and integration details to be determined later. Some edge cases will be handled eventually.

The system should work on different devices and browsers. Various modern technologies will be used. The UI should be intuitive and seamless and modern.

TODO: Add more requirements here.
TODO: Define non-functional requirements.
TODO: Add use cases.`
};

// ── STATE ─────────────────────────────────────────────────────
let currentTab = 'paste';
let uploadedFile = null;
let lastResults = null;

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('footerYear').textContent = new Date().getFullYear();
  checkServerStatus();
  setInterval(checkServerStatus, 10000);
  initTextareaStats();
  initDropZone();
});

async function checkServerStatus() {
  const dot = document.getElementById('serverStatus');
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      dot.className = 'status-dot online';
      dot.title = 'Server online';
    } else throw new Error();
  } catch {
    dot.className = 'status-dot offline';
    dot.title = 'Server offline — run: cd backend && npm start';
  }
}

function initTextareaStats() {
  const ta = document.getElementById('srsInput');
  ta.addEventListener('input', () => {
    const text = ta.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    document.getElementById('wordCountLive').textContent = `${words} words`;
    document.getElementById('charCountLive').textContent = `${text.length} chars`;
  });
}

function initDropZone() {
  const zone = document.getElementById('dropZone');
  const input = document.getElementById('fileInput');

  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  });
  zone.addEventListener('click', e => {
    if (e.target !== input && !e.target.closest('.browse-btn')) input.click();
  });
  input.addEventListener('change', () => {
    if (input.files[0]) handleFile(input.files[0]);
  });
}

function handleFile(file) {
  if (file.size > 5 * 1024 * 1024) return showToast('File too large (max 5MB)', 'error');
  uploadedFile = file;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('srsInput').value = e.target.result;
    const info = document.getElementById('fileInfo');
    info.style.display = 'block';
    info.textContent = `📎 ${file.name} (${(file.size/1024).toFixed(1)} KB)`;
    switchTab('paste');
  };
  reader.readAsText(file);
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === `tab-${tab}`));
}

function loadSample(type) {
  document.getElementById('srsInput').value = SAMPLES[type];
  switchTab('paste');
  document.getElementById('srsInput').dispatchEvent(new Event('input'));
  showToast(`Loaded ${type === 'good' ? 'well-formed' : 'flawed'} sample SRS`, type === 'good' ? 'success' : '');
}

// ── VALIDATE ──────────────────────────────────────────────────
async function validateDocument() {
  const text = document.getElementById('srsInput').value.trim();
  if (!text) return showToast('Please enter or upload an SRS document first.', 'error');

  const btn = document.getElementById('validateBtn');
  btn.classList.add('loading');

  try {
    const res = await fetch(`${API_BASE}/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, fileName: uploadedFile?.name || 'document.txt' })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Validation failed');
    }

    const data = await res.json();
    lastResults = data;
    renderResults(data);

  } catch (err) {
    showToast(`Error: ${err.message}. Is the backend running?`, 'error');
  } finally {
    btn.classList.remove('loading');
  }
}

// ── RENDER ────────────────────────────────────────────────────
function renderResults(data) {
  document.getElementById('inputPanel').style.display = 'none';
  const panel = document.getElementById('resultsPanel');
  panel.style.display = 'block';
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Score ring
  const score = data.overallScore;
  const circumference = 2 * Math.PI * 80;
  const offset = circumference - (score / 100) * circumference;
  const ring = document.getElementById('ringFill');
  ring.style.strokeDashoffset = circumference;
  ring.style.stroke = scoreColor(score);
  setTimeout(() => { ring.style.strokeDashoffset = offset; }, 50);

  document.getElementById('overallScore').textContent = score;
  document.getElementById('overallScore').style.color = scoreColor(score);
  document.getElementById('scoreGrade').textContent = data.grade;
  document.getElementById('scoreGrade').style.color = scoreColor(score);
  document.getElementById('scoreTitle').textContent = data.gradeLabel;

  document.getElementById('metaWords').innerHTML = `<span>${data.wordCount.toLocaleString()}</span> words`;
  document.getElementById('metaIssues').innerHTML = `<span>${data.totalIssues}</span> issues`;
  document.getElementById('metaTime').innerHTML = `<span>${data.processingTime}</span> ms`;

  document.getElementById('scoreSummary').textContent = buildSummary(data);

  // Criteria cards
  const grid = document.getElementById('criteriaGrid');
  grid.innerHTML = '';
  Object.entries(data.results).forEach(([key, result], i) => {
    const meta = CRITERIA_META[key];
    const card = document.createElement('div');
    card.className = 'criterion-card';
    card.style.setProperty('--card-color', meta.color);
    card.innerHTML = `
      <div class="card-head">
        <div class="card-icon">${meta.icon}</div>
        <div class="card-weight">${result.weight}% weight</div>
      </div>
      <div class="card-title">${meta.label}</div>
      <div class="card-subtitle">${meta.subtitle}</div>
      <div class="card-score" style="color:${meta.color}">${result.score}</div>
      <div class="card-bar"><div class="card-bar-fill" style="background:${meta.color}" data-width="${result.score}"></div></div>
      <div class="card-issues">
        ${result.issues.length === 0
          ? '<span class="no-issue">✓ No issues found</span>'
          : `<span>${result.issues.length}</span> issue${result.issues.length !== 1 ? 's' : ''} detected`}
      </div>`;
    grid.appendChild(card);
    setTimeout(() => {
      card.classList.add('loaded');
      card.querySelector('.card-bar-fill').style.width = result.score + '%';
    }, 100 + i * 120);
  });

  // Issues panel
  renderIssuesPanel(data);
}

function renderIssuesPanel(data) {
  const panel = document.getElementById('issuesPanel');
  const total = data.totalIssues;
  let html = `
    <div class="issues-panel-title">
      Detailed Findings
      ${total > 0 ? `<span class="issues-count-badge">${total} issue${total !== 1 ? 's' : ''}</span>` : ''}
    </div>`;

  Object.entries(data.results).forEach(([key, result]) => {
    const meta = CRITERIA_META[key];
    html += `<div class="criterion-section">
      <div class="criterion-header">
        <div class="criterion-dot" style="background:${meta.color}"></div>
        <div class="criterion-label">${meta.label}</div>
        <div class="criterion-score-badge" style="background:rgba(255,255,255,0.05);color:${meta.color};border:1px solid ${meta.color}33">
          ${result.score}/100
        </div>
      </div>`;

    if (result.issues.length === 0) {
      html += `<div class="issue-item">
        <div class="issue-tag ok">PASS</div>
        <div class="issue-text"><strong>All checks passed</strong>No issues detected in this category.</div>
      </div>`;
    } else {
      result.issues.forEach((issue, idx) => {
        const isWarning = result.score > 60;
        html += `<div class="issue-item" style="animation-delay:${idx * 50}ms">
          <div class="issue-tag ${isWarning ? 'warning' : 'error'}">${isWarning ? 'WARN' : 'FAIL'}</div>
          <div class="issue-text"><strong>${issue}</strong>
            ${result.suggestions[idx] && !result.suggestions[idx].startsWith('✓')
              ? `<div class="suggestion-block">${result.suggestions[idx]}</div>`
              : ''}
          </div>
        </div>`;
      });
    }

    // Show positive suggestions
    const positives = result.suggestions.filter(s => s.startsWith('✓'));
    if (positives.length > 0) {
      positives.forEach(s => {
        html += `<div class="issue-item">
          <div class="issue-tag ok">OK</div>
          <div class="issue-text">${s.replace('✓ ', '')}</div>
        </div>`;
      });
    }

    html += `</div>`;
  });

  panel.innerHTML = html;
}

function buildSummary(data) {
  const { overallScore, grade, totalIssues, results } = data;
  const weakest = Object.entries(results).sort((a,b) => a[1].score - b[1].score)[0];
  const summaries = {
    A: `Excellent SRS document. ${totalIssues === 0 ? 'No issues found.' : `${totalIssues} minor refinement${totalIssues !== 1 ? 's' : ''} suggested.`} Ready for review.`,
    B: `Good document with ${totalIssues} issue${totalIssues !== 1 ? 's' : ''}. Weakest area: ${CRITERIA_META[weakest[0]].label} (${weakest[1].score}/100). Address flagged items before submission.`,
    C: `Acceptable but needs improvement. ${totalIssues} issues found. Focus on ${CRITERIA_META[weakest[0]].label} first — scored ${weakest[1].score}/100.`,
    D: `Significant gaps detected across ${totalIssues} issues. The document needs substantial work, especially in ${CRITERIA_META[weakest[0]].label}.`,
    F: `This document has critical issues (${totalIssues} total) and does not meet minimum SRS standards. Major revision required across all sections.`,
  };
  return summaries[grade] || '';
}

function scoreColor(score) {
  if (score >= 85) return '#00e5a0';
  if (score >= 70) return '#00d4ff';
  if (score >= 55) return '#ffcc00';
  if (score >= 40) return '#ff8844';
  return '#ff4466';
}

// ── RESET ─────────────────────────────────────────────────────
function resetApp() {
  document.getElementById('resultsPanel').style.display = 'none';
  document.getElementById('inputPanel').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── EXPORT ────────────────────────────────────────────────────
function exportReport() {
  if (!lastResults) return;
  const d = lastResults;
  let report = `SRS VALIDATION REPORT
${'='.repeat(60)}
Date: ${new Date().toLocaleString()}
Document: ${d.fileName}
Overall Score: ${d.overallScore}/100 (${d.grade} — ${d.gradeLabel})
Word Count: ${d.wordCount}
Total Issues: ${d.totalIssues}
Processing Time: ${d.processingTime}ms

${'='.repeat(60)}
CRITERIA BREAKDOWN
${'='.repeat(60)}\n`;

  Object.entries(d.results).forEach(([key, result]) => {
    const meta = CRITERIA_META[key];
    report += `\n${meta.label.toUpperCase()} (${result.weight}% weight) — Score: ${result.score}/100\n`;
    report += `${'-'.repeat(40)}\n`;
    if (result.issues.length === 0) {
      report += `  ✓ No issues found\n`;
    } else {
      result.issues.forEach((issue, i) => {
        report += `  ✗ ${issue}\n`;
        if (result.suggestions[i]) report += `    → ${result.suggestions[i]}\n`;
      });
    }
  });

  report += `\n${'='.repeat(60)}\nGenerated by SRS Validator v1.0.0 — IEEE 830 Compliant\n`;

  const blob = new Blob([report], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `srs-report-${Date.now()}.txt`;
  a.click(); URL.revokeObjectURL(url);
  showToast('Report exported successfully!', 'success');
}

// ── TOAST ─────────────────────────────────────────────────────
function showToast(msg, type = '') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `${type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ'} ${msg}`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}
