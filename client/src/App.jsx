import { useState, useRef, useEffect } from "react";
import { Shield, Send, Terminal, Lock, AlertTriangle, ChevronRight, Cpu } from "lucide-react";

const STARTER_PROMPTS = [
  "What is a zero-day vulnerability?",
  "Explain the CIA triad",
  "How does a firewall work?",
  "What's the difference between IDS and IPS?",
];

function useTiltShadow() {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--tiltX", `${py * -3}deg`);
    el.style.setProperty("--tiltY", `${px * 3}deg`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tiltX", `0deg`);
    el.style.setProperty("--tiltY", `0deg`);
  };
  return { ref, onMove, onLeave };
}

export default function CyberSentinelChat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "SENTINEL online. Ask me anything about cybersecurity — concepts, defenses, best practices, certifications. I don't provide exploit code or attack instructions.",
      time: stamp(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [threatPulse, setThreatPulse] = useState(0);
  const scrollRef = useRef(null);
  const tilt = useTiltShadow();

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const id = setInterval(() => setThreatPulse((p) => (p + 1) % 100), 60);
    return () => clearInterval(id);
  }, []);

  function stamp() {
    const d = new Date();
    return d.toTimeString().slice(0, 8);
  }

  async function sendMessage(text) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    const userMsg = { role: "user", text: content, time: stamp() };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setLoading(true);

    try {
      const apiMessages = history
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.text }));

      // Calls our own backend, which holds the API key and forwards to Anthropic.
      // See /server for the proxy implementation.
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });
      const data = await response.json();
      const textBlock = (data.content || []).find((b) => b.type === "text");
      const reply = textBlock ? textBlock.text : "No response generated. Try again.";
      setMessages((prev) => [...prev, { role: "assistant", text: reply, time: stamp() }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Connection error — unable to reach the analysis engine. Please try again.",
          time: stamp(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; }
        .scanlines::before {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(0deg, rgba(0,255,157,0.025) 0px, rgba(0,255,157,0.025) 1px, transparent 1px, transparent 3px);
          pointer-events: none;
          border-radius: inherit;
        }
        .console3d {
          transform: perspective(1400px) rotateX(var(--tiltX,0deg)) rotateY(var(--tiltY,0deg));
          transition: transform 0.15s ease-out;
        }
        .msgIn { animation: rise 0.25s ease-out; }
        @keyframes rise {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .dot { animation: blink 1.4s infinite ease-in-out; }
        .dot:nth-child(2) { animation-delay: 0.2s; }
        .dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes blink { 0%,80%,100% { opacity: 0.2; } 40% { opacity: 1; } }
        .chip:hover { border-color: #00ff9d; color: #00ff9d; box-shadow: 0 0 12px rgba(0,255,157,0.25); }
        .sendBtn:hover:not(:disabled) { box-shadow: 0 0 18px rgba(0,255,157,0.45); }
        .scrollbar::-webkit-scrollbar { width: 6px; }
        .scrollbar::-webkit-scrollbar-thumb { background: #1c2b30; border-radius: 3px; }
        @media (max-width: 560px) {
          .hideMobile { display: none !important; }
        }
      `}</style>

      <div
        className="console3d"
        ref={tilt.ref}
        onMouseMove={tilt.onMove}
        onMouseLeave={tilt.onLeave}
        style={styles.console}
      >
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.logoBox}>
              <Shield size={18} color="#00ff9d" strokeWidth={2.2} />
            </div>
            <div>
              <div style={styles.title}>SENTINEL</div>
              <div style={styles.subtitle}>cybersecurity learning console</div>
            </div>
          </div>
          <div style={styles.headerRight} className="hideMobile">
            <StatusPip label="ENGINE" ok />
            <StatusPip label="LINK" ok />
            <div style={styles.threatMeter}>
              <span style={{ color: "#5c7a72", fontSize: 10, letterSpacing: 1 }}>THREAT&nbsp;IDX</span>
              <div style={styles.meterTrack}>
                <div
                  style={{
                    ...styles.meterFill,
                    width: `${18 + Math.sin(threatPulse / 8) * 6 + 6}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={styles.body} className="scanlines">
          <div ref={scrollRef} style={styles.scroll} className="scrollbar">
            {messages.map((m, i) => (
              <MessageRow key={i} msg={m} />
            ))}
            {loading && (
              <div style={{ ...styles.row, justifyContent: "flex-start" }}>
                <div style={styles.avatarAssist}>
                  <Terminal size={14} color="#00ff9d" />
                </div>
                <div style={{ ...styles.bubble, ...styles.bubbleAssist, display: "flex", gap: 6 }}>
                  <span className="dot" style={styles.typingDot} />
                  <span className="dot" style={styles.typingDot} />
                  <span className="dot" style={styles.typingDot} />
                </div>
              </div>
            )}
          </div>

          {messages.length <= 1 && (
            <div style={styles.chips}>
              {STARTER_PROMPTS.map((p) => (
                <button key={p} className="chip" style={styles.chip} onClick={() => sendMessage(p)}>
                  <ChevronRight size={12} style={{ marginRight: 4, verticalAlign: -2 }} />
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Input */}
        <form
          style={styles.inputBar}
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <Lock size={14} color="#4d6a63" style={{ marginLeft: 4 }} />
          <input
            style={styles.input}
            placeholder="Query the console..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button className="sendBtn" type="submit" style={styles.sendBtn} disabled={loading || !input.trim()}>
            <Send size={15} color="#04140f" />
          </button>
        </form>
        <div style={styles.footNote}>
          <AlertTriangle size={11} color="#4d6a63" style={{ marginRight: 5, verticalAlign: -2 }} />
          Educational use only — no exploit code or attack instructions provided.
        </div>
      </div>
    </div>
  );
}

function StatusPip({ label, ok }) {
  return (
    <div style={styles.pip}>
      <span style={{ ...styles.pipDot, background: ok ? "#00ff9d" : "#ff5470" }} />
      <span style={styles.pipLabel}>{label}</span>
    </div>
  );
}

function MessageRow({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className="msgIn" style={{ ...styles.row, justifyContent: isUser ? "flex-end" : "flex-start" }}>
      {!isUser && (
        <div style={styles.avatarAssist}>
          <Terminal size={14} color="#00ff9d" />
        </div>
      )}
      <div>
        <div
          style={{
            ...styles.bubble,
            ...(isUser ? styles.bubbleUser : styles.bubbleAssist),
            ...(msg.error ? styles.bubbleError : {}),
          }}
        >
          {msg.text}
        </div>
        <div style={{ ...styles.timeStamp, textAlign: isUser ? "right" : "left" }}>
          {isUser ? "you" : "sentinel"} · {msg.time}
        </div>
      </div>
      {isUser && (
        <div style={styles.avatarUser}>
          <Cpu size={14} color="#0a1512" />
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "radial-gradient(circle at 50% -10%, #0f2620 0%, #0a0e14 45%, #05070a 100%)",
    padding: "24px 14px",
    fontFamily: "'Inter', sans-serif",
  },
  console: {
    width: "100%",
    maxWidth: 560,
    background: "linear-gradient(180deg, #0d1a17 0%, #0a1210 100%)",
    borderRadius: 18,
    border: "1px solid #16332c",
    boxShadow:
      "0 30px 60px -20px rgba(0,0,0,0.7), 0 0 0 1px rgba(0,255,157,0.05), 0 0 40px rgba(0,255,157,0.06), inset 0 1px 0 rgba(255,255,255,0.03)",
    overflow: "hidden",
    position: "relative",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 18px",
    borderBottom: "1px solid #16332c",
    background: "linear-gradient(180deg, rgba(0,255,157,0.04), transparent)",
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 10 },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    background: "#0f231e",
    border: "1px solid #1f4038",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 0 14px rgba(0,255,157,0.15)",
  },
  title: {
    fontFamily: "'JetBrains Mono', monospace",
    fontWeight: 700,
    fontSize: 15,
    color: "#dff7ec",
    letterSpacing: 1.5,
    lineHeight: 1.1,
  },
  subtitle: { fontSize: 10.5, color: "#5c7a72", letterSpacing: 0.4, marginTop: 2 },
  headerRight: { display: "flex", alignItems: "center", gap: 14 },
  pip: { display: "flex", alignItems: "center", gap: 5 },
  pipDot: { width: 6, height: 6, borderRadius: "50%", boxShadow: "0 0 6px currentColor" },
  pipLabel: { fontSize: 9.5, color: "#5c7a72", fontFamily: "'JetBrains Mono', monospace", letterSpacing: 0.5 },
  threatMeter: { display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" },
  meterTrack: { width: 60, height: 4, background: "#132522", borderRadius: 2, overflow: "hidden" },
  meterFill: { height: "100%", background: "linear-gradient(90deg,#00ff9d,#3ddc97)", borderRadius: 2 },
  body: { position: "relative", display: "flex", flexDirection: "column" },
  scroll: {
    height: 380,
    overflowY: "auto",
    padding: "18px 16px 6px",
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },
  row: { display: "flex", gap: 8, alignItems: "flex-start", maxWidth: "100%" },
  avatarAssist: {
    width: 26,
    height: 26,
    borderRadius: 7,
    background: "#0f231e",
    border: "1px solid #1f4038",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 2,
  },
  avatarUser: {
    width: 26,
    height: 26,
    borderRadius: 7,
    background: "#00ff9d",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 2,
  },
  bubble: {
    maxWidth: 340,
    padding: "10px 13px",
    borderRadius: 12,
    fontSize: 13.5,
    lineHeight: 1.55,
    whiteSpace: "pre-wrap",
  },
  bubbleAssist: {
    background: "#0f1e1a",
    border: "1px solid #1a3730",
    color: "#d7ede4",
    borderTopLeftRadius: 4,
  },
  bubbleUser: {
    background: "linear-gradient(135deg,#0d3a2c,#0a2b21)",
    border: "1px solid #1f4d3d",
    color: "#eafff5",
    borderTopRightRadius: 4,
  },
  bubbleError: { borderColor: "#5c2530", color: "#ffb3bd" },
  timeStamp: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 9.5,
    color: "#3d5c54",
    marginTop: 4,
    padding: "0 4px",
  },
  typingDot: { width: 5, height: 5, borderRadius: "50%", background: "#00ff9d", display: "inline-block" },
  chips: { display: "flex", flexWrap: "wrap", gap: 8, padding: "0 16px 16px" },
  chip: {
    background: "transparent",
    border: "1px solid #1f4038",
    color: "#8fb3a8",
    borderRadius: 20,
    padding: "7px 12px",
    fontSize: 11.5,
    fontFamily: "'JetBrains Mono', monospace",
    cursor: "pointer",
    transition: "all 0.15s ease",
  },
  inputBar: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "12px 14px",
    borderTop: "1px solid #16332c",
    background: "#0a1512",
  },
  input: {
    flex: 1,
    background: "#0f1e1a",
    border: "1px solid #1a3730",
    borderRadius: 10,
    padding: "10px 12px",
    color: "#eafff5",
    fontSize: 13.5,
    fontFamily: "'Inter', sans-serif",
    outline: "none",
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: "#00ff9d",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    flexShrink: 0,
    transition: "box-shadow 0.15s ease",
  },
  footNote: {
    fontSize: 10,
    color: "#3d5c54",
    textAlign: "center",
    padding: "0 16px 14px",
    fontFamily: "'JetBrains Mono', monospace",
  },
};
