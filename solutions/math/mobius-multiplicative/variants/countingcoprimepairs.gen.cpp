// Test generator for CSES Counting Coprime Pairs: 1 <= n <= 10^5, 1 <= x_i <= 10^6.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..40; values 1..30 (many shared factors and duplicates) or 1..10^6, chosen per seed
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5; by seed % 4: uniform values in 1..10^6; 10^5 ones; products of small primes
//          (2..13, many divisors, cnt[d] large for many d); 1 and 10^6 and 999999 mixed with random values
// Edge cases:
//   1. the statement sample (19)
//   2. n = 1, x = 1 (0: no pair)
//   3. 1 1 (1: gcd(1, 1) = 1)
//   4. 6 10 15 (0: no coprime pair, although the gcd of all three is 1)
//   5. 2 3 4 6 9 12 (4: the worked example; the pair 6, 12 lies under d = 2, 3 and 6)
//   6. five equal values 2 (0)
//   7. 10^6, 999999, 1 (3: consecutive numbers are coprime)
//   8. 10^5 ones (4999950000 = C(10^5, 2): 64-bit answer)
//   9. 50000 ones and 50000 twos (3749975000)
//  10. 2 3 5 7 11 13 30030 (15 = C(6, 2): 30030 = 2*3*5*7*11*13 shares a prime with every other value)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int>& a) {
    string out = to_string(a.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 == a.size() ? "\n" : " ");
    fputs(out.c_str(), stdout);
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: print({5, 4, 20, 1, 16, 17, 5, 15}); break;
            case 2: print({1}); break;
            case 3: print({1, 1}); break;
            case 4: print({6, 10, 15}); break;
            case 5: print({2, 3, 4, 6, 9, 12}); break;
            case 6: print(vector<int>(5, 2)); break;
            case 7: print({1000000, 999999, 1}); break;
            case 8: print(vector<int>(100000, 1)); break;
            case 9: {
                vector<int> a(100000, 1);
                for (int i = 50000; i < 100000; ++i) a[i] = 2;
                print(a);
                break;
            }
            case 10: print({2, 3, 5, 7, 11, 13, 30030}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int n = 100000;
        vector<int> a(n);
        const int ps[] = {2, 3, 5, 7, 11, 13};
        for (int& x : a) {
            switch (seed % 4) {
                case 0: x = rnd(1, 1000000); break;
                case 1: x = 1; break;
                case 2: {
                    long long v = 1;
                    for (int t = rnd(1, 12); t > 0; --t) {
                        int p = ps[rnd(0, 5)];
                        if (v * p <= 1000000) v *= p;
                    }
                    x = (int)v;
                    break;
                }
                default: {
                    int r = rnd(0, 9);
                    x = r == 0 ? 1 : r == 1 ? 1000000 : r == 2 ? 999999 : rnd(1, 1000000);
                }
            }
        }
        print(a);
        return 0;
    }
    int n = rnd(1, 40);
    int lim = seed % 2 ? 30 : 1000000;
    vector<int> a(n);
    for (int& x : a) x = rnd(1, lim);
    print(a);
    return 0;
}
