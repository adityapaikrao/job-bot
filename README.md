# CoverCraft AI

CoverCraft AI is a locally-run Chrome extension that extracts job descriptions from popular job boards and uses AI (Claude, OpenAI, or Gemini) to generate personalized cover letters in a specific, standardized PDF format based on your resume.

## Features

- **Job Description Extraction**: Automatically extracts job titles, companies, and descriptions from LinkedIn, Indeed, Greenhouse, and Lever.
- **Multi-Provider AI**: Supports Anthropic (Claude), OpenAI (GPT-4o), and Google (Gemini) models.
- **Local Privacy**: Your resume data and API keys are stored solely in your local Chrome storage and are only sent directly to the AI provider APIs.
- **PDF Generation**: Automatically generates a professionally formatted PDF tailored specifically to the targeted job and your experience.

---

## 🚀 Installation & Setup

1. **Clone/Download the repository** to your local machine (e.g. `/Users/yourusername/projects/job-bot/`).
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Toggle **Developer mode** ON (switch located in the top right corner).
4. Click **Load unpacked** (top left).
5. Select the `job-bot` directory.
6. The extension icon (✦) will now appear in your browser toolbar. We recommend pinning it for easy access.

---

## ⚙️ Configuration (Options Page)

Before generating your first cover letter, you must configure your resume and API keys.

1. **Open Settings**: Click the extension icon in your toolbar, then click the gear icon `⚙` in the top right corner of the popup.
2. **Your Resume Tab**:
   - Fill in your name, contact information, skills, work experience, education, and (optionally) key projects.
   - **Tip**: Be detailed in your work experience! Include specific technologies, metrics, and outcomes. The AI uses this data to map your experience to job requirements.
   - Click **Save Resume**.
3. **API Keys Tab**:
   - Select your preferred AI provider.
   - Enter the corresponding API Key:
     - **Claude API Key:** Get one from the [Anthropic Console](https://console.anthropic.com/).
     - **OpenAI API Key:** Get one from the [OpenAI Platform](https://platform.openai.com/api-keys).
     - **Gemini API Key:** Get one from Google AI Studio.
   - Click **Save Settings**.

---

## 💡 How to Use

1. **Find a Job**: Navigate to a job listing on LinkedIn, Indeed, Greenhouse, or Lever.
2. **Extract**: Click the CoverCraft AI extension icon and click **Extract**. The job title, company, and description will be populated automatically.
3. **Review**: Ensure the extracted job title and description look correct. You can manually edit the fields if necessary.
4. **Select AI Model**: Choose your preferred AI provider and model from the dropdowns.
5. **Generate**: Click **Generate Cover Letter**.
6. **Download**: Once generation is complete, preview the text in the window. Click **PDF** to download the formatted file, which will be saved automatically as `FirstName_LastName_Company-JobTitle.pdf`.

---

## 🛠 File Structure & Architecture
- `manifest.json`: Defines extension properties and permissions (`activeTab`, `storage`).
- `background/background.js`: Service worker managing state between the content script and popup.
- `content/content.js`: Content script injected into active tabs to run site-specific job description extractors.
- `popup/`: UI and logic for the main extension interface (`popup.html`, `popup.css`, `popup.js`).
- `options/`: UI and logic for configuring the extension (`options.html`, `options.css`, `options.js`).
- `lib/`: Core logic modules:
  - `aiProvider.js`: Unified class for calling Claude, OpenAI, and Gemini APIs.
  - `promptBuilder.js`: System and user prompt construction enforcing strict JSON outputs.
  - `pdfGenerator.js`: Uses `jspdf.umd.min.js` to render the exact template specification into a PDF.

_Note: The necessary PDF generation library (`jspdf.umd.min.js`) is bundled directly in the `lib` folder due to Chrome Extension Content Security Policies preventing remote CDNs._
