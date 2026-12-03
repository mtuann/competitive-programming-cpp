// Test generator for Codeforces 1520F1 Guess the K-th Zero (Easy version), an interactive problem:
// 1 <= n <= 2 * 10^5, t = 1, 1 <= k <= n, the hidden 0/1 array has at least k zeros.
// It prints a test for the local interactor (templates/advanced/local-interactor.cpp), not the
// solution's input: "n k" on the first line, the hidden array as a 0/1 string on the second.
// scripts/run_cpp_tests.py runs it with guessthekthzero.interactor.cpp, joining solution and interactor with pipes.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..20, random bits with at least one zero, k random among the zeros
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2 * 10^5; by seed % 3: random bits, about 1% zeros, or about 99% zeros;
//          k random among the zeros
// Edge cases:
//   1. the statement's example: n = 6, k = 2, hidden 101101 (answer 5)
//   2. n = 1, hidden 0 (no query is needed)
//   3. n = 2 * 10^5 all zeros, k = n (answer n: the last position)
//   4. n = 2 * 10^5 all zeros, k = 1 (answer 1)
//   5. n = 2 * 10^5, only the last element is 0 (answer n)
//   6. n = 2 * 10^5, only the first element is 0
//   7. n = 2^17 = 131072 and 8. n = 2^17 + 1 (17 vs 18 queries), the k-th zero at the end
//   9. n = 2, hidden 10, k = 1 (answer 2)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const string &bits, int k) { printf("%d %d\n%s\n", (int)bits.size(), k, bits.c_str()); }

// random bits with P(zero) = zero_pct %, at least one zero; k uniform among the zeros
void random_test(int n, int zero_pct) {
    string bits(n, '1');
    int zeros = 0;
    for (char &c : bits)
        if (rnd(1, 100) <= zero_pct) c = '0', ++zeros;
    if (!zeros) bits[rnd(0, n - 1)] = '0', zeros = 1;
    print(bits, (int)rnd(1, zeros));
}

bool edge(int c) {
    const int N = 200000;
    switch (c) {
        case 1: print("101101", 2); break;
        case 2: print("0", 1); break;
        case 3: print(string(N, '0'), N); break;
        case 4: print(string(N, '0'), 1); break;
        case 5: print(string(N - 1, '1') + "0", 1); break;
        case 6: print("0" + string(N - 1, '1'), 1); break;
        case 7: print(string(131071, '1') + "0", 1); break;
        case 8: print(string(131072, '1') + "0", 1); break;
        case 9: print("10", 1); break;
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
        int kind = (int)(seed % 3);
        random_test(200000, kind == 0 ? 50 : kind == 1 ? 1 : 99);
        return 0;
    }
    random_test((int)rnd(1, 20), (int)rnd(10, 90));
    return 0;
}
