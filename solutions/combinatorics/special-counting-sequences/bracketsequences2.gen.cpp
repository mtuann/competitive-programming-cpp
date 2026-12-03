// Test generator for CSES Bracket Sequences II (1 <= k <= n <= 1e6, the prefix has k brackets).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n" and the prefix.
//   small  n in [1, 24], k in [1, n]; the prefix is a random walk that stays >= 0 with probability 3/4
//          (otherwise uniform brackets, so invalid prefixes appear too)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 n = 1e6, k = 1 "("; 1 n = 1e6, k = 5e5 random valid walk;
//          2 n = 1e6, k = 1e6 - 2 valid walk with depth <= 2 (answer 1)
// Edge cases (each small enough for the brute force):
//   1. the sample 6 "(()" -> 2
//   2. n = 1, "(" -> 0 (odd length)
//   3. n = 2, ")" -> 0 (the prefix starts below zero)
//   4. n = 2, "()" -> 1 (k = n, complete and valid)
//   5. n = 4, "())(" -> 0 (dips below zero in the middle, ends at balance 0)
//   6. n = 6, "(((" -> 1 (balance equals the remaining length)
//   7. n = 6, "((((" -> 0 (balance above the remaining length)
//   8. n = 7, "(" -> 0 (odd n)
//   9. n = 2000, "(" -> C_1000-like count, many reductions
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// A walk of k brackets that never goes below 0 nor above cap ('(' at 0, ')' at cap, else random).
string valid_walk(int k, int cap = 1 << 30) {
    string s;
    int h = 0;
    for (int i = 0; i < k; ++i) {
        bool close = h == cap || (h > 0 && rng() % 2);
        s += close ? ')' : '(';
        h += close ? -1 : 1;
    }
    return s;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        const int N[] = {6, 1, 2, 2, 4, 6, 6, 7, 2000};
        const char* P[] = {"(()", "(", ")", "()", "())(", "(((", "((((", "(", "("};
        if (seed < 1 || seed > 9) return 3;
        cout << N[seed - 1] << '\n' << P[seed - 1] << '\n';
        return 0;
    }
    if (mode == "max") {
        const int n = 1000000;
        int shape = seed % 3;
        string s;
        if (shape == 0) s = "(";
        else if (shape == 1) s = valid_walk(n / 2);
        else s = valid_walk(n - 2, 2);
        cout << n << '\n' << s << '\n';
        return 0;
    }
    int n = (int)rnd(1, 24), k = (int)rnd(1, n);
    string s;
    if (rng() % 4) s = valid_walk(k);
    else for (int i = 0; i < k; ++i) s += rng() % 2 ? '(' : ')';
    cout << n << '\n' << s << '\n';
    return 0;
}
