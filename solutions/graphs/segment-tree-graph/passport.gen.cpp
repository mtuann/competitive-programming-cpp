// Test generator for Passport (JOI Spring Camp 2023): 2 <= N <= 2 * 10^5, L_i <= i <= R_i, 1 <= Q <= N,
// X_1 < X_2 < ... < X_Q.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N = 2..9, ranges of random width around i, Q = a random non-empty sorted set of starts
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2 * 10^5 (every country is a start); shape by (seed - 1) % 4: 0 random L in 1..i and R in i..N;
//          1 L = i - 1, R = i + 1 (answers near N / 2, long chains); 2 widths at most 5 on each side;
//          3 mostly [i, i] with one wide range every 1000 countries
// Edge cases:
//   1-4. the four statement samples
//   5. N = 2, both [1, 2]: every answer 1
//   6. N = 2, both [i, i]: every answer -1
//   7. N = 6, [i - 1, i + 1]: answers 5 4 4 4 4 5, reached only by chains of short ranges
//   8. N = 7, only country 4 has [1, 7], every other range is [i, i]: answers -1 -1 -1 1 -1 -1 -1
//   9. N = 8, country 1 covers 1..8 but no other range reaches 1: only X = 1 succeeds (answer 1)
//  10. N = 9, a Y shape: from 2..5 one chain goes left to 1 and another right to 9 (answers -1 6 6 6 5 -1 -1 -1 -1)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

void print(const vector<int> &L, const vector<int> &R, const vector<int> &X) {
    int n = (int)L.size();
    string out = to_string(n) + '\n';
    for (int i = 0; i < n; ++i) out += to_string(L[i]) + ' ' + to_string(R[i]) + '\n';
    out += to_string(X.size()) + '\n';
    for (int x : X) out += to_string(x) + '\n';
    fputs(out.c_str(), stdout);
}
vector<int> all_starts(int n) {
    vector<int> X(n);
    for (int i = 0; i < n; ++i) X[i] = i + 1;
    return X;
}

bool edge(int id) {
    switch (id) {
    case 1: print({1, 2, 2, 4}, {3, 4, 3, 4}, {1}); return true;
    case 2: print({1, 2, 2, 3, 1}, {5, 4, 3, 5, 5}, {3}); return true;
    case 3: print({1, 2, 1, 3, 5}, {1, 3, 5, 4, 5}, {1, 2, 3, 4, 5}); return true;
    case 4: print({1, 1, 3, 3}, {2, 2, 4, 4}, {1, 2, 3, 4}); return true;
    case 5: print({1, 1}, {2, 2}, {1, 2}); return true;
    case 6: print({1, 2}, {1, 2}, {1, 2}); return true;
    case 7: {
        vector<int> L, R;
        for (int i = 1; i <= 6; ++i) L.push_back(max(1, i - 1)), R.push_back(min(6, i + 1));
        print(L, R, all_starts(6));
        return true;
    }
    case 8: print({1, 2, 3, 1, 5, 6, 7}, {1, 2, 3, 7, 5, 6, 7}, all_starts(7)); return true;
    case 9: print({1, 2, 2, 3, 4, 5, 6, 7}, {8, 3, 4, 5, 6, 7, 8, 8}, all_starts(8)); return true;
    case 10: print({1, 1, 2, 3, 3, 6, 7, 8, 9}, {1, 3, 4, 5, 7, 7, 8, 9, 9}, all_starts(9)); return true;
    default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> L, R, X;
    if (mode == "max") {
        const int n = 200000;
        int shape = (int)((seed - 1) % 4 + 4) % 4;
        for (int i = 1; i <= n; ++i) {
            int l = i, r = i;
            if (shape == 0) l = rnd(1, i), r = rnd(i, n);
            else if (shape == 1) l = max(1, i - 1), r = min(n, i + 1);
            else if (shape == 2) l = max(1, i - rnd(0, 5)), r = min(n, i + rnd(0, 5));
            else if (i % 1000 == 0) l = rnd(1, i), r = rnd(i, n);
            L.push_back(l), R.push_back(r);
        }
        print(L, R, all_starts(n));
        return 0;
    }
    int n = rnd(2, 9), width = rnd(1, n);
    for (int i = 1; i <= n; ++i) L.push_back(max(1, i - rnd(0, width))), R.push_back(min(n, i + rnd(0, width)));
    for (int x = 1; x <= n; ++x)
        if (rnd(0, 1)) X.push_back(x);
    if (X.empty()) X.push_back(rnd(1, n));
    print(L, R, X);
    return 0;
}
