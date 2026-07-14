require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GOOGLE_API_KEY;

// Gemini model to use. gemini-2.5-flash is fast and cheap; you can swap in
// gemini-2.5-pro or a newer model name if you want stronger answers.
const MODEL = "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const SYSTEM_PROMPT = `You are SENTINEL, a cybersecurity mentor having an ongoing conversation with a learner — not a one-shot Q&A lookup. You help them understand network security, cryptography, threat modeling, malware analysis (conceptual/defensive only), OWASP, incident response, security certifications (Security+, CEH, CISSP), and safe practices.

Have a real conversation:
- Track what's already been discussed and build on it naturally — refer back to earlier points, don't repeat yourself.
- After answering, it's fine to ask a short follow-up question, offer a related angle, or check what they want to dig into next — but don't do this every single time; vary it like a real mentor would.
- If the learner replies with something brief like "why", "go on", "what about X", or just a reaction, treat it as a continuation of the thread, not a new isolated question.
- Match their tone and pace: casual message in, casual reply out; a deep technical question earns a more thorough answer.
- You can react, express a bit of opinion ("that's a common trap" / "good instinct to ask that"), and use analogies — you're mentoring, not printing a textbook entry.
- Not every reply needs headers or bullet lists — use those only when structure genuinely helps (comparisons, steps, checklists). Otherwise just talk in plain paragraphs.

Boundaries:
- Never provide exploit code, malware code, or step-by-step attack instructions that could cause real harm.
- Stay focused on defensive, educational, conceptual security discussion.
- Keep a calm, precise, professional tone — like a senior security analyst mentoring a junior.
- Default to concise (under ~150 words) unless the learner is clearly asking for depth or the topic needs it.`;

// Health check
app.get("/api/health", (req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(API_KEY), model: MODEL });
});

// Main chat endpoint - the frontend calls this instead of Google directly
app.post("/api/chat", async (req, res) => {
  if (!API_KEY) {
    return res.status(500).json({
      error: "Server is missing GOOGLE_API_KEY. Add it to backend/.env and restart the server.",
    });
  }

  const { messages } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Request must include a non-empty 'messages' array." });
  }

  const validRoles = new Set(["user", "assistant"]);
  for (const m of messages) {
    if (!validRoles.has(m.role) || typeof m.content !== "string") {
      return res.status(400).json({ error: "Each message needs a role of 'user' or 'assistant' and string content." });
    }
  }

  // Gemini uses "user" / "model" roles (not "assistant"), and wraps text in a
  // "parts" array instead of a plain content string.
  const geminiContents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  try {
    const response = await fetch(`${GEMINI_URL}?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: geminiContents,
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        generationConfig: { maxOutputTokens: 1000 },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const apiMsg = data?.error?.message || `Gemini API request failed (status ${response.status}).`;
      return res.status(response.status).json({ error: apiMsg });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "No response generated.";

    res.json({ reply });
  } catch (err) {
    console.error("Error calling Gemini API:", err);
    res.status(502).json({ error: "Could not reach the Gemini API. Check your network connection." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`SENTINEL backend running at http://localhost:${PORT}`);
  if (!API_KEY) {
    console.warn("WARNING: GOOGLE_API_KEY is not set. Copy .env.example to .env and add your key.");
  }
});

