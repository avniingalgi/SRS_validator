# SRS Validator — Requirements Analysis Engine

A full-stack web application for validating Software Requirements Specification (SRS) documents against IEEE 830 standards.

## Features

- **4-Dimensional Analysis:**
  - 📐 **Formatting** (25%) — Structure, section headings, requirement numbering, IEEE 830 compliance
  - ✍️ **Grammar** (25%) — Passive voice, vague language, spelling, modal verb consistency
  - ✅ **Completeness** (30%) — Coverage of required SRS sections, TBD detection, requirement count
  - 🔍 **Clarity & Ambiguity** (20%) — Measurable criteria, ambiguous pronouns, compound requirements

- **Overall Score** with letter grade (A–F)
- **Detailed Issue Reports** with actionable suggestions
- **Export** analysis report as `.txt`
- **Sample Documents** (Good & Bad SRS examples)
- **File Upload** support (.txt, .md, .doc)

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JS (no framework)
- **Backend:** Node.js + Express.js
- **Fonts:** Syne, Instrument Serif, DM Mono

## Project Structure

```
srs-validator/
├── backend/
│   ├── server.js       # Express API with validation logic
│   └── package.json
└── frontend/
    ├── index.html
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

## Quick Start

### 1. Start the Backend
```bash
cd backend
npm install
npm start
```
Backend runs at: http://localhost:3001

### 2. Open the Frontend
Open `frontend/index.html` in your browser — or serve it:
```bash
cd frontend
npx serve .
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/validate` | Validate SRS document text |
| GET  | `/api/health`   | Server health check |

### POST /api/validate

**Request:**
```json
{
  "text": "Your SRS document content...",
  "fileName": "my-srs.txt"
}
```

**Response:**
```json
{
  "success": true,
  "overallScore": 78,
  "grade": "C",
  "gradeLabel": "Acceptable",
  "totalIssues": 5,
  "wordCount": 842,
  "results": {
    "formatting": { "score": 85, "issues": [...], "suggestions": [...] },
    "grammar":     { "score": 90, "issues": [...], "suggestions": [...] },
    "completeness":{ "score": 60, "issues": [...], "suggestions": [...] },
    "clarity":     { "score": 72, "issues": [...], "suggestions": [...] }
  }
}
```

## Grading Scale

| Score | Grade | Label |
|-------|-------|-------|
| 90–100 | A | Excellent |
| 80–89  | B | Good |
| 70–79  | C | Acceptable |
| 60–69  | D | Needs Work |
| 0–59   | F | Poor |
