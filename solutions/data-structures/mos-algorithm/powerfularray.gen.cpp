// Test generator for Codeforces 86D Powerful Array: n, t <= 200000, 1 <= a_i <= 10^6,
// t queries 1 <= l <= r <= n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..12, t 1..12; by seed % 3: values 1..3 (many repeats), 1..10, or up to 10^6
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = t = 200000; by seed % 4: random values up to 10^6 and random ranges; values 1..20
//          (long runs of equal counts); every value 10^6 with mostly full-length queries
//          (answers up to 200000^2 * 10^6 = 4 * 10^16, needs 64-bit); or queries alternating between the
//          two ends ([1, 2], [n - 1, n], ...): about 2 * n * t moves if the queries are not sorted
// Edge cases:
//   1. statement sample 1 (answers 3, 6)
//   2. statement sample 2 (answers 20, 20, 20)
//   3. n = 1, t = 1, a = 10^6
//   4. every element 10^6, every query [1, n] repeated, then single points
//   5. all values distinct, queries shrinking from both ends (Mo pointers move left and right)
//   6. n = 3000, every value 10^6, query [1, n]: power 9 * 10^12 (a 32-bit count or power overflows)
//   7. n = 2, t = 10 (n < sqrt(t): a block size n / sqrt(t) rounds to 0 unless clamped to 1)
//   8. disjoint queries inside one block, the next one right of the window ([1, 1] then [3, 4] ...)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &a, const vector<pair<int, int>> &qs) {
    string out = to_string(a.size()) + " " + to_string(qs.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    for (auto &[l, r] : qs) out += to_string(l) + " " + to_string(r) + "\n";
    fputs(out.c_str(), stdout);
}

pair<int, int> random_range(int n) {
    int l = (int)rnd(1, n), r = (int)rnd(1, n);
    if (l > r) swap(l, r);
    return {l, r};
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 2, 1}, {{1, 2}, {1, 3}}); break;
        case 2: print({1, 1, 2, 2, 1, 3, 1, 1}, {{2, 7}, {1, 6}, {2, 7}}); break;
        case 3: print({1000000}, {{1, 1}}); break;
        case 4: print(vector<int>(7, 1000000), {{1, 7}, {1, 7}, {4, 4}, {1, 1}, {7, 7}, {2, 6}}); break;
        case 5: print({5, 1, 4, 2, 3, 6, 9, 8}, {{1, 8}, {2, 7}, {3, 6}, {4, 5}, {4, 4}, {1, 8}, {8, 8}, {1, 1}}); break;
        case 6: print(vector<int>(3000, 1000000), {{1, 3000}, {2, 3000}, {1, 1}}); break;
        case 7: print({2, 1}, {{1, 2}, {2, 2}, {1, 1}, {1, 2}, {2, 2}, {1, 1}, {1, 2}, {1, 2}, {2, 2}, {1, 1}}); break;
        case 8: print({1, 2, 3, 2, 1, 3, 3, 1, 2}, {{1, 1}, {3, 4}, {2, 2}, {5, 9}, {1, 3}, {6, 6}, {2, 5}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200000, t = 200000, kind = (int)(seed % 4);
        vector<int> a(n);
        for (int &x : a) x = kind == 0 ? (int)rnd(1, 1000000) : kind == 1 ? (int)rnd(1, 20) : 1000000;
        vector<pair<int, int>> qs(t);
        for (int i = 0; i < t; ++i)
            qs[i] = kind == 3 ? (i % 2 ? make_pair(n - 1, n) : make_pair(1, 2))
                    : kind == 2 && rnd(0, 3) ? make_pair((int)rnd(1, 10), (int)rnd(n - 10, n)) : random_range(n);
        print(a, qs);
        return 0;
    }
    int n = (int)rnd(1, 12), t = (int)rnd(1, 12), kind = (int)(seed % 3);
    int hi = kind == 0 ? 3 : kind == 1 ? 10 : 1000000;
    vector<int> a(n);
    for (int &x : a) x = (int)rnd(1, hi);
    vector<pair<int, int>> qs(t);
    for (auto &q : qs) q = random_range(n);
    print(a, qs);
    return 0;
}
