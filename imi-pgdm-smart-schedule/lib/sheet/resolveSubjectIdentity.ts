import type { SubjectLegendEntry } from "./parseSubjectNames";

export interface ResolvedSubject {
  /**
   * The code to use for selecting/grouping/counting this subject — the
   * legend's base code, plus a section letter if this offering is split
   * into parallel sections (e.g. "ST506(B)(A)"). This is what gets
   * stored when someone picks subjects in Settings.
   */
  code: string;
  /** The complete code exactly as listed in the legend (sheet 2), with no section suffix — e.g. "ST506(B)". */
  baseCode: string;
  /** Section letter (A, B, or C) if this course runs in parallel sections, otherwise undefined. */
  section?: string;
  name?: string;
  faculty?: string;
}

// The bracket right after the legend code is the section if it is exactly
// one letter: A, B or C. Whatever follows it (room, time, faculty
// initials, "Quiz", "Industry Expert", ...) does not change the section.
// The lookahead keeps joint cells like "(A) & (B)" visible to everyone.
// Note: `rawCode` is whitespace-stripped and upper-cased before matching.
const SECTION_PREFIX = /^\(([ABC])\)(?!(?:[&,+\/]|AND)\(?[ABC]\b)/;

/**
 * Resolves a raw subject code as it appears in the schedule (sheet 1)
 * — e.g. "GM613(B)(MB)" or "ST506(B)(A)" — against the legend fetched
 * from sheet 2, which lists each course's complete code (e.g.
 * "GM613(B)", "ST506(B)") together with its full name and faculty.
 *
 * - Finds the longest legend code that's a prefix of the raw code.
 * - If what's left over starts with a bracket holding a single letter
 *   A, B, or C, it's kept as this offering's section —
 *   a genuinely different class the student needs to pick between.
 * - Anything else left over is dropped; it doesn't create a new subject.
 * - If nothing in the legend matches (course not listed there yet),
 *   falls back to the raw code as-is, with no name/faculty.
 */
export function resolveSubjectIdentity(
  rawCode: string,
  legend: Record<string, SubjectLegendEntry>,
): ResolvedSubject {
  const normalized = rawCode.replace(/\s+/g, "").toUpperCase();

  let baseCode: string | null = null;
  for (const key of Object.keys(legend)) {
    if (
      normalized.startsWith(key) &&
      (!baseCode || key.length > baseCode.length)
    ) {
      baseCode = key;
    }
  }

  if (!baseCode) {
    return { code: normalized, baseCode: normalized };
  }

  const remainder = normalized.slice(baseCode.length);
  const sectionMatch = remainder.match(SECTION_PREFIX);
  const section = sectionMatch ? sectionMatch[1] : undefined;
  const entry = legend[baseCode];

  return {
    code: section ? `${baseCode}(${section})` : baseCode,
    baseCode,
    section,
    name: entry?.name,
    faculty: entry?.faculty,
  };
}
