// Stress test: BinaryTrieXor vs a plain multiset scanned in full, on random operations and widths.
#define main template_demo_main
#include "binary-trie-xor.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>

int main() {
    mt19937_64 rng(12345);
    // edge cases: empty trie, a single value, x = 0, the largest value of the width, duplicates
    {
        BinaryTrieXor t(2);
        assert(t.empty() && t.max_xor_value(5) == -1 && t.min_xor_value(5) == -1);
        assert(t.count_xor_less(3, 7) == 0 && !t.erase_one(3) && t.count_value(3) == 0);
        t.insert(7);
        t.insert(7);
        assert(t.max_xor_value(0) == 7 && t.min_xor_value(7) == 0 && t.count_value(7) == 2);
        assert(t.erase_one(7) && t.count_value(7) == 1 && !t.empty());
        assert(t.erase_one(7) && t.empty() && t.max_xor_value(1) == -1);
        // dead branch: node exists, count 0
        t.insert(4);
        t.erase_one(4);
        t.insert(1);
        assert(t.max_xor_value(0) == 1 && t.min_xor_value(4) == 5);
    }
    {
        // the page's worked example: {5, 2, 6}, query 3; erase 5; query 3
        BinaryTrieXor t(2);
        t.insert(5), t.insert(2), t.insert(6);
        assert(t.max_xor_value(3) == 6);
        assert(t.trie.size() == 9);  // root + 8 created nodes
        t.erase_one(5);
        assert(t.max_xor_value(3) == 5 && t.min_xor_value(3) == 1 && t.count_xor_less(3, 5) == 1);
        // full width 31 bits (max_bit = 30)
        BinaryTrieXor w(30);
        w.insert(0);
        w.insert((1 << 30) | 5);
        assert(w.max_xor_value((1 << 30) - 1) == (int)((1LL << 31) - 1) - 5);
        assert(w.count_xor_less(0, (1 << 30)) == 1);
    }
    for (int round = 0; round < 3000; ++round) {
        int max_bit = (int)(rng() % 5);  // widths 1..5 bits
        int lim = 1 << (max_bit + 1);
        BinaryTrieXor t(max_bit);
        map<int, int> ms;
        int ops = 1 + (int)(rng() % 40);
        for (int op = 0; op < ops; ++op) {
            int type = (int)(rng() % 6);
            int x = (int)(rng() % lim);
            if (type <= 1) {
                t.insert(x);
                ++ms[x];
            } else if (type == 2) {
                bool had = ms.count(x) && ms[x] > 0;
                assert(t.erase_one(x) == had);
                if (had && --ms[x] == 0) ms.erase(x);
            } else {
                int best = -1, worst = -1, less = 0, k = (int)(rng() % lim);
                for (auto [y, c] : ms) {
                    best = max(best, x ^ y);
                    worst = worst == -1 ? (x ^ y) : min(worst, x ^ y);
                    if ((x ^ y) < k) less += c;
                }
                assert(t.max_xor_value(x) == best);
                assert(t.min_xor_value(x) == worst);
                assert(t.count_xor_less(x, k) == less);
                assert(t.count_value(x) == (ms.count(x) ? ms[x] : 0));
                assert(t.empty() == ms.empty());
            }
        }
        assert((int)t.trie.size() <= 1 + (max_bit + 1) * ops);
    }
    cout << "binary-trie-xor: all tests passed\n";
    return 0;
}
