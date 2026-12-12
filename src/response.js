import { z } from "zod";
import { roles, groups } from "./audit.js";
const str = z.string().min(1).max(1800);
const finding = z.object({
  reviewer: z.enum(roles),
  category: z.enum(groups),
  severity: z.enum(["Critical", "Warning", "Informational"]),
  component: str,
  title: str,
  evidence: str,
  description: str,
  correction: str,
});
const notes = z.array(str).max(25);
export const responseSchema = z.object({
  reviewers: z.array(z.object({ role: z.enum(roles), summary: str })).length(5),
  findings: z.array(finding).max(40),
  ambiguityCases: z
    .array(
      z.object({
        sentence: str,
        input: str,
        readingA: str,
        outputA: str,
        readingB: str,
        outputB: str,
        fix: str,
      }),
    )
    .max(5),
  complexityAnalysis: str,
  difficultyAssessment: str,
  sampleValidation: notes,
  editorialAnalysis: str,
  testCoverage: notes,
  crossConsistencyIssues: z.array(finding).max(20),
  suggestedCorrections: notes,
  contestRisks: notes,
  limitations: notes,
});
