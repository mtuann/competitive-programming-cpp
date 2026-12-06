// Test generator for LeetCode 907 Sum of Subarray Minimums (stdin form: n, then a_1 .. a_n;
// 1 <= n <= 3e4, 1 <= a_i <= 3e4).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8; values 1..4 (many ties) in four tests out of five, else 1..30000
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 30000; shape by seed % 4: 0 random, 1 all equal to 30000 (only ties),
//          2 strictly increasing, 3 a valley (decreasing, then increasing)
// Edge cases:
//   1. n = 1, a = 1
//   2. n = 1, a = 30000
//   3. 2 2: strict on both sides counts [2, 2] twice (8 instead of 6)
//   4. all equal (6 times 5): every subarray has several minimums
//   5. strictly increasing 1..8
//   6. strictly decreasing 8..1
//   7. the first LeetCode sample 3 1 2 4 (17)
//   8. the second LeetCode sample 11 81 94 43 3 (444)
//   9. 1 2 1 2 1 2 1: equal minimums separated by larger values
//  10. n = 1001, all 30000 except 29999 in the middle: a[i] * (i - L) * (R - i) = 29999 * 501 * 501
//      overflows int
//  11. n = 3000, all 30000: the exact sum 30000 * 4501500 exceeds 1e9+7 (the modulo matters)
//  12. n = 2, 30000 1: the larger value owns only itself
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long V = 30000;
    vector<long long> a;
    switch (c) {
        case 1: a = {1}; break;
        case 2: a = {V}; break;
        case 3: a = {2, 2}; break;
        case 4: a = vector<long long>(6, 5); break;
        case 5: for (int i = 1; i <= 8; ++i) a.push_back(i); break;
        case 6: for (int i = 8; i >= 1; --i) a.push_back(i); break;
        case 7: a = {3, 1, 2, 4}; break;
        case 8: a = {11, 81, 94, 43, 3}; break;
        case 9: a = {1, 2, 1, 2, 1, 2, 1}; break;
        case 10: a = vector<long long>(1001, V); a[500] = V - 1; break;
        case 11: a = vector<long long>(3000, V); break;
        case 12: a = {V, 1}; break;
        default: return false;
    }
    print(a);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    if (mode == "max") {
        const int N = 30000;
        int shape = seed % 4;
        for (int i = 0; i < N; ++i) {
            if (shape == 0) a.push_back(rnd(1, 30000));
            else if (shape == 1) a.push_back(30000);
            else if (shape == 2) a.push_back(i + 1);
            else a.push_back(i < N / 2 ? N - 2 * i : 2 * (i - N / 2) + 1);
        }
    } else {
        int n = (int)rnd(1, 8);
        long long hi = rnd(0, 4) == 0 ? 30000 : 4;
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, hi));
    }
    print(a);
    return 0;
}
