const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const adapterSource = fs.readFileSync(path.join(root, 'lib/resumeTemplateAdapter.js'), 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(`${adapterSource}\nglobalThis.adapter = resumeTemplateAdapter;`, context);
const adapter = context.adapter;

test('creates the fixed personal resume draft and renders editable content into LaTeX', () => {
  const draft = adapter.createBaseDraft();

  assert.equal(draft.headline, 'Machine Learning Engineer');
  assert.deepEqual(
    JSON.parse(JSON.stringify(draft.research)),
    {
      title: 'AI Research Assistant',
      organization: 'UB',
      keywords: ['Linux', 'HPC (Slurm)', 'PyTorch'],
      bullets: [
        'Built reproducible \\textbf{PyTorch} experiment evaluation pipelines for \\textbf{LLM fine-tuning}, model merging, \\& benchmarking across 8 task checkpoints for \\textbf{RoBERTA-base}',
        'Investigated parameter-level techniques combining independently fine-tuned models using \\textbf{graph Laplacian regularization}'
      ]
    }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(draft.experience.map(({ id, roleTitle, company }) => ({ id, roleTitle, company })))),
    [
      { id: 'helixintel-intern', roleTitle: 'Data/ML Engineer Intern', company: 'HelixIntel' },
      { id: 'hsbc-senior-data-scientist', roleTitle: 'Senior Data Scientist - Applied ML & Data Infra', company: 'HSBC' },
      { id: 'hsbc-data-scientist', roleTitle: 'Data Scientist - Applied ML & Data Infra', company: 'HSBC' }
    ]
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(draft.projects.map(({ name, keywords }) => ({ name, keywords })))),
    [
      {
        name: 'SafeBites - Food Safety Intelligence Platform',
        keywords: ['Multi-Agent Systems', 'Python', 'Go', 'Google Agent Development Kit (ADK)']
      },
      {
        name: 'Multilingual Healthcare RAG Chatbot',
        keywords: ['Streamlit', 'LLM Fine-tuning (LoRA)', 'NLP', 'PyTorch']
      },
      {
        name: 'ZipIt - Microservices URL Shortener',
        keywords: ['Go', 'gRPC', 'PostgreSQL', 'Microservices', 'Docker', 'React', 'TypeScript']
      }
    ]
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(draft.technicalSkills)),
    [
      { category: 'Languages', value: 'Python, SQL, Go, C++, JavaScript, TypeScript' },
      { category: 'ML & AI', value: 'PyTorch, Transformers, XGBoost, LoRA, RAG, LLMs, Google ADK, Claude Code,  NLP, LangFuse' },
      { category: 'Data & Cloud', value: 'Apache Spark, Dataproc, Dataflow, BigQuery, Dask, PostgreSQL, Redis, AWS, GCP, Query Optimization' },
      { category: 'Infra & MLOps', value: 'FastAPI, Docker, Kubernetes, MLflow, DVC, Slurm, Prometheus, Vertex AI, Observability Infrastructure' }
    ]
  );

  draft.headline = 'ML & AI_Engineer';
  draft.experience[0].company = 'HelixIntel & Co.';
  draft.projects[0].keywords = ['Go', 'R&D_1'];
  draft.technicalSkills[0] = { category: 'Languages & Tools', value: 'C++, R&D_1' };

  const latex = adapter.renderLatex(draft);

  assert.match(latex, /ML \\& AI\\_Engineer/);
  assert.match(latex, /Data\/ML Engineer Intern, HelixIntel \\& Co\./);
  assert.match(latex, /Go, R\\&D\\_1/);
  assert.ok(latex.includes('\\textbf{Languages \\& Tools}: C++, R\\&D\\_1'));
  assert.match(latex, /Built reproducible \\textbf\{PyTorch\} experiment evaluation pipelines/);
  assert.match(latex, /\\textbf\{AI Research Assistant, UB\} \$\|\$ \\emph\{Linux, HPC \(Slurm\), PyTorch\}\}\{September 2025 -- Present\}/);
  assert.match(latex, /University at Buffalo, SUNY/);
  assert.match(latex, /Master of Science in Computer Science \\& Engineering; \\textbf\{GPA: \$\\mathbf\{4\.0\/4\.0\}\$\}/);
  assert.match(latex, /\\textbf\{ZipIt - Microservices URL Shortener\}/);
});
