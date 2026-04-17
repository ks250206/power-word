import {
  CATEGORIES,
  EXAMPLE_CONTEXT_TYPES,
  type RegisterEntryInput,
} from "./types.js";

export function assertRegisterEntryInput(value: unknown): RegisterEntryInput {
  if (!value || typeof value !== "object") {
    throw new Error("register input must be an object");
  }

  const entry = value as Record<string, unknown>;
  const requiredStrings = [
    "source_document_id",
    "term",
    "normalized_term",
    "category",
    "meaning_summary",
    "meaning_detailed",
  ] as const;

  for (const key of requiredStrings) {
    if (typeof entry[key] !== "string" || entry[key].trim() === "") {
      throw new Error(`${key} must be a non-empty string`);
    }
  }

  if (!CATEGORIES.includes(entry.category as RegisterEntryInput["category"])) {
    throw new Error(`category must be one of: ${CATEGORIES.join(", ")}`);
  }

  if (!Array.isArray(entry.examples) || entry.examples.length !== 5) {
    throw new Error("examples must contain exactly 5 items");
  }

  for (const example of entry.examples) {
    if (!example || typeof example !== "object") {
      throw new Error("example must be an object");
    }
    const candidate = example as Record<string, unknown>;
    if (
      typeof candidate.context_type !== "string" ||
      !EXAMPLE_CONTEXT_TYPES.includes(
        candidate.context_type as RegisterEntryInput["examples"][number]["context_type"],
      )
    ) {
      throw new Error(
        `context_type must be one of: ${EXAMPLE_CONTEXT_TYPES.join(", ")}`,
      );
    }
    if (
      typeof candidate.sentence !== "string" ||
      candidate.sentence.trim() === ""
    ) {
      throw new Error("example sentence must be a non-empty string");
    }
  }

  return entry as unknown as RegisterEntryInput;
}
