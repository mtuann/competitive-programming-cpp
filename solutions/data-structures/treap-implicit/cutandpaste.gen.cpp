// Test generator for CSES 2072 Cut and Paste (1 <= n, m <= 2 * 10^5, letters A-Z, 1 <= a <= b <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, the string, then m lines "a b".
//   small  1 <= n <= 10, 1 <= m <= 8, letters from A-E (repeats are likely, so a misplaced piece shows)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 2 * 10^5, random letters, shape by seed % 4: 0 random ranges; 1 always the whole string
//          (a = 1, b = n); 2 always a single character a = b = 1 (the string rotates); 3 long prefixes a = 1,
//          b random (deep splits at the left end)
// Edge cases:
//   1. the CSES sample
//   2. n = 1: the only character cut and pasted
//   3. cut the whole string (nothing changes)
//   4. cut a suffix (nothing changes)
//   5. cut a prefix (a rotation)
//   6. single characters, a = b, at both ends and in the middle
//   7. all letters different, a long sequence of operations (every misplaced piece shows)
//   8. all letters equal (the answer never changes)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const string& s, const vector<pair<int, int>>& ops) {
    cout << s.size() << ' ' << ops.size() << '\n' << s << '\n';
    for (auto [a, b] : ops) cout << a << ' ' << b << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print("AYBABTU", {{3, 5}, {3, 5}}); return true;
        case 2: print("Q", {{1, 1}, {1, 1}}); return true;
        case 3: print("ABCDE", {{1, 5}}); return true;
        case 4: print("ABCDE", {{3, 5}, {5, 5}}); return true;
        case 5: print("ABCDEF", {{1, 2}, {1, 3}}); return true;
        case 6: print("ABCDEF", {{1, 1}, {6, 6}, {3, 3}, {1, 1}}); return true;
        case 7: print("ABCDEFGHIJKLMNOPQRSTUVWXYZ", {{2, 7}, {10, 26}, {1, 13}, {5, 5}, {20, 25}, {3, 24}, {1, 1}, {14, 26}}); return true;
        case 8: print("ZZZZZZZ", {{2, 4}, {1, 7}, {6, 7}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    ios::sync_with_stdio(false);
    int n, m, letters;
    if (mode == "max") n = m = 200000, letters = 26;
    else n = (int)rnd(1, 10), m = (int)rnd(1, 8), letters = 5;
    string s(n, 'A');
    for (auto& c : s) c = char('A' + rnd(0, letters - 1));
    vector<pair<int, int>> ops;
    int shape = mode == "max" ? (int)(seed % 4) : 0;
    for (int i = 0; i < m; ++i) {
        int a, b;
        if (shape == 1) a = 1, b = n;
        else if (shape == 2) a = b = 1;
        else if (shape == 3) a = 1, b = (int)rnd(1, n);
        else {
            a = (int)rnd(1, n), b = (int)rnd(1, n);
            if (a > b) swap(a, b);
        }
        ops.push_back({a, b});
    }
    print(s, ops);
    return 0;
}
