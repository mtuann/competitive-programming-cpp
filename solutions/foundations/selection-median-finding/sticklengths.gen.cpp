// Test generator for CSES 1074 Stick Lengths (1 <= n <= 2e5, 1 <= p_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then p_1..p_n.
//   small  n = 1..9, values 1..20 (sometimes 1..3, many equal values)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 5: 0 random 1..1e9, 1 sorted, 2 all equal, 3 half 1 / half 1e9
//          (the largest answer, 99 999 999 900 000), 4 the killer input for a quickselect whose pivot
//          is the middle element of the range (about 3n^2/8 = 1.5e10 steps for that pivot rule)
// Edge cases:
//   1. n = 1 (answer 0)                    2. n = 2: 1 10 (any x in [1, 10] costs 9)
//   3. sample 2 3 1 5 2 (5)                4. all equal 7 7 7 7 (0)
//   5. sorted 1 2 3 4 5 6                  6. reverse 9 7 5 3 1
//   7. even n, two middle values far apart: 1 1 100 100 (any x in [1, 100] costs 198)
//   8. overflow: four 1s and four 1e9 (3 999 999 996 > 2^31)
//   9. the middle-pivot killer for n = 10, shifted to 1..10
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

// Adversary (McIlroy style): run three-way quickselect for rank k with pivot = middle of [lo, hi) on ids;
// the pivot always receives the smallest unused value, so every round removes only the pivot.
vector<long long> middle_pivot_killer(int n) {
    int k = n / 2;
    vector<int> id(n);
    iota(id.begin(), id.end(), 0);
    vector<long long> val(n, 0);
    long long next = 1;
    int lo = 0, hi = n;
    while (hi - lo > 1) {
        int pid = id[lo + (hi - lo) / 2];
        val[pid] = next++;
        int i = lo, gt = hi;
        while (i < gt) {
            if (id[i] == pid) ++i;
            else swap(id[i], id[--gt]);    // unassigned ids are "larger" than the pivot
        }
        if (k >= gt) lo = gt;
        else break;
    }
    for (int i = 0; i < n; ++i)
        if (val[i] == 0) val[i] = next++;
    return val;
}

bool edge(int k) {
    const long long G = 1000000000LL;
    switch (k) {
        case 1: print({5}); return true;
        case 2: print({1, 10}); return true;
        case 3: print({2, 3, 1, 5, 2}); return true;
        case 4: print({7, 7, 7, 7}); return true;
        case 5: print({1, 2, 3, 4, 5, 6}); return true;
        case 6: print({9, 7, 5, 3, 1}); return true;
        case 7: print({1, 1, 100, 100}); return true;
        case 8: print({1, G, 1, G, 1, G, 1, G}); return true;
        case 9: print(middle_pivot_killer(10)); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 200000;
        int shape = (int)(seed % 5);
        vector<long long> a(N);
        if (shape == 4) a = middle_pivot_killer(N);
        else
            for (int i = 0; i < N; ++i) {
                if (shape == 0) a[i] = rnd(1, 1000000000LL);
                else if (shape == 1) a[i] = i + 1;
                else if (shape == 2) a[i] = 123456789;
                else a[i] = i % 2 ? 1000000000LL : 1;
            }
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 9);
    long long hi = rnd(0, 2) == 0 ? 3 : 20;
    vector<long long> a(n);
    for (auto &x : a) x = rnd(1, hi);
    print(a);
    return 0;
}
