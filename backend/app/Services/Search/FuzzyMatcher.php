<?php

namespace App\Services\Search;

use Illuminate\Support\Str;

/**
 * Typo-tolerant matching of a search query against product names.
 *
 * Every word of the query must match some word of the name, in any of
 * these ways (best first):
 *   - exactly                          "witcher" -> "Witcher"
 *   - as the start of the word         "witch"   -> "Witcher"
 *   - inside the word (3+ letters)     "itche"   -> "Witcher"
 *   - with typos                       "wticher" -> "Witcher" (1 typo up to 6 letters, 2 above)
 *   - as the start of the word, typos  "wtich"   -> "Witcher"
 * A typo is a missing, extra, wrong or swapped letter. Words of 3 letters
 * or fewer must be typed correctly, or nearly everything would match.
 * The query typed without spaces ("spaceraiders") also matches.
 */
class FuzzyMatcher
{
    /** Scores below this are not a match. */
    private const MIN_SCORE = 0.5;

    /**
     * Rank names by how well they match the query, best first.
     *
     * @param  iterable<int, string>  $names  Names keyed by id.
     * @return array<int, float> Scores (0–1) keyed by id, only for names that match.
     */
    public function rank(string $query, iterable $names): array
    {
        $queryWords = $this->words($query);

        if ($queryWords === []) {
            return [];
        }

        $scores = [];
        foreach ($names as $id => $name) {
            $score = $this->score($queryWords, $this->words($name));

            if ($score >= self::MIN_SCORE) {
                $scores[$id] = $score;
            }
        }

        arsort($scores);

        return $scores;
    }

    /**
     * @param  list<string>  $queryWords
     * @param  list<string>  $nameWords
     */
    private function score(array $queryWords, array $nameWords): float
    {
        if ($nameWords === []) {
            return 0.0;
        }

        $total = 0.0;
        foreach ($queryWords as $queryWord) {
            $best = 0.0;
            foreach ($nameWords as $nameWord) {
                $best = max($best, $this->wordScore($queryWord, $nameWord));
            }

            if ($best === 0.0) {
                // Every word has to match, but the whole query typed as one
                // word ("spaceraiders") can still match the joined name.
                return $this->wordScore(implode('', $queryWords), implode('', $nameWords)) * 0.9;
            }

            $total += $best;
        }

        // Small bonus for names with fewer extra words, so "Space Raiders"
        // ranks above "Space Raiders: Deluxe Collector's Edition".
        $coverage = count($queryWords) / max(count($queryWords), count($nameWords));

        return ($total / count($queryWords)) * (0.9 + 0.1 * $coverage);
    }

    private function wordScore(string $query, string $word): float
    {
        if ($query === $word) {
            return 1.0;
        }

        $queryLength = strlen($query);
        $wordLength = strlen($word);

        if (str_starts_with($word, $query)) {
            return 0.9;
        }

        if ($queryLength >= 3 && str_contains($word, $query)) {
            return 0.7;
        }

        $allowed = $this->allowedTypos($queryLength);
        if ($allowed === 0) {
            return 0.0;
        }

        // Typo in the whole word.
        if (abs($queryLength - $wordLength) <= $allowed) {
            $distance = $this->distance($query, $word, $allowed);
            if ($distance <= $allowed) {
                return 0.8 - 0.1 * $distance;
            }
        }

        // Typo in a partly typed word: compare with the word's start. A missing
        // or extra letter shifts the length, so try starts a little shorter
        // and longer than the query ("cybrp" -> "cyberp" in "cyberpunk").
        $best = $allowed + 1;
        $longest = min($wordLength - 1, $queryLength + $allowed);
        for ($length = max(1, $queryLength - $allowed); $length <= $longest; $length++) {
            $best = min($best, $this->distance($query, substr($word, 0, $length), $allowed));
        }

        return $best <= $allowed ? 0.65 - 0.1 * $best : 0.0;
    }

    private function allowedTypos(int $length): int
    {
        return match (true) {
            $length <= 3 => 0,
            $length <= 6 => 1,
            default => 2,
        };
    }

    /**
     * Optimal string alignment distance: insertions, deletions, substitutions
     * and swaps of two neighbouring letters each count as one edit. Stops early
     * once the distance is certain to exceed $limit.
     */
    private function distance(string $a, string $b, int $limit): int
    {
        $lengthA = strlen($a);
        $lengthB = strlen($b);

        $previousRow = null;
        $row = range(0, $lengthB);

        for ($i = 1; $i <= $lengthA; $i++) {
            $current = [$i];
            $rowMinimum = $i;

            for ($j = 1; $j <= $lengthB; $j++) {
                $cost = $a[$i - 1] === $b[$j - 1] ? 0 : 1;
                $value = min($row[$j] + 1, $current[$j - 1] + 1, $row[$j - 1] + $cost);

                if ($previousRow !== null && $j > 1 && $a[$i - 1] === $b[$j - 2] && $a[$i - 2] === $b[$j - 1]) {
                    $value = min($value, $previousRow[$j - 2] + 1);
                }

                $current[$j] = $value;
                $rowMinimum = min($rowMinimum, $value);
            }

            if ($rowMinimum > $limit) {
                return $limit + 1;
            }

            $previousRow = $row;
            $row = $current;
        }

        return $row[$lengthB];
    }

    /**
     * Lowercase ASCII words: "Pokémon: Let's Go!" -> ["pokemon", "lets", "go"].
     *
     * @return list<string>
     */
    private function words(string $text): array
    {
        $normalized = strtolower(Str::ascii($text));
        $normalized = str_replace("'", '', $normalized);
        $normalized = preg_replace('/[^a-z0-9]+/', ' ', $normalized) ?? '';

        return array_values(array_filter(explode(' ', $normalized), fn (string $word) => $word !== ''));
    }
}
