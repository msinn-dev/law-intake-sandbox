import { useState } from "react";
import { useAuth } from "../auth/AuthContext.js";
import { useTheme } from "../theme/ThemeContext.js";

export function AuthGate() {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    const { error } = mode === "signIn" ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (error) {
      setError(error);
      return;
    }
    if (mode === "signUp") {
      setInfo("Account created. Check your email to confirm, then sign in.");
      setMode("signIn");
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "9px 12px",
    borderRadius: 6,
    border: `1px solid ${C.bgBorder}`,
    fontFamily: F.fontBody,
    fontSize: 13,
    marginBottom: 12,
    boxSizing: "border-box",
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, fontFamily: F.fontBody }}>
      <form
        onSubmit={handleSubmit}
        style={{ width: 340, background: C.white, border: `1px solid ${C.bgBorder}`, borderRadius: 8, padding: 28, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}
      >
        <div style={{ fontFamily: F.fontHeading, fontSize: 18, color: C.tealD, marginBottom: 4 }}>{mode === "signIn" ? "Sign in" : "Create an account"}</div>
        <div style={{ fontSize: 12, color: C.textL, marginBottom: 18 }}>to continue to the intake form</div>

        <label style={{ fontSize: 12, fontWeight: 600, color: C.charcoal, display: "block", marginBottom: 6 }}>Email</label>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />

        <label style={{ fontSize: 12, fontWeight: 600, color: C.charcoal, display: "block", marginBottom: 6 }}>Password</label>
        <input
          type="password"
          required
          minLength={6}
          autoComplete={mode === "signIn" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
        />

        {error ? <div style={{ color: C.red, fontSize: 12, marginBottom: 12 }}>⚠ {error}</div> : null}
        {info ? <div style={{ color: C.teal, fontSize: 12, marginBottom: 12 }}>{info}</div> : null}

        <button
          type="submit"
          disabled={busy}
          style={{
            width: "100%",
            padding: "10px 0",
            borderRadius: 20,
            border: "none",
            background: C.teal,
            color: C.white,
            fontFamily: F.fontBody,
            fontSize: 13,
            fontWeight: 600,
            cursor: busy ? "default" : "pointer",
            opacity: busy ? 0.7 : 1,
          }}
        >
          {busy ? "Please wait…" : mode === "signIn" ? "Sign in" : "Sign up"}
        </button>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "signIn" ? "signUp" : "signIn");
            setError(null);
            setInfo(null);
          }}
          style={{ width: "100%", marginTop: 14, background: "none", border: "none", cursor: "pointer", fontFamily: F.fontBody, fontSize: 12, color: C.teal, textDecoration: "underline" }}
        >
          {mode === "signIn" ? "Need an account? Sign up" : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
