const analyzeBtn = document.getElementById("analyzeBtn");
const printBtn = document.getElementById("printBtn");
const resumeInput = document.getElementById("resumeInput");
const targetRoleInput = document.getElementById("targetRole");
const statusMsg = document.getElementById("statusMsg");
const resultSection = document.getElementById("resultSection");

const atsScoreEl = document.getElementById("atsScore");
const summaryTextEl = document.getElementById("summaryText");
const keywordsListEl = document.getElementById("keywordsList");
const improvementsListEl = document.getElementById("improvementsList");
const improvedPreviewEl = document.getElementById("improvedPreview");

analyzeBtn.addEventListener("click", async () => {
  const resumeText = resumeInput.value.trim();
  const targetRole = targetRoleInput.value.trim();

  if (!resumeText) {
    statusMsg.textContent = "Please paste your resume text first.";
    return;
  }

  analyzeBtn.disabled = true;
  printBtn.disabled = true;
  statusMsg.textContent = "Analyzing resume with AI...";

  try {
    const res = await fetch("http://localhost:5000/api/analyze-resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeText, targetRole }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Request failed");
    }

    atsScoreEl.textContent = `${data.atsScore ?? "--"}/100`;
    summaryTextEl.textContent = data.summary || "";

    keywordsListEl.innerHTML = "";
    (data.missingKeywords || []).forEach((kw) => {
      const li = document.createElement("li");
      li.textContent = kw;
      keywordsListEl.appendChild(li);
    });

    improvementsListEl.innerHTML = "";
    (data.improvements || []).forEach((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      improvementsListEl.appendChild(li);
    });

    improvedPreviewEl.textContent = data.improvedResumeText || resumeText;
    resultSection.classList.remove("hidden");
    printBtn.disabled = false;
    statusMsg.textContent = "Analysis complete.";
  } catch (err) {
    statusMsg.textContent = `Error: ${err.message}`;
  } finally {
    analyzeBtn.disabled = false;
  }
});

printBtn.addEventListener("click", () => {
  window.print();
});