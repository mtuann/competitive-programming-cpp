// Test generator for Codeforces 165E Compatible Numbers: n <= 10^6 integers, 1 <= a_i <= 4*10^6.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..8, values 1..31 (many compatible pairs, many repeats)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^6; by seed % 4: uniform values in 1..4*10^6; values with 20-21 set bits (almost
//          every answer is -1); a mix of single bits and their complements; the distinct values 1..10^6
// Edge cases:
//   1-3. the three statement samples
//   4. n = 1 (always -1)
//   5. all equal values (-1 everywhere, a value is never compatible with itself)
//   6. the largest value 4*10^6 next to its complement inside 22 bits
//   7. all single bits 1, 2, 4, ..., 2^21
//   8. 1 2 3: 1 and 2 are partners, 3 has none (a value is never its own partner)
//   9. 2^21 and 2^21 - 1: the only partners need all 22 bits (a 21-bit universe misses them)
//  10. 1 and the maximum 4*10^6 (even): the smallest and largest values are partners
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const int MAXV = 4000000;

void print(const vector<int> &a) {
    string out = to_string(a.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 == a.size() ? "\n" : " ");
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print({90, 36}); break;
        case 2: print({3, 6, 3, 6}); break;
        case 3: print({10, 6, 9, 8, 2}); break;
        case 4: print({7}); break;
        case 5: print({5, 5, 5, 5}); break;
        case 6: print({MAXV, ((1 << 22) - 1) ^ MAXV, MAXV, 1}); break;
        case 7: {
            vector<int> a;
            for (int b = 0; b < 22; ++b) a.push_back(1 << b);
            print(a);
            break;
        }
        case 8: print({1, 2, 3}); break;
        case 9: print({1 << 21, (1 << 21) - 1, 3}); break;
        case 10: print({1, MAXV}); break;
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
        int n = 1000000, kind = seed % 4;
        vector<int> a(n);
        int idx = 0;
        for (int &x : a) {
            ++idx;
            if (kind == 3) x = idx;
            else if (kind == 0) x = (int)rnd(1, MAXV);
            else if (kind == 1) {
                do x = ((1 << 22) - 1) ^ (1 << rnd(0, 21)) ^ (rnd(0, 1) << rnd(0, 21));
                while (x < 1 || x > MAXV);
            } else {
                int b = 1 << rnd(0, 21);
                x = rnd(0, 1) ? b : ((1 << 22) - 1) ^ b;
                if (x > MAXV) x = b;
            }
        }
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 8);
    vector<int> a(n);
    for (int &x : a) x = (int)rnd(1, 31);
    print(a);
    return 0;
}
