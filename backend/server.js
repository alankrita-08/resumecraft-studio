import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function extractJsonSafely(text) {
  const cleaned = (text || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Model returned invalid JSON format.");
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function generateWithRetry(prompt, retries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || "");
      const isTemporary =
        err?.status === 503 ||
        err?.code === 503 ||
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("high demand");

      if (!isTemporary || attempt === retries) {
        throw err;
      }

      console.log(`Model busy (attempt ${attempt}/${retries}), retrying in ${attempt}s...`);
      await wait(attempt * 1000);
    }
  }
  throw lastError;
}

app.post("/api/analyze-resume", async (req, res) => {
  try {
    const { resumeText, targetRole } = req.body;

    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({ error: "Please provide resume text." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "GEMINI_API_KEY missing in .env" });
    }

    const prompt = `
You are an ATS (Applicant Tracking System) evaluator and resume coach.
Target Role / Job Context: ${(targetRole || "Software / Tech Role").slice(0, 2500)}

Analyze the resume below and return ONLY valid JSON in this exact shape:
{
  "atsScore": 78,
  "summary": "2-3 sentence overall evaluation",
  "missingKeywords": ["keyword1", "keyword2"],
  "improvements": ["actionable tip 1", "actionable tip 2"],
  "improvedResumeText": "Clean ATS-friendly rewritten version of the resume"
}

Resume:
${resumeText.slice(0, 8000)}
`;

    const response = await generateWithRetry(prompt, 3);
    const parsed = extractJsonSafely(response.text);
    return res.json(parsed);
  } catch (err) {
    console.error("Error analyzing resume:", err);
    return res.status(500).json({
      error: err?.message || "Failed to analyze resume.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});