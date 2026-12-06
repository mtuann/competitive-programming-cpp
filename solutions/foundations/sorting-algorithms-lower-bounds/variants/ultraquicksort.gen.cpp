// Test generator for Kattis Ultra-QuickSort (1 <= n <= 5e5, distinct 0 <= a[i] <= 999 999 999).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then one value per line.
//   small  n = 1..10, distinct values from 0..20 (sometimes 0..1e9)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5e5; shape by seed % 4: 0 random, 1 sorted (answer 0), 2 reverse sorted
//          (n(n-1)/2 = 124 999 750 000, far above 2^31), 3 sorted with 1000 random swaps of neighbors
// Edge cases:
//   1. n = 1 (0)                          2. n = 2 sorted: 0 999999999 (0)
//   3. n = 2 reversed: 999999999 0 (1)    4. sample 1: 9 1 0 5 4 (6)
//   5. sample 2: 1 2 3 (0)                6. reverse 10..1 (45)
//   7. 0 and 1e9 - 1 at the ends of a reverse run: 999999999 5 4 3 2 1 0 (21)
//   8. overflow: n = 65 538 reverse sorted, 65 538 * 65 537 / 2 = 2 147 581 953 > 2^31 - 1
//   9. one value out of place: 2 3 4 5 6 7 1 (6)      10. alternating 1 0 3 2 5 4 7 6 (4)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    string out = to_string(a.size()) + '\n';
    for (long long x : a) out += to_string(x) + '\n';
    cout << out;
}

vector<long long> distinct(int n, long long hi) {
    vector<long long> v;
    if (hi < 4LL * n) {                               // small range: shuffle all values, take n
        v.resize(hi + 1);
        iota(v.begin(), v.end(), 0);
        shuffle(v.begin(), v.end(), rng);
        v.resize(n);
    } else {
        vector<long long> s;
        while ((int)s.size() < n) {
            for (int i = (int)s.size(); i < n + n / 8 + 8; ++i) s.push_back(rnd(0, hi));
            sort(s.begin(), s.end());
            s.erase(unique(s.begin(), s.end()), s.end());
        }
        shuffle(s.begin(), s.end(), rng);
        s.resize(n);
        v = s;
    }
    return v;
}

bool edge(int k) {
    const long long M = 999999999LL;
    vector<long long> a;
    switch (k) {
        case 1: a = {42}; break;
        case 2: a = {0, M}; break;
        case 3: a = {M, 0}; break;
        case 4: a = {9, 1, 0, 5, 4}; break;
        case 5: a = {1, 2, 3}; break;
        case 6: for (int v = 10; v >= 1; --v) a.push_back(v); break;
        case 7: a = {M, 5, 4, 3, 2, 1, 0}; break;
        case 8: for (int v = 65538; v >= 1; --v) a.push_back(v); break;
        case 9: a = {2, 3, 4, 5, 6, 7, 1}; break;
        case 10: a = {1, 0, 3, 2, 5, 4, 7, 6}; break;
        default: return false;
    }
    print(a);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 500000;
        vector<long long> a = distinct(n, 999999999LL);
        int shape = (int)(seed % 4);
        if (shape == 1) sort(a.begin(), a.end());
        if (shape == 2) sort(a.rbegin(), a.rend());
        if (shape == 3) {
            sort(a.begin(), a.end());
            for (int t = 0; t < 1000; ++t) {
                int i = (int)rnd(0, n - 2);
                swap(a[i], a[i + 1]);
            }
        }
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 10);
    print(distinct(n, rnd(0, 2) ? 20 : 999999999LL));
    return 0;
}
