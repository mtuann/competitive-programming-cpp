// Test generator for Codeforces 439D Devu and his Brother (n, m <= 1e5, 1 <= a_i, b_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", then a, then b.
//   small  n, m <= 6; values up to 12 (readable, many ties and flat stretches of f),
//          or up to 1e9 in one test of four (large answers, huge search range)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 1e5; the shape depends on seed % 4:
//          0 random values, 1 every a_i = 1 and every b_i = 1e9 (answer 1e14 - 1e5),
//          2 already fine (every a_i >= every b_i, answer 0), 3 a and b equal random arrays
// Edge cases:
//   1. n = m = 1, a = b = 1: the smallest input (answer 0)
//   2. n = m = 1, a = 1, b = 1e9: one huge gap (answer 999999999)
//   3. already satisfied: min(a) = 5 > max(b) = 3 (answer 0)
//   4. min(a) = max(b) exactly (answer 0)
//   5. all values equal (answer 0)
//   6. five a_i = 1, five b_i = 1e9: the answer 4999999995 overflows int
//   7. the page's worked example a = 2 9 10, b = 5 6 12 (answer 10, flat minimum at x = 6..9)
//   8. flat minimum over a long range: a = 1 1, b = 1e9 1e9 (every x in [1, 1e9] costs the same)
//   9. a has one tiny value, b one huge value, the rest already fine (answer 1e9 - 1)
//  10. n = 1, m = 6: the minimum sits at an end of the search range
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a, const vector<long long> &b) {
    cout << a.size() << ' ' << b.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
    for (size_t i = 0; i < b.size(); ++i) cout << b[i] << (i + 1 < b.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({1}, {1}); return true;
        case 2: print({1}, {B}); return true;
        case 3: print({5, 7, 9}, {1, 3, 2}); return true;
        case 4: print({4, 6}, {4, 1, 2}); return true;
        case 5: print({7, 7, 7}, {7, 7}); return true;
        case 6: print({1, 1, 1, 1, 1}, {B, B, B, B, B}); return true;
        case 7: print({2, 9, 10}, {5, 6, 12}); return true;
        case 8: print({1, 1}, {B, B}); return true;
        case 9: print({1, B, B}, {B, 1, 1}); return true;
        case 10: print({3}, {1, 2, 3, 4, 5, 6}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a, b;
    if (mode == "max") {
        const int N = 100000;
        const long long B = 1000000000;
        int shape = seed % 4;
        for (int i = 0; i < N; ++i) {
            if (shape == 0) a.push_back(rnd(1, B)), b.push_back(rnd(1, B));
            else if (shape == 1) a.push_back(1), b.push_back(B);
            else if (shape == 2) a.push_back(rnd(B / 2, B)), b.push_back(rnd(1, B / 2));
            else a.push_back(rnd(1, B));
        }
        if (shape == 3) b = a;
    } else {
        int n = (int)rnd(1, 6), m = (int)rnd(1, 6);
        long long V = rnd(0, 3) == 0 ? 1000000000 : 12;
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, V));
        for (int i = 0; i < m; ++i) b.push_back(rnd(1, V));
    }
    print(a, b);
    return 0;
}
