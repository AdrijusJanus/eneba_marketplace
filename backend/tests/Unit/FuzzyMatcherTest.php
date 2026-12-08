<?php

namespace Tests\Unit;

use App\Services\Search\FuzzyMatcher;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class FuzzyMatcherTest extends TestCase
{
    private const NAMES = [
        1 => 'The Witcher 3: Wild Hunt',
        2 => 'Space Raiders',
        3 => 'Farm Life Simulator',
        4 => 'Pokémon Arena',
        5 => 'Space Raiders: Deluxe Collector\'s Edition',
        6 => 'Cyberpunk Racing',
    ];

    /**
     * @return array<int, int>
     */
    private function matchIds(string $query): array
    {
        return array_keys((new FuzzyMatcher)->rank($query, self::NAMES));
    }

    /**
     * @return array<string, array{string, int}>
     */
    public static function findsProduct(): array
    {
        return [
            'exact name' => ['Space Raiders', 2],
            'different case' => ['SPACE raiders', 2],
            'start of a word' => ['witch', 1],
            'partial words' => ['spa rai', 2],
            'inside a word' => ['punk', 6],
            'missing letter' => ['witcer', 1],
            'extra letter' => ['witchher', 1],
            'wrong letter' => ['wotcher', 1],
            'swapped letters' => ['sapce', 2],
            'two typos in a long word' => ['simulatr farm', 3],
            'typo while still typing' => ['cybrp', 6],
            'without accents' => ['pokemon', 4],
            'without spaces' => ['spaceraiders', 2],
            'word order' => ['hunt witcher', 1],
        ];
    }

    #[DataProvider('findsProduct')]
    public function test_finds_product(string $query, int $expectedId): void
    {
        $this->assertContains($expectedId, $this->matchIds($query));
    }

    public function test_every_word_must_match(): void
    {
        $this->assertSame([], $this->matchIds('space farm'));
    }

    public function test_short_words_must_be_typed_correctly(): void
    {
        // "lfe" is 3 letters, so no typo is allowed and it must not match "Life".
        $this->assertNotContains(3, $this->matchIds('lfe'));
    }

    public function test_unrelated_queries_match_nothing(): void
    {
        $this->assertSame([], $this->matchIds('zombie'));
        $this->assertSame([], $this->matchIds('%$#'));
        $this->assertSame([], $this->matchIds('   '));
    }

    public function test_closer_matches_rank_higher(): void
    {
        // Exact words beat typos, and shorter names beat longer ones.
        $this->assertSame([2, 5], $this->matchIds('space raiders'));
        $this->assertSame(2, $this->matchIds('spce raiders')[0]);
    }
}
