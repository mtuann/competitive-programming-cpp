// Test generator for VNOJ POST2 (A cong B version 2): N <= 10^5, three arrays A, B, C of
// integers with |value| <= 50000; count triples with A_i + B_j = C_k.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 8; by seed % 3: values in [-5, 5] (many triples), in [-50000, 50000], or near the
//          ends of the range (sums that fall outside [-50000, 50000])
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 10^5; by seed % 4: uniform values; all A = B = 25000 and C = 50000 (answer 10^15,
//          one huge frequency, the worst case for FFT rounding); a few distinct values with
//          huge counts; A, B concentrated plus uniform noise
// Edge cases:
//   1. the statement sample (answer 4)
//   2. N = 1, a hit and a miss
//   3. A_i + B_j = -100000 or 100000 (sum outside the value range of C)
//   4. -50000 + 50000 = 0 and extreme values that do match
//   5. all zeros (answer N^3)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a, const vector<long long> &b, const vector<long long> &c) {
    string out = to_string(a.size()) + "\n";
    for (const auto *v : {&a, &b, &c})
        for (size_t i = 0; i < v->size(); ++i) out += to_string((*v)[i]) + (i + 1 < v->size() ? " " : "\n");
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print({-1, 1, 1}, {-1, 2, 3}, {2, 3, -2}); break;
        case 2: print({3}, {4}, {7}); break;
        case 3: print({-50000, 50000}, {-50000, 50000}, {-50000, 50000}); break;
        case 4: print({-50000, 50000, 0}, {50000, -50000, 50000}, {0, 50000, -50000}); break;
        case 5: print(vector<long long>(7, 0), vector<long long>(7, 0), vector<long long>(7, 0)); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n;
    vector<long long> a, b, c;
    if (mode == "max") {
        n = 100000;
        int kind = seed % 4;
        for (int i = 0; i < n; ++i) {
            if (kind == 0) {
                a.push_back(rnd(-50000, 50000)), b.push_back(rnd(-50000, 50000)), c.push_back(rnd(-50000, 50000));
            } else if (kind == 1) {
                a.push_back(25000), b.push_back(25000), c.push_back(50000);
            } else if (kind == 2) {
                a.push_back(rnd(-2, 2) * 20000), b.push_back(rnd(-2, 2) * 20000), c.push_back(rnd(-2, 2) * 20000);
            } else {
                bool noise = rng() % 4 == 0;
                a.push_back(noise ? rnd(-50000, 50000) : 12345), b.push_back(noise ? rnd(-50000, 50000) : -777);
                c.push_back(rng() % 2 ? 12345 - 777 : rnd(-50000, 50000));
            }
        }
        print(a, b, c);
        return 0;
    }
    n = (int)rnd(1, 8);
    int kind = seed % 3;
    for (auto *v : {&a, &b, &c})
        for (int i = 0; i < n; ++i)
            v->push_back(kind == 0 ? rnd(-5, 5) : kind == 1 ? rnd(-50000, 50000)
                         : (rng() % 2 ? rnd(-50000, -49995) : rnd(49995, 50000)));
    print(a, b, c);
    return 0;
}
