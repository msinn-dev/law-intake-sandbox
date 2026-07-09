// Primitive format validators, ported from the original app's validation.js.

export function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || (typeof v === "string" && v.trim() === "");
}

export function emailOk(v: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v);
}

export function mobileOk(v: string): boolean {
  const s = v.replace(/[\s-]/g, "");
  return /^04\d{8}$/.test(s) || /^\+614\d{8}$/.test(s);
}

export function ausPhoneOk(v: string): boolean {
  const s = v.replace(/[\s-]/g, "");
  return mobileOk(s) || /^0[23780]\d{8}$/.test(s);
}

export function dateNotFuture(v: string): boolean {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() <= Date.now();
}

export function dob18Ok(v: string): boolean {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return false;
  const eighteenYearsAgo = new Date();
  eighteenYearsAgo.setFullYear(eighteenYearsAgo.getFullYear() - 18);
  return d.getTime() <= eighteenYearsAgo.getTime();
}

export function dollarOk(v: string): boolean {
  const s = v.replace(/[,\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(s) && Number(s) >= 0;
}

export function pctInRange(v: unknown): boolean {
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return !Number.isNaN(n) && n >= 0 && n <= 100;
}

export function minLengthOk(v: string, len: number): boolean {
  return v.trim().length >= len;
}

export function abnOk(v: string): boolean {
  return /^\d{11}$/.test(v.replace(/\s/g, ""));
}

export function acnOk(v: string): boolean {
  return /^\d{9}$/.test(v.replace(/\s/g, ""));
}
