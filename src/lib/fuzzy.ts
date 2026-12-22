/**
 * Typo-forgiving fuzzy matcher using bounded Damerau-Levenshtein distance.
 * Example: "sneekers" matches "sneakers", "paner" matches "paneer", "concpt" matches "concept".
 */
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (Math.abs(m - n) > 3) return 4;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function collapseRepeats(word: string): string {
  return word.replace(/(.)\1+/g, '$1');
}

export function fuzzyScore(haystack: string, rawQuery: string): number {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return 1;
  const text = haystack.toLowerCase();
  if (text.includes(query)) return 100;

  const queryTokens = query.split(/\s+/).filter(Boolean);
  const words = text.split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return 0;

  let totalScore = 0;
  for (const qt of queryTokens) {
    const qtCollapsed = collapseRepeats(qt);
    const maxDist = qt.length <= 3 ? 1 : qt.length <= 6 ? 2 : 3;
    let bestTokenScore = 0;

    for (const w of words) {
      if (w.includes(qt) || qt.includes(w)) {
        bestTokenScore = Math.max(bestTokenScore, 90);
        break;
      }
      // Handles accidental doubled letters like "sneekers" -> "snekers" == "sneakers"
      const wCollapsed = collapseRepeats(w);
      if (wCollapsed === qtCollapsed) {
        bestTokenScore = Math.max(bestTokenScore, 88);
        continue;
      }
      const dist = Math.min(editDistance(qt, w), editDistance(qtCollapsed, wCollapsed));
      if (dist <= maxDist) {
        bestTokenScore = Math.max(bestTokenScore, Math.round(80 - dist * 18));
      } else if (w.length > qt.length + 1) {
        // Also compare against word prefix for partial typing with a typo
        const prefix = w.slice(0, qt.length + 1);
        const pDist = editDistance(qt, prefix);
        if (pDist <= Math.min(2, maxDist)) {
          bestTokenScore = Math.max(bestTokenScore, Math.round(68 - pDist * 16));
        }
      }
    }

    if (bestTokenScore === 0) return 0;
    totalScore += bestTokenScore;
  }

  return Math.round(totalScore / queryTokens.length);
}

export function fuzzyMatches(haystack: string, query: string): boolean {
  return fuzzyScore(haystack, query) > 0;
}
