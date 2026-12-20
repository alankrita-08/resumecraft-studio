import { useState } from "react";

const ROLE_PRESETS = [
  "Frontend Engineer",
  "SDE Intern",
  "Java & SQL Engineer",
  "Cloud & DevOps Intern",
];

const SAMPLE_RESUME = `ALANKRITA RATHORE
Mathura, UP, India | alankrita@example.com | linkedin.com/in/example | github.com/example

SUMMARY
Frontend-focused developer experienced in building responsive, accessible web interfaces with HTML5, CSS3, JavaScript, and Bootstrap 4, backed by practical knowledge of Java, OOP, SQL, AWS, and Jenkins CI/CD workflows.

PROJECTS
Event Management System
- Built responsive event discovery, listing, and registration pages using HTML5, CSS3, JavaScript, and Bootstrap 4.
- Implemented client-side form validation, structured layouts, and consistent mobile-to-desktop responsiveness.

Automated Build & Cloud Deployment Pipeline
- Configured Jenkins pipelines for automated build verification and practiced cloud deployment and access concepts on AWS.

SKILLS
Frontend: HTML5, CSS3, JavaScript, Bootstrap 4, Responsive UI, Cross-Browser Compatibility
Programming & Data: Java, Object-Oriented Programming (OOP), SQL
Cloud & DevOps: AWS (EC2, S3, IAM basics), Jenkins, Git, GitHub

EDUCATION
B.Tech in Computer Science — GLA University, Mathura`;

const SECTION_HEADINGS = new Set([
  "SUMMARY",
  "OBJECTIVE",
  "EXPERIENCE",
  "WORK EXPERIENCE",
  "PROJECTS",
  "SKILLS",
  "TECHNICAL SKILLS",
  "EDUCATION",
  "CERTIFICATIONS",
  "ACHIEVEMENTS",
]);

function parseResumeLines(rawText) {
  const lines = (rawText || "").split(/\r?\n/);
  const blocks = [];
  let isFirstNonEmpty = true;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      blocks.push({ type: "spacer" });
      continue;
    }

    if (isFirstNonEmpty) {
      isFirstNonEmpty = false;
      blocks.push({ type: "name", text: line });
      continue;
    }

    const upper = line.replace(/:$/, "").toUpperCase();
    if (SECTION_HEADINGS.has(upper) && line.length <= 36) {
      blocks.push({ type: "heading", text: line.replace(/:$/, "") });
      continue;
    }

    if (/^[-•*]\s+/.test(line)) {
      blocks.push({ type: "bullet", text: line.replace(/^[-•*]\s+/, "") });
      continue;
    }

    blocks.push({ type: "line", text: line });
  }

  return blocks;
}

export default function App() {
  const [targetRole, setTargetRole] = useState("Frontend Engineer");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [result, setResult] = useState(null);

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("http://localhost:5000/api/extract-resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to extract text from file.");
      }

      setResumeText(data.text || "");
      setUploadedFileName(file.name);
      setResult(null);
    } catch (err) {
      setError(err.message || "Could not read uploaded file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    if (!resumeText.trim()) {
      setError("Please paste your resume content or upload a file first.");
      return;
    }

    setLoading(true);
    setError("");
    setCopied(false);

    const combinedRoleContext = jobDescription.trim()
      ? `${targetRole || "Software Role"} | Job Description:\n${jobDescription.trim()}`
      : targetRole || "Software Role";

    try {
      const res = await fetch("http://localhost:5000/api/analyze-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText,
          targetRole: combinedRoleContext,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze resume.");
      }

      setResult({
        atsScore: Math.min(Math.max(Number(data.atsScore) || 0, 0), 100),
        summary: data.summary || "",
        missingKeywords: Array.isArray(data.missingKeywords) ? data.missingKeywords : [],
        improvements: Array.isArray(data.improvements) ? data.improvements : [],
        improvedResumeText: data.improvedResumeText || resumeText,
      });
      setIsEditingDraft(false);
    } catch (err) {
      setError(err.message || "Unable to reach backend service.");
    } finally {
      setLoading(false);
    }
  }

  function handleImprovedChange(val) {
    setResult((prev) => (prev ? { ...prev, improvedResumeText: val } : prev));
  }

  async function handleCopy() {
    if (!result?.improvedResumeText) return;
    await navigator.clipboard.writeText(result.improvedResumeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const score = result?.atsScore ?? 0;
  const scoreTone = score >= 75 ? "good" : score >= 50 ? "mid" : "low";
  const scoreLabel =
    score >= 75 ? "Strong Alignment" : score >= 50 ? "Fair Alignment" : "Needs Work";
  const wordCount = resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0;
  const parsedBlocks = result ? parseResumeLines(result.improvedResumeText) : [];

  return (
    <div className="pro-shell">
      <header className="pro-header no-print">
        <div className="pro-brand">
          <span className="pro-logo">RC</span>
          <div>
            <div className="pro-title">ResumeCraft Pro</div>
            <div className="pro-subtitle">
              ATS Diagnostics • Role &amp; JD Matching • Printable Resume Sheet
            </div>
          </div>
        </div>

        <div className="pro-header-meta">
          <span className="status-dot-wrap">
            <span className="status-dot" />
            <span>Workspace Ready</span>
          </span>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setResumeText(SAMPLE_RESUME);
              setUploadedFileName("");
            }}
          >
            Sample Resume
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setResumeText("");
              setJobDescription("");
              setUploadedFileName("");
              setResult(null);
              setError("");
            }}
          >
            Clear
          </button>
        </div>
      </header>

      <section className="pro-intro no-print">
        <div className="pro-intro-main">
          <h1>Precision ATS evaluation and tailored resume rewriting.</h1>
          <p>
            Upload a PDF, DOCX, or TXT resume, benchmark it against target roles or job
            descriptions, spot keyword gaps, and export a clean single-page PDF.
          </p>
        </div>

        <div className="pro-presets">
          <span className="presets-caption">Target Role Presets</span>
          <div className="presets-row">
            {ROLE_PRESETS.map((role) => (
              <button
                key={role}
                type="button"
                className={`preset-chip ${targetRole === role ? "is-selected" : ""}`}
                onClick={() => setTargetRole(role)}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="pro-grid">
        <form className="pro-card pro-input-col no-print" onSubmit={handleAnalyze}>
          <div className="pro-card-top">
            <div>
              <span className="eyebrow">Input</span>
              <h2>Role, JD &amp; Resume</h2>
            </div>
            <span className="metric-pill">{wordCount} words</span>
          </div>

          <div className="upload-strip">
            <label htmlFor="resumeFile" className="upload-trigger">
              <span>{uploading ? "Extracting text..." : "Upload PDF / DOCX / TXT"}</span>
              <input
                id="resumeFile"
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={handleFileUpload}
                disabled={uploading}
                hidden
              />
            </label>
            <span className="upload-meta">
              {uploadedFileName ? `Loaded: ${uploadedFileName}` : "Max 5 MB • Auto-fills text"}
            </span>
          </div>

          <div className="pro-field">
            <label htmlFor="targetRole">Target Role</label>
            <input
              id="targetRole"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Frontend Engineer"
            />
          </div>

          <div className="pro-field">
            <label htmlFor="jobDescription">
              Job Description <span className="opt-text">(optional — improves keyword precision)</span>
            </label>
            <textarea
              id="jobDescription"
              rows="4"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste role responsibilities, required skills, or stack expectations..."
            />
          </div>

          <div className="pro-field">
            <label htmlFor="resumeInput">Resume Content</label>
            <textarea
              id="resumeInput"
              rows="11"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste contact details, summary, experience/projects, skills, and education..."
            />
          </div>

          {error && <div className="pro-alert">{error}</div>}

          <button
            type="submit"
            className="btn-accent pro-submit"
            disabled={loading || uploading}
          >
            {loading ? "Analyzing & Rewriting..." : "Analyze & Generate Draft"}
          </button>
        </form>

        <section className="pro-card pro-output-col">
          {!result && !loading && (
            <div className="pro-empty no-print">
              <div className="pro-empty-tag">ATS &amp; Rewrite Studio</div>
              <h3>Run an analysis to inspect your score and resume draft</h3>
              <p>
                Upload a resume file or edit your text on the left, then select{" "}
                <strong>Analyze &amp; Generate Draft</strong> to view keyword gaps, improvement notes,
                and a print-ready resume sheet.
              </p>
            </div>
          )}

          {loading && (
            <div className="pro-empty no-print">
              <div className="pro-spinner" />
              <h3>Evaluating ATS alignment...</h3>
              <p>Scoring keyword relevance, highlighting gaps, and formatting a clean draft.</p>
            </div>
          )}

          {result && (
            <>
              <div className="ats-overview no-print">
                <div className="ats-score-block">
                  <div className="ats-score-head">
                    <span className="eyebrow">ATS Score</span>
                    <span className="ats-badge" data-tone={scoreTone}>
                      {scoreLabel}
                    </span>
                  </div>
                  <div className="ats-big-num" data-tone={scoreTone}>
                    {score}
                    <span>/100</span>
                  </div>
                  <div className="ats-bar-track">
                    <div
                      className="ats-bar-fill"
                      data-tone={scoreTone}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>

                <div className="ats-summary-block">
                  <span className="eyebrow">Executive Summary</span>
                  <p>{result.summary}</p>
                </div>
              </div>

              <div className="pro-split-insights no-print">
                <div className="pro-panel-box">
                  <div className="pro-panel-head">
                    <h3>Missing Keywords</h3>
                    <span>{result.missingKeywords.length}</span>
                  </div>
                  <div className="pro-chips">
                    {result.missingKeywords.length > 0 ? (
                      result.missingKeywords.map((kw, i) => (
                        <span key={i} className="pro-chip">
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="muted-copy">No major keyword gaps found.</span>
                    )}
                  </div>
                </div>

                <div className="pro-panel-box">
                  <div className="pro-panel-head">
                    <h3>Recommended Improvements</h3>
                    <span>{result.improvements.length}</span>
                  </div>
                  <ul className="pro-bullets">
                    {result.improvements.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="resume-sheet-wrap">
                <div className="resume-sheet-bar no-print">
                  <div>
                    <h3>Rewritten Resume Preview</h3>
                    <p>
                      {isEditingDraft
                        ? "Editing raw resume text — toggle Preview when done."
                        : "Structured sheet view — switch to Edit to customize wording."}
                    </p>
                  </div>

                  <div className="resume-sheet-actions">
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => setIsEditingDraft((prev) => !prev)}
                    >
                      {isEditingDraft ? "Preview Sheet" : "Edit Text"}
                    </button>
                    <button type="button" className="btn-ghost" onClick={handleCopy}>
                      {copied ? "Copied!" : "Copy"}
                    </button>
                    <button type="button" className="btn-dark" onClick={() => window.print()}>
                      Export PDF
                    </button>
                  </div>
                </div>

                {isEditingDraft ? (
                  <textarea
                    className="resume-raw-editor"
                    rows="22"
                    value={result.improvedResumeText}
                    onChange={(e) => handleImprovedChange(e.target.value)}
                  />
                ) : (
                  <article className="resume-document" aria-label="Formatted Resume Preview">
                    {parsedBlocks.map((block, idx) => {
                      if (block.type === "spacer") {
                        return <div key={idx} className="doc-spacer" />;
                      }
                      if (block.type === "name") {
                        return (
                          <h2 key={idx} className="doc-name">
                            {block.text}
                          </h2>
                        );
                      }
                      if (block.type === "heading") {
                        return (
                          <h3 key={idx} className="doc-section-title">
                            {block.text}
                          </h3>
                        );
                      }
                      if (block.type === "bullet") {
                        return (
                          <div key={idx} className="doc-bullet">
                            <span className="doc-bullet-dot">•</span>
                            <span>{block.text}</span>
                          </div>
                        );
                      }
                      return (
                        <p key={idx} className="doc-line">
                          {block.text}
                        </p>
                      );
                    })}
                  </article>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
