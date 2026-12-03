// Test generator for Library Checker Bitwise AND Convolution (0 <= N <= 20, 0 <= a_i, b_i < 998244353).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then a_0..a_{2^N-1}, then b_0..b_{2^N-1}.
//   small  N <= 6, values in 0..9 or in the full range
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 20; shape by seed % 3: random full range, every value 998244352, sparse (8 nonzeros each)
// Edge cases:
//   1. the official sample: N = 3, a = 1..8, b = 9..16
//   2. N = 0 (one value each, the transform is the identity)
//   3. N = 0 with values 998244352 (the product needs 64 bits)
//   4. N = 1, a = 1 2, b = 3 4
//   5. the page's worked example: N = 2, a = 1 2 3 4, b = 4 3 2 1 (answer 59 20 17 4)
//   6. N = 5, every value 998244352 (x + y overflows a careless int; every sum wraps)
//   7. N = 4, all zeros
//   8. N = 4, a = 1 at mask 0 only (every product lands on c_0), b random
//   9. N = 4, a = 1 at the full mask only (the identity of the AND convolution), b random
//  10. N = 6, all ones (c_k = 3^(6 - popcount(k)))
//  11. N = 10, random full range
//  12. N = 8, values 0..2, mostly zeros
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

static constexpr long long MOD = 998244353;

static void print(int N, const vector<long long>& a, const vector<long long>& b) {
    cout << N << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 == a.size() ? '\n' : ' ');
    for (size_t i = 0; i < b.size(); ++i) cout << b[i] << (i + 1 == b.size() ? '\n' : ' ');
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto rnd = [&](long long r) { return static_cast<long long>(rng() % r); };
    auto random_array = [&](int N, long long range) {
        vector<long long> v(1 << N);
        for (auto& x : v) x = rnd(range);
        return v;
    };
    if (mode == "edge") {
        int N = 0;
        vector<long long> a, b;
        switch (seed) {
            case 1: N = 3; for (int i = 1; i <= 8; ++i) { a.push_back(i); b.push_back(i + 8); } break;
            case 2: N = 0; a = {5}; b = {7}; break;
            case 3: N = 0; a = {MOD - 1}; b = {MOD - 1}; break;
            case 4: N = 1; a = {1, 2}; b = {3, 4}; break;
            case 5: N = 2; a = {1, 2, 3, 4}; b = {4, 3, 2, 1}; break;
            case 6: N = 5; a.assign(32, MOD - 1); b.assign(32, MOD - 1); break;
            case 7: N = 4; a.assign(16, 0); b.assign(16, 0); break;
            case 8: N = 4; a.assign(16, 0); a[0] = 1; b = random_array(4, MOD); break;
            case 9: N = 4; a.assign(16, 0); a[15] = 1; b = random_array(4, MOD); break;
            case 10: N = 6; a.assign(64, 1); b.assign(64, 1); break;
            case 11: N = 10; a = random_array(10, MOD); b = random_array(10, MOD); break;
            case 12: N = 8; a = random_array(8, 3); b = random_array(8, 3);
                     for (auto& x : a) if (rnd(4)) x = 0;
                     for (auto& x : b) if (rnd(4)) x = 0;
                     break;
            default: return 3;
        }
        print(N, a, b);
        return 0;
    }
    if (mode == "max") {
        const int N = 20, n = 1 << N;
        vector<long long> a, b;
        switch (seed % 3) {
            case 1: a.assign(n, MOD - 1); b.assign(n, MOD - 1); break;
            case 2: a.assign(n, 0); b.assign(n, 0);
                    for (int t = 0; t < 8; ++t) { a[rnd(n)] = rnd(MOD); b[rnd(n)] = rnd(MOD); }
                    break;
            default: a = random_array(N, MOD); b = random_array(N, MOD); break;
        }
        print(N, a, b);
        return 0;
    }
    int N = static_cast<int>(rnd(7));
    long long range = rnd(2) ? 10 : MOD;
    print(N, random_array(N, range), random_array(N, range));
    return 0;
}
