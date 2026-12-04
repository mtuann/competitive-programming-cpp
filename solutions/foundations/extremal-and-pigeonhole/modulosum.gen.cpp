// Test generator for Codeforces 577B Modulo Sum (1 <= n <= 1e6, 2 <= m <= 1e3, 0 <= a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", then a_1 .. a_n.
//   small  n <= 12, m <= 15; by seed % 3: random values 0..20, values near 1e9, or every value in the
//          same remainder class c (often NO when n < m)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 4: 0 n = 1e6, random m and values (YES by pigeonhole); 1 n = 999, m = 1000, every
//          value = 1 (mod 1000) (NO after the full O(n * m) DP); 2 n = 999, m = 1000, random values;
//          3 n = 1e6, m = 1000, every value 999999001 (= 1 mod 1000): without the n >= m shortcut the
//          DP does 1e9 steps
// Edge cases:
//   1. n = 1, m = 2, a = 0: the single element 0 is a valid subsequence (YES)
//   2. sample 2: n = 1, m = 6, a = 5 (NO): the empty subsequence does not count
//   3. n = 1, m = 2, a = 1 (NO): a DP updated in place reuses the item (1 + 1 = 2)
//   4. sample 1: 1 2 3, m = 5 (YES, 2 + 3) with n < m: "n < m means NO" is wrong
//   5. sample 3: 3 1 1 3, m = 6 (YES)
//   6. sample 4: six 5s, m = 6 (YES): n = m, the smallest n where pigeonhole applies
//   7. n = 999, m = 1000, all 1 (NO): n = m - 1 is not enough, the bound is tight
//   8. n = 1000, m = 1000, all 1 (YES): only the whole array works
//   9. n = 999, m = 1000, all 999999001 (NO): values above m, all in class 1
//  10. n = 2, m = 1000, a = 1e9 7 (YES): one element divisible by m
//  11. n = 5, m = 7, all 3 (NO): sums 3, 6, 9, 12, 15 miss every multiple of 7
//  12. n = 10, m = 1000, all 100 (YES): only all ten together
//  13. n = 1000, m = 999, all 1 (YES): n > m
//  14. n = 6, m = 1000, values 1 2 4 8 16 32 (NO): 63 different sums, none a multiple of 1000
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int m, const vector<long long> &a) {
    string out = to_string(a.size()) + " " + to_string(m) + "\n";
    for (size_t i = 0; i < a.size(); ++i) {
        out += to_string(a[i]);
        out += i + 1 < a.size() ? ' ' : '\n';
    }
    cout << out;
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(2, {0}); return true;
        case 2: print(6, {5}); return true;
        case 3: print(2, {1}); return true;
        case 4: print(5, {1, 2, 3}); return true;
        case 5: print(6, {3, 1, 1, 3}); return true;
        case 6: print(6, vector<long long>(6, 5)); return true;
        case 7: print(1000, vector<long long>(999, 1)); return true;
        case 8: print(1000, vector<long long>(1000, 1)); return true;
        case 9: print(1000, vector<long long>(999, 999999001)); return true;
        case 10: print(1000, {B, 7}); return true;
        case 11: print(7, vector<long long>(5, 3)); return true;
        case 12: print(1000, vector<long long>(10, 100)); return true;
        case 13: print(999, vector<long long>(1000, 1)); return true;
        case 14: print(1000, {1, 2, 4, 8, 16, 32}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    vector<long long> a;
    int m;
    if (mode == "max") {
        int shape = (int)(seed % 4);
        if (shape == 0) {
            m = (int)rnd(2, 1000);
            for (int i = 0; i < 1000000; ++i) a.push_back(rnd(0, B));
        } else if (shape == 1) {
            m = 1000;
            for (int i = 0; i < 999; ++i) a.push_back(1000 * rnd(0, B / 1000 - 1) + 1);
        } else if (shape == 2) {
            m = 1000;
            for (int i = 0; i < 999; ++i) a.push_back(rnd(0, B));
        } else {
            m = 1000;
            a.assign(1000000, 999999001);
        }
    } else {
        int n = (int)rnd(1, 12);
        m = (int)rnd(2, 15);
        int shape = (int)(seed % 3);
        long long c = rnd(1, m - 1);
        for (int i = 0; i < n; ++i) {
            if (shape == 0) a.push_back(rnd(0, 20));
            else if (shape == 1) a.push_back(rnd(B - 50, B));
            else a.push_back(m * rnd(0, 50) + c);
        }
    }
    print(m, a);
    return 0;
}
