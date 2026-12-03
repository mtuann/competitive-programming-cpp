// Test generator for CSES Hamming Distance (input "n k", then n bit strings of length k; 2 <= n <= 2e4, 1 <= k <= 30).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 2..30, k in 1..8, a random bias toward '1' (so duplicates and near-duplicates happen)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e4, k = 30; by seed % 4: 0 uniform random strings, 1 random strings plus one forced pair at
//          distance 1 at the very end (found last), 2 all strings equal (answer 0 at once),
//          3 strings with few ones (sparse)
// Edge cases:
//   1. the CSES sample (answer 1)
//   2. n = 2, k = 1, equal strings (answer 0)
//   3. n = 2, k = 1, different strings (answer 1)
//   4. n = 2, k = 30, complementary strings (answer 30)
//   5. n = 3, k = 1: two strings must be equal (answer 0)
//   6. n = 4, k = 30: pairwise distance >= 10 except the last pair, which differs only in bit 29 (answer 1)
//   7. n = 5, k = 30, every string all ones (answer 0)
//   8. n = 2, k = 30, strings differing only in the last character (answer 1)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int k, const vector<string>& v) {
    cout << v.size() << ' ' << k << '\n';
    for (auto& s : v) cout << s << '\n';
}

string random_string(int k, int ones_in_ten) {
    string s(k, '0');
    for (auto& c : s) c = rnd(0, 9) < ones_in_ten ? '1' : '0';
    return s;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") {
        string z30(30, '0'), o30(30, '1');
        switch (seed) {
            case 1: print(6, {"110111", "001000", "100001", "101000", "101110"}); return 0;
            case 2: print(1, {"1", "1"}); return 0;
            case 3: print(1, {"0", "1"}); return 0;
            case 4: print(30, {z30, o30}); return 0;
            case 5: print(1, {"0", "1", "0"}); return 0;
            case 6: {
                string a = z30, b = z30, c = z30;
                for (int i = 0; i < 10; ++i) b[i] = '1';
                for (int i = 10; i < 20; ++i) c[i] = '1';
                string d = c;
                d[29] = '1';
                print(30, {a, b, c, d});
                return 0;
            }
            case 7: print(30, vector<string>(5, o30)); return 0;
            case 8: {
                string a = z30, b = z30;
                b[29] = '1';
                print(30, {a, b});
                return 0;
            }
            default: return 3;
        }
    }
    if (mode == "max") {
        int n = 20000, k = 30;
        vector<string> v(n);
        int shape = (int)(seed % 4);
        for (int i = 0; i < n; ++i) v[i] = shape == 2 ? string(k, '1') : random_string(k, shape == 3 ? 1 : 5);
        if (shape == 1) {                              // force one close pair at the very end
            v[n - 1] = v[n - 2];
            v[n - 1][rnd(0, k - 1)] ^= 1;
        }
        print(k, v);
        return 0;
    }
    int n = (int)rnd(2, 30), k = (int)rnd(1, 8), bias = (int)rnd(1, 9);
    vector<string> v(n);
    for (auto& s : v) s = random_string(k, bias);
    print(k, v);
    return 0;
}
