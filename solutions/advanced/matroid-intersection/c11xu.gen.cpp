// Test generator for VNOJ C11XU (4 <= N <= 2000, N divisible by 4, 1 <= M <= 10000, 1 <= a[i] <= M).
// Input: "N M", then the N coin types.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N in {4, 8, 12, 16, 20}, M in 1..6 (few types: many cycles and same-type envelopes)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2000; shape by seed % 4: 0 M = 10000 random, 1 M = 40 random (dense multigraph,
//          rank limited by the forest), 2 M = 10000 but only types 1..100 used, envelopes along a
//          cycle (g, g+1), (g+1, g+2) (many exchanges, every DSU/BFS pass sized by M),
//          3 M = 500, the two envelopes of a pair share one type
// Edge cases (small enough for the brute force):
//   1. N = 4, M = 1: every envelope holds two coins of one type (answer 0)
//   2. sample 1 of the statement
//   3. the same envelope repeated: two equal envelopes form a cycle (the pair rule hides it)
//   4. a triangle split across pairs: envelopes (1,2) (2,3) (3,1) plus fillers
//   5. all types distinct (every pair contributes one envelope: answer N / 2)
//   6. M = 10000 with large type numbers
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int m, const vector<int> &a) {
    string out = to_string(a.size()) + ' ' + to_string(m) + '\n';
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 == a.size() ? '\n' : ' ');
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print(1, {1, 1, 1, 1}); return true;
        case 2: print(3, {1, 2, 3, 3}); return true;
        case 3: print(3, {1, 2, 3, 3, 1, 2, 2, 2}); return true;
        case 4: print(3, {1, 2, 1, 1, 2, 3, 3, 3, 3, 1, 2, 2}); return true;
        case 5: {
            vector<int> a(16);
            for (int i = 0; i < 16; ++i) a[i] = i + 1;
            print(16, a);
            return true;
        }
        case 6: print(10000, {9999, 10000, 10000, 9998, 9998, 9999, 1, 10000}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> a;
    int m;
    if (mode == "max") {
        int n = 2000, shape = seed % 4;
        m = shape == 1 ? 40 : shape == 3 ? 500 : 10000;
        for (int i = 0, g = 0; i < n; i += 4, ++g) {
            if (shape == 2) {
                a.insert(a.end(), {g % 100 + 1, (g + 1) % 100 + 1, (g + 1) % 100 + 1, (g + 2) % 100 + 1});
            } else if (shape == 3) {
                int s = rnd(1, m);
                a.insert(a.end(), {s, (int)rnd(1, m), s, (int)rnd(1, m)});
            } else {
                for (int j = 0; j < 4; ++j) a.push_back(rnd(1, m));
            }
        }
    } else {
        int n = 4 * rnd(1, 5);
        m = rnd(1, 6);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, m));
    }
    print(m, a);
    return 0;
}
