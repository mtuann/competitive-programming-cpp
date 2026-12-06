// Test generator for Library Checker Min Plus Convolution (Convex and Arbitrary):
// 1 <= N, M <= 524288, 0 <= a_i, b_j <= 10^9, a convex (a[i+1] - a[i] <= a[i+2] - a[i+1]). Prints "N M", a, b.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N, M <= 8, values <= 30 (many ties), a convex from sorted random slopes; readable when it fails
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 524288; shape by seed % 5: 0 random convex a (slopes in about [-3800, 3800]) and random b;
//          1 a constant (every entry of a row ties) and random b; 2 a linear (equal slopes) and b decreasing;
//          3 a with one kink 0 ... 0 then a steep line, b increasing; 4 N = 524288, M = 1 then by parity N = 1 (one-column / one-row matrix)
// Edge cases:
//   1. N = M = 1
//   2. the official sample (4 5 / 3 1 0 3 / 5 1 3 3 2)
//   3. N = 1: c = a[0] + b
//   4. M = 1: c = a + b[0]
//   5. a constant (all slopes 0): ties everywhere, the leftmost minimum must still be found
//   6. a linear decreasing (equal slopes) and b all equal
//   7. every value 10^9: answers 2 * 10^9, just below the 32-bit limit 2147483647
//   8. the official hack test (N = 17, M = 8): b is flat then drops at the end
//   9. a = 0 0 0 10^9 (one steep step), b decreasing: the minimum column jumps
//  10. N = 2, M = 7 with b zigzag (b not convex: only a may be convex)
//  11. N = 4, M = 9: b[j] + INF outside the band (a big finite infinity) makes SMAWK answer c[4] = 3 instead of 2
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long>& a, const vector<long long>& b) {
    string out = to_string(a.size()) + ' ' + to_string(b.size()) + '\n';
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 == a.size() ? '\n' : ' ');
    for (size_t j = 0; j < b.size(); ++j) out += to_string(b[j]) + (j + 1 == b.size() ? '\n' : ' ');
    cout << out;
}

// Convex sequence of length n from sorted slopes in [-s, s], shifted so that its minimum is lo; capped at cap.
vector<long long> convex(int n, long long s, long long lo, long long cap) {
    while (true) {
        vector<long long> slope(n);
        for (auto& x : slope) x = rnd(-s, s);
        sort(slope.begin(), slope.end());
        vector<long long> a(n);
        a[0] = 0;
        for (int i = 1; i < n; ++i) a[i] = a[i - 1] + slope[i];
        long long mn = *min_element(a.begin(), a.end());
        for (auto& x : a) x += lo - mn;
        if (*max_element(a.begin(), a.end()) <= cap) return a;
        s = max(1LL, s * 9 / 10);
    }
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({7}, {5}); return true;
        case 2: print({3, 1, 0, 3}, {5, 1, 3, 3, 2}); return true;
        case 3: print({4}, {9, 2, 7, 0, 3}); return true;
        case 4: print({6, 2, 0, 1, 5}, {3}); return true;
        case 5: print({4, 4, 4, 4, 4}, {3, 1, 4, 1, 5, 9}); return true;
        case 6: print({20, 15, 10, 5, 0}, {2, 2, 2, 2}); return true;
        case 7: print({B, B, B}, {B, B, B, B}); return true;
        case 8: print({1, 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56, 67, 79, 92, 106, 121},
                      {100000, 100000, 100000, 100000, 100000, 100000, 100000, 2}); return true;
        case 9: print({0, 0, 0, B}, {9, 7, 5, 3, 1}); return true;
        case 10: print({1, 0}, {5, 0, 6, 1, 7, 2, 8}); return true;
        case 11: print({1, 0, 0, 3}, {17, 0, 2, 2, 2, 12, 5, 9, 15}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    if (mode == "max") {
        int N = 524288, M = 524288;
        vector<long long> a, b;
        int shape = seed % 5;
        if (shape == 4) {
            if ((seed / 5) % 2) N = 1;
            else M = 1;
        }
        if (shape == 0 || shape == 4) a = convex(N, 3800, rnd(0, 1000), B);
        else if (shape == 1) a.assign(N, rnd(0, B));
        else if (shape == 2) {
            long long s = rnd(0, 1900);
            for (int i = 0; i < N; ++i) a.push_back(B - s * i);
        } else {
            int k = rnd(1, N - 1);
            long long s = B / (N - k);                       // a[N - 1] = (N - k) * s <= 10^9
            for (int i = 0; i < N; ++i) a.push_back(i < k ? 0 : (long long)(i - k + 1) * s);
        }
        b.resize(M);
        for (auto& x : b) x = rnd(0, B);
        if (shape == 2) sort(b.rbegin(), b.rend());
        if (shape == 3) sort(b.begin(), b.end());
        print(a, b);
        return 0;
    }
    int N = rnd(1, 8), M = rnd(1, 8);
    vector<long long> a = convex(N, rnd(0, 6), rnd(0, 5), 30), b(M);
    for (auto& x : b) x = rnd(0, 30);
    print(a, b);
    return 0;
}
