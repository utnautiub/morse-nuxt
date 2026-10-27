/** Build a compact RAG query for follow-up turns without sending the whole conversation to search. */
export function buildContextualRagQuery(latestQuestion: string, previousUserQuestion = ''): string {
  const latest = latestQuestion.trim().slice(0, 1200)
  const previous = previousUserQuestion.trim().slice(0, 500)
  if (!latest || !previous) return latest

  const normalized = latest.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
  const explicitFollowUp = /(the con|con cai|cai do|no thi|nhu vay|y nay|y do|giai thich them|vi du nua|luyen the nao|lam the nao|tai sao lai|roi sao|tiep tuc|bat dau di|con phan|phan do|truong hop do|vay con|vay thi)/.test(normalized)
  // Do not attach prior context to every short question (e.g. “Morse là gì?”).
  // Only attach it when the new turn clearly points back to the previous topic.
  const deicticFollowUp = /^(the|vay|con|roi|no|cai do|phan do|tai sao|vi sao|huong dan tiep|bat dau|tiep tuc|luyen the nao|lam the nao)\b/.test(normalized)
  if (!explicitFollowUp && !deicticFollowUp) return latest

  // Keep only the immediately previous user question plus the new turn to reduce topic drift.
  return `Chủ đề/câu hỏi trước: ${previous}\nCâu hỏi tiếp theo hiện tại: ${latest}`.slice(0, 1500)
}
