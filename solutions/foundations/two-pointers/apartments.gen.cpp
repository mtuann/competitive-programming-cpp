// Test generator for CSES 1084 Apartments (n, m <= 2e5, k <= 1e9, sizes <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m k", a_1 .. a_n, b_1 .. b_m.
//   small  n, m <= 8 (the brute force is exponential in m); small value ranges create ties and
//          near misses (|a - b| == k), where greedy matching bugs show up
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 2e5; shape by seed % 3: 0 random with k up to 1e9, 1 every value equal with
//          k = 0 (answer 2e5), 2 desired sizes all far below the apartments (answer 0)
// Edge cases:
//   1. n = m = 1, exact match with k = 0 (answer 1)
//   2. n = m = 1, |a - b| = k + 1 (answer 0)
//   3. n = m = 1, |a - b| = k exactly (answer 1)
//   4. k = 1e9 with sizes 1 and 1e9: a + k = 2e9 is close to the int limit (answer 2)
//   5. greedy order matters: a = 1 3, b = 2 4, k = 1 (answer 2)
//   6. all values equal, more applicants than apartments (answer 3)
//   7. more applicants than apartments, none fits (answer 0)
//   8. n = m = 8 interleaved values with k = 1
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void line(const vector<long long> &v) {
    for (size_t i = 0; i < v.size(); ++i) cout << v[i] << (i + 1 < v.size() ? ' ' : '\n');
}
void print(long long k, const vector<long long> &a, const vector<long long> &b) {
    cout << a.size() << ' ' << b.size() << ' ' << k << '\n';
    line(a);
    line(b);
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(0, {5}, {5}); return true;
        case 2: print(2, {5}, {8}); return true;
        case 3: print(3, {5}, {8}); return true;
        case 4: print(B, {1, B}, {B, 1}); return true;
        case 5: print(1, {1, 3}, {2, 4}); return true;
        case 6: print(0, {6, 6, 6, 6, 6}, {6, 6, 6}); return true;
        case 7: print(2, {1, 2, 3, 4}, {10, 20}); return true;
        case 8: print(1, {1, 3, 5, 7, 9, 11, 13, 15}, {2, 4, 6, 8, 10, 12, 14, 16}); return true;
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
    long long k;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 3;
        k = shape == 0 ? rnd(0, B) : shape == 1 ? 0 : 10;
        for (int i = 0; i < N; ++i) {
            a.push_back(shape == 0 ? rnd(1, B) : shape == 1 ? 777 : rnd(1, 1000));
            b.push_back(shape == 0 ? rnd(1, B) : shape == 1 ? 777 : rnd(B - 1000, B));
        }
    } else {
        int n = rnd(1, 8), m = rnd(1, 8);
        const long long his[] = {5, 10, 30, 1000000000};
        long long hi = his[rnd(0, 3)];
        k = hi < 1000000000 ? rnd(0, 3) : rnd(0, 1000000000);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, hi));
        for (int i = 0; i < m; ++i) b.push_back(rnd(1, hi));
    }
    print(k, a, b);
    return 0;
}
