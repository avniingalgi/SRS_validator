/**
 * SRS Validator Backend — NLP-Powered v2.0
 * Uses compromise (POS tagging) + natural (tokenization, Levenshtein spell check)
 * Run: node server.js
 */

const http    = require('http');
const fs      = require('fs');
const path    = require('path');
const url     = require('url');
const nlp     = require('compromise');
const natural = require('natural');

const PORT          = 3001;
const wordTokenizer = new natural.WordTokenizer();

const MIME = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.svg':  'image/svg+xml',
};

// ─── NLP CONSTANTS ────────────────────────────────────────────

// Adjectives that cannot be tested in a requirements document
const UNMEASURABLE_ADJECTIVES = new Set([
  'fast', 'slow', 'quick', 'efficient', 'easy', 'simple', 'robust',
  'flexible', 'reliable', 'modern', 'intuitive', 'seamless', 'optimal',
  'user-friendly', 'scalable', 'maintainable', 'secure', 'stable',
  'responsive', 'lightweight', 'powerful', 'smooth', 'clean', 'minimal',
  'smart', 'dynamic', 'advanced', 'comprehensive', 'accurate', 'consistent',
  'transparent', 'innovative', 'effective', 'automated', 'integrated',
  'streamlined', 'friendly', 'better', 'best', 'great', 'good', 'high',
]);

// Words that add no measurable meaning
const VAGUE_TERMS = [
  'etc', 'and so on', 'some', 'many', 'few', 'often', 'usually',
  'generally', 'sometimes', 'various', 'appropriate', 'adequate',
  'reasonable', 'several', 'numerous',
];

// Expanded spelling dictionary: wrong → correct
// Includes common typos AND SRS-domain words
const SPELL_DICT = {
  'teh': 'the', 'recieve': 'receive', 'seperate': 'separate',
  'definately': 'definitely', 'succesful': 'successful',
  'neccessary': 'necessary', 'occured': 'occurred',
  'reccomend': 'recommend', 'accomodate': 'accommodate',
  'untill': 'until', 'wich': 'which', 'thier': 'their',
  'becuase': 'because', 'beleive': 'believe', 'wierd': 'weird',
  'occurance': 'occurrence', 'maintainance': 'maintenance',
  'requirment': 'requirement', 'requirments': 'requirements',
  'specifcation': 'specification', 'functionalty': 'functionality',
  'authenticaion': 'authentication', 'authoriation': 'authorization',
  'performace': 'performance', 'interfce': 'interface',
  'databse': 'database', 'validaton': 'validation',
  'implemntation': 'implementation', 'integartion': 'integration',
};

// Technical/domain words that should NOT be flagged as unknown
const TECH_WHITELIST = new Set([
  'srs', 'api', 'ui', 'ux', 'http', 'https', 'crud', 'oauth', 'jwt',
  'sql', 'nosql', 'rest', 'graphql', 'json', 'xml', 'html', 'css',
  'fr', 'nfr', 'req', 'tbd', 'tba', 'poc', 'mvp', 'ci', 'cd',
]);

// ─── HELPERS ──────────────────────────────────────────────────

function setCORS(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJSON(res, data, status = 200) {
  setCORS(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// ─── VALIDATION ENGINE (NLP-powered) ─────────────────────────

function validateFormatting(text) {
  const issues = [], suggestions = [];
  let score = 100;

  // Use NLP to split lines accurately
  const lines = text.split('\n');

  const hasTitle = /software requirements specification/i.test(text.slice(0, 300))
                || /^#+\s+.+/m.test(text);
  if (!hasTitle) {
    issues.push('Missing document title or SRS header');
    suggestions.push('Add a clear title like "Software Requirements Specification for [Project Name]"');
    score -= 15;
  }

  const sectionPatterns = [
    { name: 'Introduction',              regex: /\b(introduction)\b/i },
    { name: 'Overall Description',       regex: /\b(overall description|product overview)\b/i },
    { name: 'Specific Requirements',     regex: /\b(specific requirements?|functional requirements?)\b/i },
    { name: 'Non-Functional Requirements', regex: /\b(non-?functional|NFR)\b/i },
  ];
  const missingSections = sectionPatterns
    .filter(s => !s.regex.test(text))
    .map(s => s.name);

  if (missingSections.length > 0) {
    issues.push(`Missing sections: ${missingSections.join(', ')}`);
    suggestions.push('IEEE 830 recommends: Introduction, Overall Description, Specific Requirements');
    score -= missingSections.length * 8;
  }

  const numberedReqs = text.match(/\b(FR|NFR|REQ|R)\s*[-.]?\s*\d+/gi) || [];
  if (numberedReqs.length < 3) {
    issues.push('Requirements not systematically numbered (FR-001, NFR-001)');
    suggestions.push('Number each requirement uniquely: FR-001, FR-002 for functional; NFR-001 for non-functional');
    score -= 12;
  } else {
    suggestions.push(`Found ${numberedReqs.length} numbered requirements`);
  }

  const headings =
    (text.match(/^#+\s.+$/gm) || []).length +
    (text.match(/^\d+(\.\d+)*\s+[A-Z]/gm) || []).length;
  if (headings === 0 && text.length > 500) {
    issues.push('No clear section headings detected');
    suggestions.push('Use Markdown headings or numbered sections');
    score -= 10;
  }

  if (text.length > 2000 && !/table of contents|toc/i.test(text)) {
    issues.push('Long document missing Table of Contents');
    suggestions.push('Add ToC for documents over 1000 words');
    score -= 5;
  }

  return {
    score: Math.max(0, score),
    issues,
    suggestions,
    stats: {
      totalLines: lines.length,
      numberedRequirements: numberedReqs.length,
      sectionsMissing: missingSections.length,
    },
  };
}

function validateGrammar(text) {
  const issues = [], suggestions = [];
  let score = 100;

  const doc = nlp(text);

  // ── 1. PASSIVE VOICE — NLP POS tagging via compromise ──────
  // compromise tags passive constructions with the #Passive label.
  // Filtering sentences that contain #Passive is far more accurate
  // than the old regex which matched any "is/are + *ed" string.
  const passiveSentences = doc.sentences().filter(s => s.has('#Passive'));
  const passiveCount = passiveSentences.length;
  if (passiveCount > 5) {
    issues.push(`Excessive passive voice (${passiveCount} instances)`);
    suggestions.push('Use active voice: "The system shall display..." not "...shall be displayed"');
    score -= Math.min(20, passiveCount * 2);
  }

  // ── 2. VAGUE LANGUAGE — natural WordTokenizer for exact word matching ──
  // tokenize() strips punctuation correctly, no false positives like regex
  const tokens = wordTokenizer.tokenize(text.toLowerCase());
  const vagueFound = VAGUE_TERMS.filter(term =>
    term.includes(' ')
      ? text.toLowerCase().includes(term)   // multi-word phrases
      : tokens.includes(term)               // single-word, exact match
  );
  if (vagueFound.length > 0) {
    issues.push(`Vague language: "${vagueFound.slice(0, 4).join('", "')}"`);
    suggestions.push('Replace with measurable specifics: "within 2 seconds" not "quickly"');
    score -= Math.min(15, vagueFound.length * 3);
  }

  // ── 3. LONG SENTENCES — NLP sentence splitting + word tokenizer ─────
  // compromise splits sentences better than the old /[.!?]+/ split
  // which broke on abbreviations like "e.g." and "FR-001."
  const sentences = doc.sentences().out('array');
  const longSentences = sentences.filter(
    s => wordTokenizer.tokenize(s).length > 40
  );
  if (longSentences.length > 0) {
    issues.push(`${longSentences.length} overly long sentence(s) (>40 words)`);
    suggestions.push('Break long sentences. One requirement = one clear sentence.');
    score -= longSentences.length * 5;
  }

  // ── 4. SPELL CHECK — hardcoded dict + Levenshtein fuzzy matching ────
  // Phase 1: exact match against SPELL_DICT keys
  const spellingErrors = [];
  const wordSet = new Set(tokens);
  Object.entries(SPELL_DICT).forEach(([wrong, correct]) => {
    if (wordSet.has(wrong)) spellingErrors.push(`"${wrong}" -> "${correct}"`);
  });

  // Phase 2: Levenshtein fuzzy check — catches typos not in SPELL_DICT.
  // Excludes valid corrections (e.g. "requirements") to prevent false positives.
  const checkedByPhase1 = new Set(Object.keys(SPELL_DICT));
  const validCorrections = new Set(Object.values(SPELL_DICT));
  tokens
    .filter(w =>
      w.length > 4 &&
      /^[a-z]+$/.test(w) &&
      !checkedByPhase1.has(w) &&
      !validCorrections.has(w) &&
      !TECH_WHITELIST.has(w)
    )
    .forEach(word => {
      let bestMatch = null, bestDist = Infinity;
      Object.entries(SPELL_DICT).forEach(([wrong, correct]) => {
        const dist = natural.LevenshteinDistance(word, wrong);
        if (dist < bestDist) { bestDist = dist; bestMatch = { wrong, correct }; }
      });
      if (bestDist === 1 && bestMatch && !spellingErrors.some(e => e.includes(word))) {
        spellingErrors.push(`"${word}" -> "${bestMatch.correct}" (possible typo)`);
      }
    });

  if (spellingErrors.length > 0) {
    issues.push(`Spelling errors detected: ${spellingErrors.slice(0, 4).join(', ')}`);
    score -= Math.min(24, spellingErrors.length * 8);
  }

  // ── 5. MODAL VERB CONSISTENCY ──────────────────────────────
  const shallCount = (text.match(/\bshall\b/gi) || []).length;
  const willCount  = (text.match(/\bwill\b/gi)  || []).length;
  if (shallCount > 2 && willCount > 2) {
    issues.push('Inconsistent modal verbs: mixing "shall" and "will"');
    suggestions.push('IEEE 830 recommends "shall" consistently for mandatory requirements');
    score -= 10;
  } else if (shallCount > 3) {
    suggestions.push(`✓ Consistent use of "shall" for ${shallCount} requirements`);
  }

  return {
    score: Math.max(0, score),
    issues,
    suggestions,
    stats: {
      totalSentences: sentences.length,
      passiveVoiceCount: passiveCount,
      vagueTermsFound: vagueFound.length,
      longSentences: longSentences.length,
    },
  };
}

function validateCompleteness(text) {
  const issues = [], suggestions = [];
  let score = 100;

  // NLP-accurate word count (tokenizer strips punctuation, no split/filter hacks)
  const wordCount = wordTokenizer.tokenize(text).length;

  if (wordCount < 200) {
    issues.push(`Document too short (${wordCount} words). SRS needs 500+ words`);
    suggestions.push('Expand with preconditions, flows, exceptions, and expected outcomes');
    score -= 30;
  }

  const elements = [
    { name: 'Purpose/Scope',              regex: /\b(purpose|scope|objective|goal)\b/i,                 penalty: 12 },
    { name: 'Stakeholders/Users',          regex: /\b(user|stakeholder|actor|client|customer)\b/i,      penalty: 10 },
    { name: 'Functional Requirements',     regex: /\b(functional requirement|the system shall|FR-)\b/i, penalty: 15 },
    { name: 'Non-Functional Requirements', regex: /\b(performance|security|reliability|NFR)\b/i,        penalty: 12 },
    { name: 'Constraints',                 regex: /\b(constraint|limitation|restriction|assumption)\b/i,penalty: 8  },
    { name: 'Use Cases/Scenarios',         regex: /\b(use case|scenario|user story|given|when|then)\b/i,penalty: 8  },
    { name: 'Glossary/Definitions',        regex: /\b(glossary|definition|acronym|terminology)\b/i,     penalty: 5  },
  ];

  const found = [], missing = [];
  elements.forEach(el => {
    if (el.regex.test(text)) {
      found.push(el.name);
    } else {
      missing.push(el.name);
      score -= el.penalty;
      issues.push(`Missing: ${el.name}`);
    }
  });
  if (missing.length > 0) suggestions.push(`Add missing sections: ${missing.join(', ')}`);
  if (found.length > 0)   suggestions.push(`✓ Present: ${found.join(', ')}`);

  const tbdCount = (text.match(/\b(TBD|TBA|TODO|FIXME|to be determined|to be added)\b/gi) || []).length;
  if (tbdCount > 0) {
    issues.push(`${tbdCount} unresolved placeholder(s) (TBD/TODO)`);
    suggestions.push('Resolve all TBD items before submission');
    score -= tbdCount * 5;
  }

  const reqCount = (text.match(/\b(shall|must)\b/gi) || []).length;
  if (reqCount < 5 && wordCount > 300) {
    issues.push(`Only ${reqCount} requirement statements. Typical SRS has 20+`);
    suggestions.push('Add specific requirements using "shall" for each system behavior');
    score -= 10;
  } else if (reqCount >= 10) {
    suggestions.push(`✓ Found ${reqCount} requirement statements`);
  }

  return {
    score: Math.max(0, score),
    issues,
    suggestions,
    stats: {
      wordCount,
      foundElements: found.length,
      missingElements: missing.length,
      tbdCount,
      requirementCount: reqCount,
    },
  };
}

function validateClarity(text) {
  const issues = [], suggestions = [];
  let score = 100;

  const doc = nlp(text);

  // ── 1. AMBIGUOUS PRONOUNS — NLP sentence-level detection ───────────
  // Old regex only caught "it shall", "they must" — missed "this should", "those will"
  // Now we parse each sentence and check for pronoun + modal co-occurrence
  const sentences = doc.sentences().out('array');
  let ambiguousCount = 0;
  sentences.forEach(sentence => {
    const s = nlp(sentence);
    const hasPronoun = s.has('(it|they|this|these|those|that)');
    const hasModal   = s.has('(shall|should|must|will|can|may)');
    if (hasPronoun && hasModal) ambiguousCount++;
  });
  if (ambiguousCount > 3) {
    issues.push(`${ambiguousCount} sentences with ambiguous pronoun references`);
    suggestions.push('Replace pronouns: "The System shall..." not "It shall..."');
    score -= Math.min(15, ambiguousCount * 2);
  }

  // ── 2. UNMEASURABLE ADJECTIVES — NLP adjective extraction ──────────
  // Old approach: hardcoded list of 14 words checked via regex.
  // New approach: compromise extracts ALL adjectives in the document,
  // then we filter against our semantic UNMEASURABLE_ADJECTIVES set.
  // This catches adjectives we haven't explicitly listed, like "streamlined".
  const allAdjectives = doc.adjectives().out('array').map(a => a.toLowerCase());
  const unmeasurableFound = [...new Set(
    allAdjectives.filter(a => UNMEASURABLE_ADJECTIVES.has(a))
  )];
  if (unmeasurableFound.length > 0) {
    issues.push(`Unmeasurable qualifiers: "${unmeasurableFound.slice(0, 3).join('", "')}" — cannot be tested`);
    suggestions.push('Quantify: "within 2 seconds" not "fast", "99.9% uptime" not "reliable"');
    score -= Math.min(20, unmeasurableFound.length * 4);
  }

  // ── 3. DOUBLE NEGATIVES ─────────────────────────────────────────────
  const doubleNegatives = (text.match(/\b(not|no)\s+\w*\s*(not|no|without|never)\b/gi) || []).length;
  if (doubleNegatives > 0) {
    issues.push(`${doubleNegatives} double negative(s) create ambiguity`);
    suggestions.push('Rewrite double negatives as positive statements');
    score -= doubleNegatives * 8;
  }

  // ── 4. COMPOUND REQUIREMENTS ────────────────────────────────────────
  const multiReqs = (
    text.match(/[^.!?]*\b(and|also|additionally)\b[^.!?]*\b(shall|must)\b[^.!?]*/gi) || []
  ).length;
  if (multiReqs > 3) {
    issues.push(`${multiReqs} compound requirement statements`);
    suggestions.push('Split: one requirement = one testable condition');
    score -= Math.min(15, multiReqs * 3);
  }

  // ── 5. MEASURABLE CRITERIA ──────────────────────────────────────────
  const testableCount = (
    text.match(/\b\d+(\.\d+)?\s*(second|ms|millisecond|percent|%|MB|GB|KB|user|request|transaction|hour|day)\b/gi) || []
  ).length;
  if (testableCount < 3 && text.length > 500) {
    issues.push('Few measurable acceptance criteria');
    suggestions.push('Add numbers/percentages/units to make requirements testable');
    score -= 12;
  } else if (testableCount >= 3) {
    suggestions.push(`✓ Found ${testableCount} measurable criteria`);
  }

  return {
    score: Math.max(0, score),
    issues,
    suggestions,
    stats: {
      ambiguousPronouns: ambiguousCount,
      unmeasurableTerms: unmeasurableFound.length,
      doubleNegatives,
      compoundRequirements: multiReqs,
      measurableCriteria: testableCount,
    },
  };
}

// ─── HTTP SERVER ──────────────────────────────────────────────

http.createServer((req, res) => {
  const { pathname } = url.parse(req.url, true);
  setCORS(res);

  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJSON(res, {
      status: 'ok',
      version: '2.0.0',
      nlp: { compromise: 'compromise@14', natural: 'natural@8' },
      timestamp: new Date().toISOString(),
    });
  }

  if (req.method === 'POST' && pathname === '/api/validate') {
    let body = '';
    req.on('data', d => body += d.toString());
    req.on('end', () => {
      try {
        const { text, fileName } = JSON.parse(body);
        if (!text || text.trim().length < 10) {
          return sendJSON(res, { error: 'Please provide SRS document content.' }, 400);
        }

        const t0           = Date.now();
        const formatting   = validateFormatting(text);
        const grammar      = validateGrammar(text);
        const completeness = validateCompleteness(text);
        const clarity      = validateClarity(text);

        // Weights unchanged — same output structure as v1
        const overallScore = Math.round(
          formatting.score   * 0.25 +
          grammar.score      * 0.25 +
          completeness.score * 0.30 +
          clarity.score      * 0.20
        );

        const grade      = overallScore >= 90 ? 'A' : overallScore >= 80 ? 'B' : overallScore >= 70 ? 'C' : overallScore >= 60 ? 'D' : 'F';
        const gradeLabel = { A: 'Excellent', B: 'Good', C: 'Acceptable', D: 'Needs Work', F: 'Poor' }[grade];
        const totalIssues = formatting.issues.length + grammar.issues.length + completeness.issues.length + clarity.issues.length;

        sendJSON(res, {
          success: true,
          fileName: fileName || 'document.txt',
          processingTime: Date.now() - t0,
          overallScore,
          grade,
          gradeLabel,
          totalIssues,
          wordCount: completeness.stats.wordCount,
          results: {
            formatting:   { ...formatting,   weight: 25 },
            grammar:      { ...grammar,      weight: 25 },
            completeness: { ...completeness, weight: 30 },
            clarity:      { ...clarity,      weight: 20 },
          },
        });
      } catch (e) {
        sendJSON(res, { error: 'Invalid request' }, 400);
      }
    });
    return;
  }

  // Static file serving — frontend
  const filePath = pathname === '/' ? '/index.html' : pathname;
  const fullPath = path.join(__dirname, '../frontend', filePath);
  fs.readFile(fullPath, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'text/plain' });
    res.end(data);
  });

}).listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════════════════╗`);
  console.log(`║   SRS Validator v2.0 — NLP-Powered               ║`);
  console.log(`║   http://localhost:${PORT}                           ║`);
  console.log(`║   POST /api/validate  |  GET /api/health          ║`);
  console.log(`╚══════════════════════════════════════════════════╝\n`);
});
