import { useTheme } from "../theme/ThemeContext.js";

export function ThankYou({ status }: { status: "sending" | "success" | "error" }) {
  const C = useTheme().colors;
  const F = useTheme().fonts;

  return (
    <div style={{ padding: "56px 24px", textAlign: "center" }}>
      <div style={{ fontSize: 44, marginBottom: 16 }}>{status === "sending" ? "⏳" : status === "success" ? "✅" : "⚠️"}</div>
      <div style={{ fontFamily: F.fontHeading, fontSize: 22, fontWeight: 600, color: C.charcoal, marginBottom: 10 }}>
        {status === "sending" ? "Submitting your questionnaire…" : status === "success" ? "Thank you!" : "Almost there"}
      </div>
      <div style={{ fontFamily: F.fontBody, fontSize: 14, color: C.textL, maxWidth: 480, margin: "0 auto" }}>
        {status === "sending"
          ? "Please wait a moment while we send your answers."
          : status === "success"
            ? "Your responses have been submitted successfully. Our team will be in touch shortly."
            : "Your answers were recorded, but we couldn't confirm delivery — please contact us directly so nothing is missed."}
      </div>
    </div>
  );
}
