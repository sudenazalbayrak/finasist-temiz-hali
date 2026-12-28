export function validateAnswerNumbers(answer: string, evidenceText: string) {
  const toNormalizedNumber = (value: string) =>
    value.replace(/\s*(?:TL|₺)\s*/gi, '')
      .replace(/\./g, '')
      .replace(',', '.')
      .trim();
  const answerAmounts = (answer.match(/(?:₺\s*)?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?\s*(?:TL|₺)?/gi) ?? [])
    .map(toNormalizedNumber)
    .filter((value) => /^\d+(?:\.\d+)?$/.test(value));
  const evidenceAmounts = new Set((evidenceText.match(/\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?/g) ?? [])
    .map(toNormalizedNumber)
    .filter((value) => /^\d+(?:\.\d+)?$/.test(value)));
  return answerAmounts.every((amount) => evidenceAmounts.has(amount));
}
