import { useEffect, useState } from "react";
import { useTheme } from "../theme/ThemeContext.js";

interface ToastItem {
  id: number;
  kind: "success" | "warning";
  message: string;
}

type Listener = (items: ToastItem[]) => void;
let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l([...items]);
}

function push(kind: ToastItem["kind"], message: string) {
  const id = nextId++;
  items = [...items, { id, kind, message }];
  emit();
  setTimeout(() => {
    items = items.filter((i) => i.id !== id);
    emit();
  }, 5000);
}

export const toast = {
  success: (message: string) => push("success", message),
  warning: (message: string) => push("warning", message),
};

export function ToastContainer() {
  const C = useTheme().colors;
  const F = useTheme().fonts;
  const [list, setList] = useState<ToastItem[]>(items);

  useEffect(() => {
    listeners.add(setList);
    return () => {
      listeners.delete(setList);
    };
  }, []);

  if (list.length === 0) return null;

  return (
    <div style={{ position: "fixed", top: 16, right: 16, zIndex: 1000, display: "flex", flexDirection: "column", gap: 8 }}>
      {list.map((item) => (
        <div
          key={item.id}
          style={{
            padding: "10px 16px",
            borderRadius: 6,
            fontFamily: F.fontBody,
            fontSize: 13,
            color: C.white,
            background: item.kind === "success" ? C.green : C.warm,
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            maxWidth: 320,
          }}
        >
          {item.message}
        </div>
      ))}
    </div>
  );
}
