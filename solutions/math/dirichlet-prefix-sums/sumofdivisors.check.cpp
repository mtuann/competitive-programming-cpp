// Checker for CSES 1082 (Sum of Divisors): ./check <in> <sol-out> <brute-out>, exit 0 = accept.
// The answer is unique, but on max tests (n up to 10^12) the brute force has no output, so the
// checker recomputes the answer by a second, independent route: grouping the pairs (d, m) with
// d * m <= n by the cofactor m instead of the divisor d gives
//     sum_{k <= n} sigma(k) = sum_{m <= n} T(floor(n / m)),   T(q) = q (q + 1) / 2,
// and the whole sum (about 8.2 * 10^23 for n = 10^12) is accumulated exactly in 128 bits, with no
// modular arithmetic at all. A 64-bit overflow in the solution's block sum is caught here.
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <string>

using namespace std;

const long long MOD = 1000000007LL;

long long read_one(const char* path, bool* present) {
    FILE* f = fopen(path, "r");
    *present = false;
    if (!f) {
        return 0;
    }
    long long value = 0;
    if (fscanf(f, "%lld", &value) == 1) {
        *present = true;
    }
    fclose(f);
    return value;
}

int main(int argc, char** argv) {
    if (argc < 4) {
        fprintf(stderr, "usage: check <in> <sol-out> <brute-out>\n");
        return 2;
    }
    bool has_n = false, has_sol = false, has_brute = false;
    long long n = read_one(argv[1], &has_n);
    long long sol = read_one(argv[2], &has_sol);
    long long brute = read_one(argv[3], &has_brute);
    if (!has_n) {
        fprintf(stderr, "bad input file\n");
        return 2;
    }
    if (!has_sol) {
        fprintf(stderr, "no answer printed\n");
        return 1;
    }

    __int128 exact = 0;
    for (long long l = 1; l <= n;) {
        long long q = n / l;
        long long r = n / q;
        __int128 a = q;
        __int128 b = q + 1;
        if (a % 2 == 0) {
            a /= 2;
        } else {
            b /= 2;
        }
        exact += (__int128)(r - l + 1) * (a * b);
        l = r + 1;
    }
    long long want = (long long)(exact % MOD);

    if (sol != want) {
        fprintf(stderr, "n = %lld: answer %lld, expected %lld\n", n, sol, want);
        return 1;
    }
    if (has_brute && brute != want) {
        fprintf(stderr, "n = %lld: the brute force printed %lld, the checker expected %lld\n", n, brute, want);
        return 1;
    }
    return 0;
}
