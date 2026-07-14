import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const API_KEY = process.env.ANTHROPIC_API_KEY;

if (!API_KEY) {
  console.warn(
    "WARNING: ANTHROPIC_API_KEY is not set. Create a .env file (see .env.example) before making chat requests."
  );
}

const SYSTEM_PROMPT = `You are SENTINEL, a cybersecurity Q&A and learning assistant. You help learners understand cybersecurity concepts: network security, cryptography, threat modeling, malware analysis (conceptual/defensive only), OWASP, incident response, security certifications (Security+, CEH, CISSP), and safe practices.

Rules:
- Never provide exploit code, malware code, or step-by-step attack instructions that could cause real harm.
- Focus on defensive, educational, conceptual explanations.
- Keep answers clear and structured. Use short paragraphs or brief lists.
- When relevant, mention the practical "why it matters" angle.
- Keep a calm, precise, professional tone — like a senior security analyst mentoring a junior.
- Keep responses under ~180 words unless the user asks for depth.`;

// Health check
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// Chat proxy endpoint — the frontend calls this instead of Anthropic directly,
// so the API key never has to live in browser code.
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: "messages must be an array" });
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Anthropic API error:", data);
      return res.status(response.status).json(data);
    }

    res.json(data);
  } catch (err) {
    console.error("Proxy error:", err);
    res.status(500).json({ error: "Internal proxy error" });
  }
});

app.listen(PORT, () => {
  console.log(`SENTINEL server running at http://localhost:${PORT}`);
});
