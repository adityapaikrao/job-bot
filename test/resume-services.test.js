const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function loadBrowserScript(relativePath, globals = {}) {
  const context = vm.createContext(globals);
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  vm.runInContext(source, context, { filename: relativePath });
  return context;
}

function toPlain(value) {
  return JSON.parse(JSON.stringify(value));
}

function createBaseDraft() {
  return {
    headline: 'Machine Learning Engineer',
    research: {
      title: 'AI Research Assistant',
      organization: 'UB',
      keywords: ['PyTorch'],
      bullets: ['Research bullet']
    },
    experience: [
      {
        id: 'helixintel-intern',
        roleTitle: 'Data/ML Engineer Intern',
        company: 'HelixIntel',
        bullets: ['Built a CRM enrichment pipeline', 'Reduced manual review time']
      },
      {
        id: 'other-role',
        roleTitle: 'Software Engineer',
        company: 'Other Co',
        bullets: ['Shipped an internal tool']
      }
    ],
    projects: [{ name: 'SafeBites', keywords: ['Go'], bullets: ['Project bullet'] }],
    technicalSkills: [{ category: 'Languages', value: 'Python, Go' }]
  };
}

test('buildResumeTailoringPrompt limits AI changes to factual work-experience bullet rewrites', () => {
  const { buildResumeTailoringPrompt } = loadBrowserScript('lib/resumeTailoringService.js');
  const { systemPrompt, userPrompt } = buildResumeTailoringPrompt(createBaseDraft(), {
    jobTitle: 'ML Engineer',
    company: 'Example Corp',
    description: 'Build reliable Python services for machine learning workflows.'
  });

  assert.match(systemPrompt, /work-experience bullets only/i);
  assert.match(systemPrompt, /do not fabricate facts/i);
  assert.match(systemPrompt, /do not modify research, projects, skills, titles, companies, dates, locations/i);
  assert.match(systemPrompt, /one or two .*\\textbf\{\}/i);
  assert.match(systemPrompt, /keep latex-sensitive characters escaped/i);
  assert.match(userPrompt, /ML Engineer/);
  assert.match(userPrompt, /Example Corp/);
  assert.match(userPrompt, /Build reliable Python services/);
  assert.match(userPrompt, /helixintel-intern/);
  assert.match(userPrompt, /Built a CRM enrichment pipeline/);
});

test('generateTailoredResume parses plain and fenced JSON from the selected AI provider', async () => {
  const calls = [];
  const responses = [
    '{"experience":[{"id":"helixintel-intern","bullets":["Plain JSON"]}]}',
    '```json\n{"experience":[{"id":"helixintel-intern","bullets":["Fenced JSON"]}]}\n```'
  ];
  const { generateTailoredResume } = loadBrowserScript('lib/resumeTailoringService.js', {
    AI_PROVIDERS: {
      demo: {
        async generate(...args) {
          calls.push(args);
          return responses.shift();
        }
      }
    }
  });

  assert.deepEqual(toPlain(await generateTailoredResume('demo', 'key', 'model', 'system', 'user')), {
    experience: [{ id: 'helixintel-intern', bullets: ['Plain JSON'] }]
  });
  assert.deepEqual(toPlain(await generateTailoredResume('demo', 'key', 'model', 'system', 'user')), {
    experience: [{ id: 'helixintel-intern', bullets: ['Fenced JSON'] }]
  });
  assert.deepEqual(calls, [
    ['key', 'model', 'system', 'user'],
    ['key', 'model', 'system', 'user']
  ]);
});

test('mergeTailoredExperience replaces only matching work bullet arrays without mutating the base draft', () => {
  const { mergeTailoredExperience } = loadBrowserScript('lib/resumeTailoringService.js');
  const baseDraft = createBaseDraft();
  const merged = mergeTailoredExperience(baseDraft, {
    experience: [
      {
        id: 'helixintel-intern',
        bullets: ['Tailored \\textbf{Python} bullet', 'Tailored review-time bullet']
      },
      { id: 'other-role', bullets: ['Tailored internal-tool bullet'] }
    ]
  });

  assert.deepEqual(toPlain(merged), {
    ...baseDraft,
    experience: [
      {
        ...baseDraft.experience[0],
        bullets: ['Tailored \\textbf{Python} bullet', 'Tailored review-time bullet']
      },
      {
        ...baseDraft.experience[1],
        bullets: ['Tailored internal-tool bullet']
      }
    ]
  });
  assert.deepEqual(baseDraft.experience[0].bullets, [
    'Built a CRM enrichment pipeline',
    'Reduced manual review time'
  ]);
});

test('mergeTailoredExperience rejects malformed AI response shapes', () => {
  const { mergeTailoredExperience } = loadBrowserScript('lib/resumeTailoringService.js');
  const baseDraft = createBaseDraft();

  assert.throws(() => mergeTailoredExperience(baseDraft, {}), /experience/i);
  assert.throws(() => mergeTailoredExperience(baseDraft, { experience: [{}] }), /experience/i);
  assert.throws(
    () => mergeTailoredExperience(baseDraft, { experience: [], research: { bullets: ['Changed'] } }),
    /experience/i
  );
  assert.throws(
    () => mergeTailoredExperience(baseDraft, {
      experience: [{ id: 'helixintel-intern', bullets: ['Valid', 42] }]
    }),
    /experience/i
  );
});

test('mergeTailoredExperience rejects missing, unknown, duplicate, and resized work entries', () => {
  const { mergeTailoredExperience } = loadBrowserScript('lib/resumeTailoringService.js');
  const baseDraft = createBaseDraft();

  assert.throws(
    () => mergeTailoredExperience(baseDraft, {
      experience: [
        { id: 'helixintel-intern', bullets: ['One', 'Two'] }
      ]
    }),
    /experience/i
  );
  assert.throws(
    () => mergeTailoredExperience(baseDraft, {
      experience: [
        { id: 'helixintel-intern', bullets: ['One', 'Two'] },
        { id: 'unknown-role', bullets: ['Three'] }
      ]
    }),
    /experience/i
  );
  assert.throws(
    () => mergeTailoredExperience(baseDraft, {
      experience: [
        { id: 'helixintel-intern', bullets: ['One', 'Two'] },
        { id: 'helixintel-intern', bullets: ['Three', 'Four'] }
      ]
    }),
    /experience/i
  );
  assert.throws(
    () => mergeTailoredExperience(baseDraft, {
      experience: [
        { id: 'helixintel-intern', bullets: ['One'] },
        { id: 'other-role', bullets: ['Two'] }
      ]
    }),
    /experience/i
  );
});

test('workflow draft store restores the same job and resets a different job', () => {
  const {
    createJobKey,
    createEmptyWorkflowDrafts,
    loadWorkflowDrafts
  } = loadBrowserScript('lib/workflowDraftStore.js');
  const jd = {
    sourceUrl: 'https://jobs.example.com/123',
    company: 'Example Corp',
    jobTitle: 'ML Engineer'
  };
  const storedWorkflowDrafts = {
    jobKey: createJobKey(jd),
    coverLetter: { data: { role: 'ML Engineer' }, editedText: 'Draft cover letter' },
    resume: { draft: { headline: 'Tailored headline' } }
  };

  assert.equal(createJobKey({ ...jd }), createJobKey(jd));
  const keyedJD = { ...jd, jobKey: createJobKey(jd) };
  assert.equal(createJobKey({ ...keyedJD, jobTitle: 'Platform Engineer' }), createJobKey(keyedJD));
  assert.notEqual(createJobKey({ ...jd, jobTitle: 'Platform Engineer' }), createJobKey(jd));
  assert.notEqual(createJobKey({ ...jd, sourceUrl: 'https://jobs.example.com/456' }), createJobKey(jd));
  assert.notEqual(
    createJobKey({ company: 'Example Corp', jobTitle: 'Platform Engineer' }),
    createJobKey({ company: 'Example Corp', jobTitle: 'ML Engineer' })
  );
  assert.equal(loadWorkflowDrafts(jd, storedWorkflowDrafts), storedWorkflowDrafts);
  assert.deepEqual(toPlain(loadWorkflowDrafts({ ...jd, sourceUrl: 'https://jobs.example.com/456' }, storedWorkflowDrafts)), {
    jobKey: createJobKey({ ...jd, sourceUrl: 'https://jobs.example.com/456' }),
    coverLetter: { data: {}, editedText: '' },
    resume: { draft: null }
  });
  assert.deepEqual(toPlain(createEmptyWorkflowDrafts(jd)), {
    jobKey: createJobKey(jd),
    coverLetter: { data: {}, editedText: '' },
    resume: { draft: null }
  });
});

test('compileLatexToPdf posts multipart LaTeX source to TeXLive.net and returns a PDF blob', async () => {
  const pdfBlob = new Blob(['pdf bytes'], { type: 'application/pdf' });
  let request;
  const { compileLatexToPdf } = loadBrowserScript('lib/latexCompiler.js', {
    Blob,
    FormData,
    fetch: async (url, options) => {
      request = { url, options };
      return {
        ok: true,
        headers: { get: () => 'application/pdf' },
        blob: async () => pdfBlob
      };
    }
  });

  const result = await compileLatexToPdf('\\documentclass{article}');

  assert.equal(result, pdfBlob);
  assert.equal(request.url, 'https://texlive.net/cgi-bin/latexcgi');
  assert.equal(request.options.method, 'POST');
  assert.ok(request.options.body instanceof FormData);
  assert.deepEqual(Array.from(request.options.body.entries()), [
    ['filename[]', 'document.tex'],
    ['filecontents[]', '\\documentclass{article}'],
    ['return', 'pdf']
  ]);
});

test('compileLatexToPdf throws useful TeXLive.net compilation errors', async () => {
  const { compileLatexToPdf } = loadBrowserScript('lib/latexCompiler.js', {
    FormData,
    fetch: async () => ({
      ok: false,
      status: 400,
      headers: { get: () => 'text/plain' },
      text: async () => '! Undefined control sequence.'
    })
  });

  await assert.rejects(
    compileLatexToPdf('\\badcommand'),
    /Undefined control sequence/
  );
});
