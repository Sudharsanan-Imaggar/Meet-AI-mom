const ACTION_PATTERNS = [
  /\bi will\b/i, /\bwe need to\b/i, /\bneed to\b/i, /\bplease\b/i,
  /\bshould\b/i, /\bmust\b/i, /\baction item\b/i, /\bfollow up\b/i,
  /\bdeadline\b/i, /\bassign(?:ed)?\b/i, /\bwill send\b/i, /\bwill prepare\b/i,
  /\bwill complete\b/i, /\bmake sure\b/i, /\bremember to\b/i
];

export function extractTasks(transcript) {
  const sentences = String(transcript || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.trim())
    .filter(Boolean);

  const seen = new Set();
  return sentences
    .filter(sentence => ACTION_PATTERNS.some(pattern => pattern.test(sentence)))
    .filter(sentence => {
      const key = sentence.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((sentence, index) => ({
      suggestionId: `${Date.now()}-${index}`,
      title: sentence.replace(/^[-•\s]+/, '').slice(0, 500),
      assigned_to: '',
      due_date: ''
    }));
}
