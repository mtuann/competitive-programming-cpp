// Test generator for CSES 1158 Book Shop (n <= 1000, x <= 10^5, 1 <= h_i, s_i <= 1000).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x", the n prices, the n page counts.
//   small  n <= 12, x <= 40, prices <= 15, pages <= 20 (the brute force tries all 2^n subsets)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000, x = 10^5; shape by seed % 3: 0 random books, 1 every price 1 (all books fit),
//          2 every price 1000 and pages 1000 (only 100 books fit)
// Edge cases:
//   1. one book that fits exactly (price = x)
//   2. one book more expensive than x (answer 0)
//   3. every book more expensive than x (answer 0)
//   4. the upward-loop trap: one book price 3, pages 5, x = 6 (answer 5, not 10)
//   5. the CSES sample (answer 13)
//   6. all books equal: 5 books price 4 pages 7, x = 13 (answer 21)
//   7. best pages per price is a trap: (6, 10), (5, 8), (5, 8), x = 10 (answer 16, not 10)
//   8. all books fit together (answer = total pages)
//   9. x = 1 with books of price 1 (only one can be bought)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &h, const vector<int> &s, int x) {
    cout << h.size() << ' ' << x << '\n';
    for (size_t i = 0; i < h.size(); ++i) cout << h[i] << (i + 1 < h.size() ? ' ' : '\n');
    for (size_t i = 0; i < s.size(); ++i) cout << s[i] << (i + 1 < s.size() ? ' ' : '\n');
}

bool edge(int k) {
    switch (k) {
        case 1: print({7}, {9}, 7); return true;
        case 2: print({8}, {9}, 7); return true;
        case 3: print({5, 9, 6}, {3, 4, 5}, 4); return true;
        case 4: print({3}, {5}, 6); return true;
        case 5: print({4, 8, 5, 3}, {5, 12, 8, 1}, 10); return true;
        case 6: print({4, 4, 4, 4, 4}, {7, 7, 7, 7, 7}, 13); return true;
        case 7: print({6, 5, 5}, {10, 8, 8}, 10); return true;
        case 8: print({1, 2, 3, 4}, {4, 3, 2, 1}, 40); return true;
        case 9: print({1, 1, 1}, {2, 9, 4}, 1); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> h, s;
    int x;
    if (mode == "max") {
        int shape = seed % 3;
        x = 100000;
        for (int i = 0; i < 1000; ++i) {
            h.push_back(shape == 0 ? (int)rnd(1, 1000) : shape == 1 ? 1 : 1000);
            s.push_back(shape == 2 ? 1000 : (int)rnd(1, 1000));
        }
    } else {
        int n = rnd(1, 12);
        x = rnd(1, 40);
        for (int i = 0; i < n; ++i) h.push_back(rnd(1, 15)), s.push_back(rnd(1, 20));
    }
    print(h, s, x);
    return 0;
}
