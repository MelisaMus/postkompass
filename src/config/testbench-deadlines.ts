/** Manuell geprüfte Rechenwege der erfundenen Testbriefe; Soll-Enddaten bleiben in testbriefe.json. */
export const expectedDeadlineInputs: Record<number, { baseDate: string | null; unadjustedDate: string }[]> = {
  1: [{ baseDate: null, unadjustedDate: "2026-12-21" }],
  2: [{ baseDate: "2026-12-04", unadjustedDate: "2027-01-04" }],
  3: [{ baseDate: "2026-12-03", unadjustedDate: "2026-12-31" }],
  5: [{ baseDate: "2026-12-07", unadjustedDate: "2026-12-21" }],
  6: [{ baseDate: null, unadjustedDate: "2026-12-11" }],
  7: [{ baseDate: null, unadjustedDate: "2026-12-18" }],
  8: [{ baseDate: "2026-12-09", unadjustedDate: "2026-12-23" }, { baseDate: "2026-12-23", unadjustedDate: "2027-01-06" }],
  10: [{ baseDate: "2026-12-01", unadjustedDate: "2027-01-01" }],
  11: [{ baseDate: "2026-12-18", unadjustedDate: "2027-01-18" }],
  12: [{ baseDate: "2026-12-11", unadjustedDate: "2027-01-11" }],
};