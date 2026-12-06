// Test generator for the topic's "longest light subarray" (Codeforces 279B Books with the page's
// limits: n <= 2e5, 0 <= a_i <= 1e9, K >= 0; the answer is the longest subarray with sum <= K).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n K", then a_1 .. a_n.
//   small  n <= 10 (readable); modes: values 1..9, values with zeros and K = 0 allowed, or values near
//          1e9 with K up to 4e9 (a window sum above 2^31 catches int overflow)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random a_i <= 1e9 and K, 1 K = 2e14 (everything fits,
//          answer n), 2 K = 0 without zeros (answer 0), 3 Books' own limits (n = 1e5, a_i <= 1e4)
// Edge cases:
//   1. n = 1, a_1 = K: the limit is reached exactly (answer 1)
//   2. n = 1, a_1 > K: the empty window (answer 0)
//   3. every element is larger than K (answer 0)
//   4. the whole array fits (answer n)
//   5. K = 0 with zeros in the array (answer: the longest run of zeros, 3)
//   6. a window sum equal to K in the middle (<= versus <)
//   7. values 1e9 with K = 3e9: window sums above 2^31 (answer 3)
//   8. the best window is at the right end of the array
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long K, const vector<long long> &a) {
    cout << a.size() << ' ' << K << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(5, {5}); return true;
        case 2: print(4, {5}); return true;
        case 3: print(3, {4, 9, 5, 7}); return true;
        case 4: print(15, {1, 2, 3, 4, 5}); return true;
        case 5: print(0, {0, 2, 0, 0, 0, 1, 0}); return true;
        case 6: print(6, {9, 2, 1, 3, 9, 1, 1}); return true;
        case 7: print(3 * B, {B, B, B, B, B}); return true;
        case 8: print(4, {5, 3, 6, 1, 1, 1, 1}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    long long K;
    if (mode == "max") {
        const long long B = 1000000000;
        int shape = seed % 4;
        int n = shape == 3 ? 100000 : 200000;
        for (int i = 0; i < n; ++i) a.push_back(shape == 3 ? rnd(1, 10000) : rnd(1, B));
        K = shape == 0 ? rnd(0, 1000 * B) : shape == 1 ? 200000 * B : shape == 2 ? 0 : rnd(1, B);
    } else {
        int n = rnd(1, 10);
        int m = rnd(0, 9);
        for (int i = 0; i < n; ++i)
            a.push_back(m < 2 ? rnd(100000000, 1000000000) : m < 4 ? rnd(0, 3) : rnd(1, 9));
        K = m < 2 ? rnd(1000000000, 4000000000LL) : m < 4 ? rnd(0, 5) : rnd(1, 20);
    }
    print(K, a);
    return 0;
}
