// Test generator for AtCoder ABC212 H - Nim Counting (1 <= N <= 2*10^5, 1 <= K < 2^16, 1 <= A_i < 2^16 distinct).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N K", then A_1..A_K.
//   small  N <= 8, K <= 6, values below 2^r for a random r in 1..5 (K is capped by 2^r - 1)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2*10^5; shape by seed % 3: every value 1..65535, 30000 random values, all 32768 values with bit 15 set
// Edge cases:
//   1. official sample 1: N = 2, A = 1 2 (answer 4)
//   2. official sample 2: N = 100, A = 3 5 7 (answer 112184936)
//   3. N = 1, K = 1, A = 1 (answer 1)
//   4. N = 10, K = 1, A = 5: every transformed value is +1 or -1, the ratio-1 trap (answer 5)
//   5. N = 1, K = 65535, every value (answer 65535)
//   6. N = 200000, K = 1, A = 65535 (the ratio-1 trap at the largest N; answer 100000)
//   7. N = 3, A = 1 2 3: some transformed values are 0
//   8. N = 200000, K = 2, A = 1 2
//   9. N = 5, K = 15, A = 1..15 (the full 4-bit cube minus 0)
//  10. N = 7, K = 6, random values below 2^16
//  11. N = 1, K = 1, A = 65535 (answer 1)
//  12. N = 4, K = 3, A = 1 2 4 (transformed values 3, 1, -1, -3)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

static void print(long long N, const vector<int>& A) {
    cout << N << ' ' << A.size() << '\n';
    for (size_t i = 0; i < A.size(); ++i) cout << A[i] << (i + 1 == A.size() ? '\n' : ' ');
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto rnd = [&](long long r) { return static_cast<long long>(rng() % r); };
    // k distinct values in 1..limit-1, shuffled
    auto distinct = [&](int k, int limit) {
        vector<int> all;
        for (int v = 1; v < limit; ++v) all.push_back(v);
        shuffle(all.begin(), all.end(), rng);
        all.resize(k);
        return all;
    };
    if (mode == "edge") {
        long long N = 1;
        vector<int> A;
        switch (seed) {
            case 1: N = 2; A = {1, 2}; break;
            case 2: N = 100; A = {3, 5, 7}; break;
            case 3: N = 1; A = {1}; break;
            case 4: N = 10; A = {5}; break;
            case 5: N = 1; for (int v = 1; v < 65536; ++v) A.push_back(v); break;
            case 6: N = 200000; A = {65535}; break;
            case 7: N = 3; A = {1, 2, 3}; break;
            case 8: N = 200000; A = {1, 2}; break;
            case 9: N = 5; for (int v = 1; v < 16; ++v) A.push_back(v); break;
            case 10: N = 7; A = distinct(6, 65536); break;
            case 11: N = 1; A = {65535}; break;
            case 12: N = 4; A = {1, 2, 4}; break;
            default: return 3;
        }
        print(N, A);
        return 0;
    }
    if (mode == "max") {
        vector<int> A;
        switch (seed % 3) {
            case 1: A = distinct(30000, 65536); break;
            case 2: for (int v = 32768; v < 65536; ++v) A.push_back(v); break;
            default: for (int v = 1; v < 65536; ++v) A.push_back(v); break;
        }
        print(200000, A);
        return 0;
    }
    int r = 1 + static_cast<int>(rnd(5));
    int K = 1 + static_cast<int>(rnd(min(6, (1 << r) - 1)));
    print(1 + rnd(8), distinct(K, 1 << r));
    return 0;
}
