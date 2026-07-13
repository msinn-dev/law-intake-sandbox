import { useEffect, useRef, useState } from "react";
import type { BuiltPayload, QuestionnaireSchema, QuestionnaireState } from "@intake/engine";
import { AuthProvider, useAuth } from "./auth/AuthContext.js";
import { AuthGate } from "./components/AuthGate.js";
import { PartRunner } from "./components/PartRunner.js";
import { RestoreBanner } from "./components/RestoreBanner.js";
import { SubmissionSummary } from "./components/SubmissionSummary.js";
import { ThankYou } from "./components/ThankYou.js";
import { ToastContainer, toast } from "./components/Toast.js";
import { SAMPLE_GENERATORS } from "./data/sampleIntakeData.js";
import { useQuestionnaireRunner } from "./engine/useQuestionnaireEngine.js";
import { submitQuestionnaire } from "./submission/webhook.js";
import { ThemeProvider, useTheme } from "./theme/ThemeContext.js";

interface Manifest {
  default: string;
  schemas: { id: string; title: string; file: string }[];
}

const SESSION_LS_KEY = "intake_sandbox_session_id";
const SAVE_DEBOUNCE_MS = 3000;

function getOrCreateSessionId(): string {
  let id = localStorage.getItem(SESSION_LS_KEY);
  if (!id) {
    id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(SESSION_LS_KEY, id);
  }
  return id;
}

function emptyState(schema: QuestionnaireSchema): QuestionnaireState {
  return Object.fromEntries(schema.parts.map((p) => [p.id, {}]));
}

export default function App() {
  const [schema, setSchema] = useState<QuestionnaireSchema | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const manifestRes = await fetch("/schemas/manifest.json");
        if (!manifestRes.ok) throw new Error("Could not load schema manifest.");
        const manifest: Manifest = await manifestRes.json();
        const entry = manifest.schemas.find((s) => s.id === manifest.default) ?? manifest.schemas[0];
        if (!entry) throw new Error("No schemas available in manifest.");
        const schemaRes = await fetch(`/schemas/${entry.file}`);
        if (!schemaRes.ok) throw new Error(`Could not load schema "${entry.id}".`);
        setSchema(await schemaRes.json());
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Failed to load questionnaire.");
      }
    })();
  }, []);

  if (loadError) return <div style={{ padding: 40, fontFamily: "sans-serif", color: "#8B3A3A" }}>⚠ {loadError}</div>;
  if (!schema) return <div style={{ padding: 40, fontFamily: "sans-serif" }}>Loading questionnaire…</div>;

  return (
    <AuthProvider>
      <ThemeProvider theme={schema.theme}>
        <QuestionnaireApp schema={schema} />
      </ThemeProvider>
    </AuthProvider>
  );
}

function QuestionnaireApp({ schema }: { schema: QuestionnaireSchema }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const { session, loading: authLoading, signOut } = useAuth();

  const [state, setState] = useState<QuestionnaireState>(() => emptyState(schema));
  const [activePart, setActivePart] = useState(0);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [submittedPayload, setSubmittedPayload] = useState<BuiltPayload | null>(null);
  const [sideMenuOpen, setSideMenuOpen] = useState(false);

  const [sessionId] = useState<string>(getOrCreateSessionId);
  const [showRestoreBanner, setShowRestoreBanner] = useState(false);
  const restoredRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { engineFor } = useQuestionnaireRunner(state, setState);

  const accessToken = session?.access_token;

  useEffect(() => {
    if (!accessToken) return;
    fetch(`/api/session/${sessionId}`, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { state?: QuestionnaireState } | null) => {
        if (data?.state) {
          setState(data.state);
          setShowRestoreBanner(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        restoredRef.current = true;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, accessToken]);

  useEffect(() => {
    if (!restoredRef.current || !accessToken) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      fetch(`/api/session/${sessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ state }),
      }).catch(() => {});
    }, SAVE_DEBOUNCE_MS);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, sessionId, accessToken]);

  function handleClearSession() {
    if (accessToken) {
      fetch(`/api/session/${sessionId}`, { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } }).catch(() => {});
    }
    localStorage.removeItem(SESSION_LS_KEY);
    window.location.reload();
  }

  const parts = schema.parts;
  const currentPart = parts[activePart];
  const currentEngine = engineFor(currentPart);

  async function handleAdvance() {
    if (activePart < parts.length - 1) {
      setActivePart(activePart + 1);
      return;
    }
    if (!session) return;
    setSubmitStatus("sending");
    try {
      const payload = await submitQuestionnaire(schema, state, sessionId, session.user.email!);
      setSubmittedPayload(payload);
      toast.success("Your form has been submitted successfully.");
      setSubmitStatus("success");
    } catch {
      toast.warning("Form data could not be sent — please contact us directly.");
      setSubmitStatus("error");
    }
  }

  const sampleGenerator = SAMPLE_GENERATORS[schema.id];
  function handleFillSample() {
    if (sampleGenerator) setState(sampleGenerator());
  }

  function handleBack() {
    if (activePart > 0) {
      const prevPart = parts[activePart - 1];
      const prevEngine = engineFor(prevPart);
      setActivePart(activePart - 1);
      prevEngine.setPg(Math.max(prevEngine.total - 1, 0));
    }
  }

  const sidebarPageStyle = (idx: number, current: number, visited: Set<number>): React.CSSProperties => ({
    padding: "7px 12px",
    fontFamily: F.fontBody,
    fontSize: 12,
    color: idx === current ? C.white : visited.has(idx) ? C.teal : C.textL,
    background: idx === current ? C.teal : "transparent",
    borderRadius: 4,
    cursor: "pointer",
    borderLeft: idx === current ? `3px solid ${C.warm}` : "3px solid transparent",
    borderTop: "none",
    borderRight: "none",
    borderBottom: "none",
    display: "block",
    width: "100%",
    textAlign: "left",
    marginBottom: 2,
  });

  const submitted = submitStatus !== "idle";

  if (authLoading) {
    return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.fontBody, color: C.textL }}>Loading…</div>;
  }
  if (!session) {
    return <AuthGate />;
  }

  return (
    <div style={{ background: C.bg, fontFamily: F.fontBody, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <ToastContainer />

      <div style={{ position: "sticky", top: 0, zIndex: 100 }}>
        <div
          style={{
            background: C.white,
            borderBottom: `1px solid ${C.bgBorder}`,
            padding: "5px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 18,
            fontSize: 12,
            color: C.charcoal,
          }}
        >
          {schema.meta.contact?.phone ? (
            <a href={`tel:${schema.meta.contact.phone}`} style={{ color: C.teal, textDecoration: "none" }}>
              {schema.meta.contact.phone}
            </a>
          ) : null}
          {schema.meta.contact?.email ? (
            <a href={`mailto:${schema.meta.contact.email}`} style={{ color: C.teal, textDecoration: "none" }}>
              {schema.meta.contact.email}
            </a>
          ) : null}
          <span style={{ color: C.textL }}>{session.user.email}</span>
          <button
            onClick={() => signOut()}
            style={{ background: "none", border: "none", cursor: "pointer", color: C.teal, fontSize: 12, textDecoration: "underline", padding: 0 }}
          >
            Log out
          </button>
        </div>

        <div style={{ background: C.white, borderBottom: `1px solid ${C.bgBorder}`, minHeight: 80, display: "flex", alignItems: "center", padding: "10px 24px" }}>
          {schema.theme.logoUrl ? (
            <img
              src={schema.theme.logoUrl}
              alt={schema.theme.logoAlt ?? schema.meta.title}
              style={{ height: 52, objectFit: "contain" }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div style={{ fontFamily: F.fontHeading, fontSize: 20, fontWeight: 700, color: C.tealD }}>{schema.meta.title}</div>
          )}
          <span style={{ marginLeft: 18, fontFamily: F.fontHeading, fontSize: 11, color: C.teal, letterSpacing: "0.15em", textTransform: "uppercase" }}>
            {schema.meta.tagline ?? "Client Intake Questionnaire"}
          </span>
        </div>

        <div style={{ background: C.warm, display: "flex", alignItems: "stretch", boxShadow: "0 2px 4px rgba(0,0,0,0.1)", overflow: "hidden" }}>
          <div style={{ display: "flex", flex: 1, overflowX: "auto", padding: "0 0 0 16px" }}>
            {parts.map((part, idx) => (
              <button
                key={part.id}
                onClick={() => {
                  setActivePart(idx);
                  setSideMenuOpen(false);
                }}
                style={{
                  border: "none",
                  cursor: "pointer",
                  flexShrink: 0,
                  background: idx === activePart ? C.white : "transparent",
                  color: idx === activePart ? C.warm : C.white,
                  fontFamily: F.fontBody,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  borderRadius: "6px 6px 0 0",
                  marginRight: 4,
                  padding: "8px 14px",
                  whiteSpace: "nowrap",
                }}
              >
                {part.label}
                <span style={{ display: "block", fontSize: 10, opacity: 0.75 }}>{part.sub}</span>
              </button>
            ))}
          </div>
          <button
            onClick={() => setSideMenuOpen((o) => !o)}
            style={{
              borderTop: "none",
              borderRight: "none",
              borderBottom: "none",
              borderLeft: "1px solid rgba(255,255,255,0.2)",
              cursor: "pointer",
              background: sideMenuOpen ? C.white : "rgba(255,255,255,0.12)",
              color: sideMenuOpen ? C.warm : C.white,
              fontFamily: F.fontBody,
              fontSize: 12,
              fontWeight: 700,
              padding: "0 16px",
              flexShrink: 0,
            }}
            aria-label="Toggle page navigation"
          >
            {sideMenuOpen ? "✕ Close" : "☰ Pages"}
          </button>
        </div>
      </div>

      {showRestoreBanner ? <RestoreBanner onDismiss={() => setShowRestoreBanner(false)} onClear={handleClearSession} /> : null}

      {!submitted ? (
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            padding: "28px 32px",
            textAlign: "center",
            borderBottom: `2px solid ${C.tealD}`,
          }}
        >
          {schema.theme.heroUrl ? (
            <>
              <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${schema.theme.heroUrl})`, backgroundSize: "cover", backgroundPosition: "center 40%" }} />
              <div style={{ position: "absolute", inset: 0, background: `${C.tealD}dd` }} />
            </>
          ) : (
            <div style={{ position: "absolute", inset: 0, background: C.tealD }} />
          )}
          <div style={{ position: "relative", zIndex: 1 }}>
            <div style={{ fontFamily: F.fontHeading, fontWeight: 300, fontSize: 20, color: C.white, letterSpacing: "0.06em", marginBottom: 6 }}>
              {schema.meta.introHeading}
            </div>
            <div style={{ fontFamily: F.fontBody, fontSize: 13, color: C.white, opacity: 0.88, marginBottom: sampleGenerator ? 14 : 0 }}>{schema.meta.introBody}</div>
            {sampleGenerator ? (
              <button
                onClick={handleFillSample}
                style={{
                  border: `1.5px solid ${C.warmL}`,
                  background: "rgba(255,255,255,0.08)",
                  color: C.white,
                  fontFamily: F.fontBody,
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: "0.03em",
                  borderRadius: 20,
                  padding: "8px 20px",
                  cursor: "pointer",
                }}
              >
                🧪 Fill with sample client data
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {sideMenuOpen ? (
        <div style={{ background: C.white, borderBottom: `2px solid ${C.teal}`, padding: "10px 12px", boxShadow: "0 3px 8px rgba(0,0,0,0.1)" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {currentEngine.pages.map((page, idx) => (
              <button
                key={page.id}
                onClick={() => {
                  currentEngine.setPg(idx);
                  setSideMenuOpen(false);
                }}
                style={{
                  fontFamily: F.fontBody,
                  fontSize: 12,
                  fontWeight: 600,
                  color: idx === currentEngine.pg ? C.white : currentEngine.visited.has(idx) ? C.teal : C.textL,
                  background: idx === currentEngine.pg ? C.teal : C.bg,
                  border: `1px solid ${idx === currentEngine.pg ? C.teal : C.bgBorder}`,
                  borderRadius: 4,
                  padding: "8px 12px",
                  cursor: "pointer",
                  minHeight: 44,
                }}
              >
                {currentEngine.visited.has(idx) && idx !== currentEngine.pg ? "✓ " : ""}
                {page.title}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div style={{ display: "flex", gap: 20, padding: "16px 24px", flex: 1, alignItems: "flex-start" }}>
        <div
          className="app-sidebar"
          style={{ width: 200, flexShrink: 0, background: C.white, border: `1px solid ${C.bgBorder}`, borderRadius: 8, padding: "12px 8px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}
        >
          <div style={{ fontFamily: F.fontBody, fontSize: 10, fontWeight: 700, color: C.textL, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8, padding: "0 6px" }}>
            {currentPart.label} Pages
          </div>
          {currentEngine.pages.map((page, idx) => (
            <button key={page.id} onClick={() => currentEngine.setPg(idx)} style={sidebarPageStyle(idx, currentEngine.pg, currentEngine.visited)}>
              {currentEngine.visited.has(idx) && idx !== currentEngine.pg ? "✓ " : ""}
              {page.title}
            </button>
          ))}
          <div style={{ borderTop: `1px solid ${C.bgBorder}`, marginTop: 12, paddingTop: 10 }}>
            <button
              onClick={handleClearSession}
              style={{ background: "none", border: "none", cursor: "pointer", fontFamily: F.fontBody, fontSize: 11, color: C.textL, textDecoration: "underline", padding: "4px 6px", width: "100%", textAlign: "left" }}
            >
              Clear &amp; start over
            </button>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0, display: "flex" }}>
          {submitted ? (
            <div style={{ flex: 1, background: C.white, border: `1px solid ${C.bgBorder}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              {submitStatus === "success" && submittedPayload ? (
                <SubmissionSummary schema={schema} payload={submittedPayload} onStartOver={handleClearSession} />
              ) : (
                <ThankYou status={submitStatus} />
              )}
            </div>
          ) : (
            <PartRunner part={currentPart} state={state} engine={currentEngine} onAdvance={handleAdvance} onBack={handleBack} isLastPart={activePart === parts.length - 1} isFirstPart={activePart === 0} />
          )}
        </div>
      </div>
    </div>
  );
}
