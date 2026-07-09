import type { FieldError } from "@intake/engine";

export function findError(errors: FieldError[], path: string): string | null {
  return errors.find((e) => e.field === path)?.message ?? null;
}
