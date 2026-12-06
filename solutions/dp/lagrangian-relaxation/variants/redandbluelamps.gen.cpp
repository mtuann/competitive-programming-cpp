// Test generator for AtCoder ABC218 H - Red and Blue Lamps
// (2 <= N <= 2*10^5, 1 <= R <= N - 1, 1 <= A_i <= 10^9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N R", then A_1 .. A_{N-1}.
//   small  N <= 10, A_i <= 3 (many ties) or A_i <= 10^9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2*10^5; shape by seed % 3: random A and R, all A = 10^9 with R = N / 2,
//          A alternating 10^9 / 1 with R = N / 3
// Edge cases (N <= 3000 so the brute force runs on all of them):
//   1. N = 2, R = 1, A = 10^9 (answer 10^9)
//   2. N = 3, R = 1, A = 1 1
//   3. N = 3, R = 2 (more red than blue: the colors are swapped)
//   4. N = 5, R = 2, all A = 7
//   5. N = 6, R = 3, all A = 7
//   6. N = 2000, R = 1000, all A = 10^9 (answer 1999 * 10^9, needs 64 bits)
//   7. N = 3000, R = 1500, random A up to 10^9
//   8. N = 3000, R = 1
//   9. N = 3000, R = 2999
//  10. N = 3000, R = 1000, A alternating 10^9 / 1 (f(R + 1) - f(R) = f(R) - f(R - 1): the tie-break decides)
//  11. N = 2999, R = 1499, A_i = i (increasing)
//  12. N = 7, R = 3, A = 5 1 5 1 5 1
//  13. N = 1000, R = 333, all A = 1
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed * 1000003 + 7);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    int n = 0;
    long long r = 0;
    vector<long long> a;
    if (mode == "edge") {
        auto all = [&](int nn, long long rr, long long v) { n = nn, r = rr, a.assign(n - 1, v); };
        switch (seed) {
            case 1: all(2, 1, 1000000000); break;
            case 2: all(3, 1, 1); break;
            case 3: n = 3, r = 2, a = {4, 9}; break;
            case 4: all(5, 2, 7); break;
            case 5: all(6, 3, 7); break;
            case 6: all(2000, 1000, 1000000000); break;
            case 7: all(3000, 1500, 0); for (auto& x : a) x = rnd(1, 1000000000); break;
            case 8: all(3000, 1, 0); for (auto& x : a) x = rnd(1, 1000000000); break;
            case 9: all(3000, 2999, 0); for (auto& x : a) x = rnd(1, 1000000000); break;
            case 10: all(3000, 1000, 0); for (size_t i = 0; i < a.size(); ++i) a[i] = i % 2 ? 1 : 1000000000; break;
            case 11: all(2999, 1499, 0); for (size_t i = 0; i < a.size(); ++i) a[i] = i + 1; break;
            case 12: n = 7, r = 3, a = {5, 1, 5, 1, 5, 1}; break;
            case 13: all(1000, 333, 1); break;
            default: return 3;
        }
    } else if (mode == "max") {
        n = 200000;
        a.assign(n - 1, 0);
        int shape = seed % 3;
        if (shape == 0) {
            r = rnd(1, n - 1);
            for (auto& x : a) x = rnd(1, 1000000000);
        } else if (shape == 1) {
            r = n / 2;
            for (auto& x : a) x = 1000000000;
        } else {
            r = n / 3;
            for (size_t i = 0; i < a.size(); ++i) a[i] = i % 2 ? 1 : 1000000000;
        }
    } else {
        n = (int)rnd(2, 10);
        r = rnd(1, n - 1);
        long long v = seed % 2 ? 3 : 1000000000;
        a.assign(n - 1, 0);
        for (auto& x : a) x = rnd(1, v);
    }
    cout << n << ' ' << r << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << " \n"[i + 1 == a.size()];
    return 0;
}
