// Test generator for Kattis Final Exam: 1 <= n_a, n_b, n_c <= 3e5, lengths 1..3e7.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n_a n_b n_c", then the three piles.
//   small  piles of 1..8 lengths; by seed: values 1..30, or legs/hypotenuses of triples with c <= 100
//          (many hits, with repeats), or values 1..3e7 (few hits)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n_a = n_b = n_c = 3e5; by seed % 4: uniform lengths 1..3e7; legs and hypotenuses of
//          random triples (many hits); every length 3, 4 or 5 (the answer 2 * 1e5^3 = 2e15);
//          A and B uniform, C = 3e7 everywhere (the enumeration runs to the limit)
// Edge cases:
//   1. the statement sample (4)
//   2. all piles {1} (0)
//   3. A = {5}, B = {4}, C = {3}: the hypotenuse is in the wrong pile (0)
//   4. A = {3, 4}, B = {3, 4}, C = {5}: both leg orders count (2)
//   5. non-primitive triples only: A = {6, 9, 10}, B = {8, 12, 24}, C = {10, 15, 26} (3)
//   6. the largest triple: (18e6, 24e6, 3e7), 3 * 10^7 = 6e6 * 5
//   7. a primitive triple near the limit: m = 5477, n = 2 (c = 29997533)
//   8. legs longer than every hypotenuse: A = {20, 3}, B = {21, 4}, C = {5} (1)
//   9. 3e5 copies each of 3, 4, 5: the answer 2.7e16 needs long long
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const int LIM = 30000000;

void print(const vector<int> &a, const vector<int> &b, const vector<int> &c) {
    string out = to_string(a.size()) + " " + to_string(b.size()) + " " + to_string(c.size()) + "\n";
    for (const vector<int> *v : {&a, &b, &c})
        for (size_t i = 0; i < v->size(); ++i) out += to_string((*v)[i]) + (i + 1 < v->size() ? " " : "\n");
    fputs(out.c_str(), stdout);
}

// A random (not necessarily primitive) Pythagorean triple with hypotenuse <= cmax.
void random_triple(int cmax, int &a, int &b, int &c) {
    while (true) {
        long long m = rnd(2, 6000), n = rnd(1, m - 1), k = rnd(1, 50);
        long long cc = k * (m * m + n * n);
        if (cc > cmax) continue;
        a = (int)(k * (m * m - n * n)), b = (int)(k * 2 * m * n), c = (int)cc;
        return;
    }
}

bool edge(int k) {
    switch (k) {
        case 1: print({3, 4, 5}, {4, 3}, {5, 5, 3}); break;
        case 2: print({1}, {1}, {1}); break;
        case 3: print({5}, {4}, {3}); break;
        case 4: print({3, 4}, {3, 4}, {5}); break;
        case 5: print({6, 9, 10}, {8, 12, 24}, {10, 15, 26}); break;
        case 6: print({18000000, 24000000}, {24000000, 18000000}, {30000000}); break;
        case 7: print({5477 * 5477 - 4}, {2 * 5477 * 2}, {5477 * 5477 + 4}); break;
        case 8: print({20, 3}, {21, 4}, {5}); break;
        case 9: print(vector<int>(300000, 3), vector<int>(300000, 4), vector<int>(300000, 5)); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> p[3];
    if (mode == "max") {
        int n = 300000, shape = (int)(seed % 4);
        for (int t = 0; t < 3; ++t) p[t].resize(n);
        for (int i = 0; i < n; ++i) {
            if (shape == 0) for (int t = 0; t < 3; ++t) p[t][i] = (int)rnd(1, LIM);
            else if (shape == 1) {
                int a, b, c;
                random_triple(LIM, a, b, c);
                p[0][i] = rnd(0, 1) ? a : b, p[1][i] = rnd(0, 1) ? a : b, p[2][i] = c;
            } else if (shape == 2) for (int t = 0; t < 3; ++t) p[t][i] = (int)rnd(3, 5);
            else p[0][i] = (int)rnd(1, LIM), p[1][i] = (int)rnd(1, LIM), p[2][i] = LIM;
        }
        print(p[0], p[1], p[2]);
        return 0;
    }
    int mode2 = (int)(seed % 3);
    for (int t = 0; t < 3; ++t) {
        int len = (int)rnd(1, 8);
        for (int i = 0; i < len; ++i) {
            if (mode2 == 0) p[t].push_back((int)rnd(1, 30));
            else if (mode2 == 1) {
                int a, b, c;
                random_triple(100, a, b, c);
                int pick = (int)rnd(0, 2);
                p[t].push_back(pick == 0 ? a : pick == 1 ? b : c);
            } else p[t].push_back((int)rnd(1, LIM));
        }
    }
    print(p[0], p[1], p[2]);
    return 0;
}
