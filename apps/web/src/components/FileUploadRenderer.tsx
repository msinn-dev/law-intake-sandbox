import { useState } from "react";
import type { FileUploadBlock } from "@intake/engine";
import { useAuth } from "../auth/AuthContext.js";
import { useTheme } from "../theme/ThemeContext.js";

interface UploadedFile {
  name: string;
  url: string;
}

export interface FileUploadRendererProps {
  block: FileUploadBlock;
  container: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}

export function FileUploadRenderer({ block, container, onChange }: FileUploadRendererProps) {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const files = (Array.isArray(container[block.id]) ? container[block.id] : []) as UploadedFile[];

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      for (const f of Array.from(fileList)) formData.append("files", f);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : undefined,
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Upload failed");
      onChange({ ...container, [block.id]: [...files, ...(data.files as UploadedFile[])] });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  function removeFile(idx: number) {
    onChange({ ...container, [block.id]: files.filter((_, i) => i !== idx) });
  }

  return (
    <div style={{ margin: "10px 22px" }}>
      <label style={{ fontFamily: F.fontBody, fontSize: 12, fontWeight: 600, color: C.charcoal, display: "block", marginBottom: 6 }}>{block.label}</label>
      <label
        style={{
          display: "inline-block",
          padding: "8px 18px",
          borderRadius: 20,
          border: `1.5px solid ${C.teal}`,
          color: C.teal,
          fontFamily: F.fontBody,
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        {busy ? "Uploading…" : "Choose files"}
        <input
          type="file"
          multiple
          accept={block.accept ?? ".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp"}
          style={{ display: "none" }}
          disabled={busy}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>
      {uploadError ? <div style={{ color: C.red, fontSize: 12, marginTop: 6 }}>⚠ {uploadError}</div> : null}
      {files.length > 0 ? (
        <ul style={{ listStyle: "none", padding: 0, marginTop: 10 }}>
          {files.map((f, idx) => (
            <li key={f.url} style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: F.fontBody, fontSize: 12, color: C.text, marginBottom: 4 }}>
              <a href={f.url} target="_blank" rel="noreferrer" style={{ color: C.teal }}>
                {f.name}
              </a>
              <button type="button" onClick={() => removeFile(idx)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer" }}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
