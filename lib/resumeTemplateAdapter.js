const resumeTemplateAdapter = (() => {
  const experienceMetadata = {
    'helixintel-intern': {
      dates: 'May 2025 -- August 2025',
      location: 'Buffalo, New York'
    },
    'hsbc-senior-data-scientist': {
      dates: 'January 2023 -- June 2024',
      location: 'Bangalore, India'
    },
    'hsbc-data-scientist': {
      dates: 'June 2021 -- January 2023',
      location: 'Bangalore, India'
    }
  };

  function createBaseDraft() {
    return {
      headline: 'Machine Learning Engineer',
      research: {
        title: 'AI Research Assistant',
        organization: 'UB',
        keywords: ['Linux', 'HPC (Slurm)', 'PyTorch'],
        bullets: [
          'Built reproducible \\textbf{PyTorch} experiment evaluation pipelines for \\textbf{LLM fine-tuning}, model merging, \\& benchmarking across 8 task checkpoints for \\textbf{RoBERTA-base}',
          'Investigated parameter-level techniques combining independently fine-tuned models using \\textbf{graph Laplacian regularization}'
        ]
      },
      experience: [
        {
          id: 'helixintel-intern',
          roleTitle: 'Data/ML Engineer Intern',
          company: 'HelixIntel',
          bullets: [
            'Built \\textbf{LLM-powered} CRM enrichment pipeline using Python \\& \\textbf{Cursor}, increasing lead field completeness to 85\\% for 1k+ records',
            'Integrated \\textbf{ElasticNet/XGBoost} lead-scoring models into Salesforce, enabling prioritization of high-propensity leads using firmographic and engagement features',
            'Optimized \\textbf{PostgreSQL} queries using indexing, partitioning, and materialized views, reducing API latency by 80\\% across 10+ KPIs'
          ]
        },
        {
          id: 'hsbc-senior-data-scientist',
          roleTitle: 'Senior Data Scientist - Applied ML & Data Infra',
          company: 'HSBC',
          bullets: [
            'Implemented structured logging, \\textbf{failure alerts} and \\textbf{observability metrics} for \\textbf{Spark \\& ML} pipelines reducing RCA time by 40\\%',
            'Built \\textbf{semantic search \\& retrieval} platform for ESG field discovery across 6k+ vendor metrics reducing discovery time by 83\\%',
            'Deployed \\textbf{FinBERT sentiment-scoring} pipeline for 200+ investment reports/month, reducing analyst review time by 30\\% through automated batch inference',
            'Deployed an OCR inference pipeline (\\textbf{Python + GCP}) extracting fund factsheet data with layout validation and \\textbf{drift alerts} to catch upstream format changes; saved \\textbf{\\$100k} annually'
          ]
        },
        {
          id: 'hsbc-data-scientist',
          roleTitle: 'Data Scientist - Applied ML & Data Infra',
          company: 'HSBC',
          bullets: [
            'Performed \\textbf{A/B test} analysis on marketing email campaigns, driving \\textbf{\\textasciitilde{}2\\% reduction} in unsubscribes through \\textbf{statistical} insights',
            'Designed data models, \\textbf{SQL pipelines} and \\textbf{Tableau} dashboards supporting ESG risk oversight for \\textbf{\\$20B$+$ AUM} portfolio, improving regulatory reporting accuracy and efficiency',
            'Developed a high-throughput \\textbf{asyncio + Dask} pipeline reducing load times by \\textbf{30\\%}, boosting marketing campaign efficiency'
          ]
        }
      ],
      projects: [
        {
          name: 'SafeBites - Food Safety Intelligence Platform',
          keywords: ['Multi-Agent Systems', 'Python', 'Go', 'Google Agent Development Kit (ADK)'],
          bullets: [
            'Architected a \\textbf{Multi-Agent} system using \\textbf{Google ADK} to autonomously evaluate dietary safety from product images',
            'Deployed \\textbf{18 REST API endpoints} using \\textbf{Go \\& PostgreSQL} backend with \\textbf{LangFuse} for AI Agent tracing \\& observability',
            'Engineered \\textbf{sequential agent orchestration} loop combining OCR, real-time ingredient search, and risk scoring/validation steps to revise unsafe recommendations'
          ]
        },
        {
          name: 'Multilingual Healthcare RAG Chatbot',
          keywords: ['Streamlit', 'LLM Fine-tuning (LoRA)', 'NLP', 'PyTorch'],
          bullets: [
            'Implemented an inference pipeline with NLLB-200 for \\textbf{translation} and user profile-aware prompting for personalized responses',
            '\\textbf{LoRA} fine-tuned BloomZ1b7 on 500+ synthetic medical dialogues, achieving \\textbf{82.85\\%} BERTScore-F1 across English \\& Spanish',
            'Engineered a \\textbf{RAG} system using \\textbf{Matryoshka embeddings} and \\textbf{FAISS (vector DB)}, boosting retrieval relevance by \\textasciitilde{}15\\%'
          ]
        },
        {
          name: 'ZipIt - Microservices URL Shortener',
          keywords: ['Go', 'gRPC', 'PostgreSQL', 'Microservices', 'Docker', 'React', 'TypeScript'],
          bullets: [
            'Built a \\textbf{production URL shortener} (\\textbf{Go, gRPC}, \\textbf{PostgreSQL}), with REST API Gateway achieving \\textbf{\\textasciitilde{}100ms} response latency',
            'Implemented secure, scalable backend services with \\textbf{layered error handling}, \\textbf{graceful shutdowns}, and \\textbf{CI/CD} with \\textbf{multi-stage builds} for optimized \\textbf{Docker} images'
          ]
        }
      ],
      technicalSkills: [
        { category: 'Languages', value: 'Python, SQL, Go, C++, JavaScript, TypeScript' },
        { category: 'ML & AI', value: 'PyTorch, Transformers, XGBoost, LoRA, RAG, LLMs, Google ADK, Claude Code,  NLP, LangFuse' },
        { category: 'Data & Cloud', value: 'Apache Spark, Dataproc, Dataflow, BigQuery, Dask, PostgreSQL, Redis, AWS, GCP, Query Optimization' },
        { category: 'Infra & MLOps', value: 'FastAPI, Docker, Kubernetes, MLflow, DVC, Slurm, Prometheus, Vertex AI, Observability Infrastructure' }
      ]
    };
  }

  function escapeLatex(value) {
    const replacements = {
      '\\': '\\textbackslash{}',
      '{': '\\{',
      '}': '\\}',
      '$': '\\$',
      '&': '\\&',
      '#': '\\#',
      '_': '\\_',
      '%': '\\%',
      '~': '\\textasciitilde{}',
      '^': '\\textasciicircum{}'
    };

    return String(value).replace(/[\\{}$&#_%~^]/g, character => replacements[character]);
  }

  function renderItems(bullets) {
    return bullets.map(bullet => `        \\resumeItem{${bullet}}`).join('\n');
  }

  function renderExperience(experience) {
    return experience.map(entry => {
      const metadata = experienceMetadata[entry.id];
      return `  \\resumeSubHeadingListStart
    \\resumeSubheading
      {${escapeLatex(entry.roleTitle)}, ${escapeLatex(entry.company)}}{${metadata.dates}}
      {${metadata.location}}{}
      \\resumeItemListStart
${renderItems(entry.bullets)}
      \\resumeItemListEnd
  \\resumeSubHeadingListEnd`;
    }).join('\n  \\vspace{-10pt}\n');
  }

  function renderProjects(projects) {
    return projects.map(project => `    \\resumeProjectHeading
      {\\textbf{${escapeLatex(project.name)}} $|$ \\emph{${escapeLatex(project.keywords.join(', '))}}}{}
      \\resumeItemListStart
${renderItems(project.bullets)}
      \\resumeItemListEnd`).join('\n\\vspace{-12pt}\n');
  }

  function renderTechnicalSkills(technicalSkills) {
    return technicalSkills
      .map(skill => `    \\textbf{${escapeLatex(skill.category)}}: ${escapeLatex(skill.value)}`)
      .join(' \\\\\n');
  }

  function renderLatex(draft) {
    return `%-------------------------
% Resume in Latex
% Author : Jake Gutierrez
% Based off of: https://github.com/sb2nov/resume
% License : MIT
%------------------------

\\documentclass[letterpaper,10.4pt]{article}
\\usepackage[letterpaper, margin=1in]{geometry}
\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\setlist[itemize,1]{leftmargin=0.15in}
\\setlist[itemize,2]{leftmargin=0.15in}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}
\\usepackage{fontawesome5}
\\usepackage{multicol}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}
\\usepackage[normalem]{ulem}
\\setlength{\\multicolsep}{-3.0pt}
\\setlength{\\columnsep}{-5pt}
\\input{glyphtounicode}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

\\addtolength{\\oddsidemargin}{-0.6in}
\\addtolength{\\evensidemargin}{-0.6in}
\\addtolength{\\textwidth}{1.19in}
\\addtolength{\\topmargin}{-.7in}
\\addtolength{\\textheight}{1.4in}

\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

\\titleformat{\\section}{
  \\vspace{-4pt}\\scshape\\raggedright\\large\\bfseries
}{}{0em}{}[\\color{black}\\titlerule \\vspace{-5pt}]

\\pdfgentounicode=1

\\newcommand{\\resumeItem}[1]{
  \\item\\small{
    {#1 \\vspace{-2pt}}
  }
}

\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-2pt}\\item
    \\begin{tabular*}{1.0\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & \\textbf{\\small #2} \\\\
      \\textit{\\small#3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeProjectHeading}[2]{
    \\item
    \\begin{tabular*}{1.001\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\small#1 & \\textbf{\\small #2}\\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\renewcommand\\labelitemi{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}
\\renewcommand\\labelitemii{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}

\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.0in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}

\\begin{center}
\\vspace{-6pt}
    {\\Huge \\scshape Aditya Paikrao} \\\\ \\vspace{1pt}

    ${escapeLatex(draft.headline)} \\\\
    \\vspace{2pt}
     \\small \\uline{716-617-0908} \\textbar{}
    \\href{mailto:paikrao.aditya@gmail.com}{\\uline{paikrao.aditya@gmail.com}} \\textbar{}
    \\href{https://www.linkedin.com/in/aditya-paikrao/}{\\uline{linkedin.com/in/aditya-paikrao}} \\textbar{}
    \\href{https://github.com/adityapaikrao}{\\uline{github.com/adityapaikrao}}
\\end{center}

\\vspace{-14pt}
\\section{Education}
  \\resumeSubHeadingListStart
  \\resumeSubheading
      {University at Buffalo, SUNY}{}
      {Master of Science in Computer Science \\& Engineering; \\textbf{GPA: $\\mathbf{4.0/4.0}$}}{Buffalo, New York}
    \\resumeSubheading
      {Indian Institute of Technology (IIT) Kanpur}{}
      {Bachelor of Technology in Electrical Engineering}{Kanpur, India}
  \\resumeSubHeadingListEnd

\\vspace{-12pt}
    \\section{Research Experience}
        \\vspace{-5pt}
        \\resumeSubHeadingListStart
    \\resumeProjectHeading
          {\\textbf{${escapeLatex(draft.research.title)}, ${escapeLatex(draft.research.organization)}} $|$ \\emph{${escapeLatex(draft.research.keywords.join(', '))}}}{September 2025 -- Present}
          \\resumeItemListStart
          \\vspace{1pt}
${renderItems(draft.research.bullets)}
          \\resumeItemListEnd
        \\resumeSubHeadingListEnd
\\vspace{-12pt}

\\section{Work Experience}
${renderExperience(draft.experience)}

\\vspace{-14pt}
\\section{Projects}
    \\vspace{-5pt}
    \\resumeSubHeadingListStart
${renderProjects(draft.projects)}
    \\resumeSubHeadingListEnd

\\section{Technical Skills}
\\begin{itemize}[leftmargin=0.15in, label={}]
  \\item \\small
${renderTechnicalSkills(draft.technicalSkills)}
\\end{itemize}

\\end{document}
`;
  }

  return { createBaseDraft, renderLatex };
})();
