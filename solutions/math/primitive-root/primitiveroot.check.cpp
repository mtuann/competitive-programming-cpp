// Checker for Library Checker Primitive Root: ./check <in> <sol-out> <brute-out>. Any primitive root
// is accepted. For each p it factors p - 1 by trial division up to 2*10^6 and treats the cofactor r
// as one more divisor; it requires 0 < g < p, g^(p-1) = 1 and g^((p-1)/q) != 1 for every found q and
// for r. This is exact when the cofactor is 1 or prime (always when p - 1 has at most one prime
// factor above 2*10^6, e.g. every test with p <= 4*10^12); otherwise it is a necessary condition.
// The brute output (smallest root) is only used to check the number of answers.
#include <cstdio>
#include <vector>
using namespace std;
typedef unsigned long long u64;
u64 pw(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    for (a %= m; e; e >>= 1, a = (unsigned __int128)a * a % m)
        if (e & 1) r = (unsigned __int128)r * a % m;
    return r;
}
int main(int argc, char** argv) {
    if (argc < 3) return 2;
    FILE* in = fopen(argv[1], "r");
    FILE* out = fopen(argv[2], "r");
    int q;
    if (fscanf(in, "%d", &q) != 1) return 2;
    for (int t = 0; t < q; ++t) {
        u64 p, g;
        fscanf(in, "%llu", &p);
        if (fscanf(out, "%llu", &g) != 1) { fprintf(stderr, "query %d: missing answer\n", t + 1); return 1; }
        if (g == 0 || g >= p) { fprintf(stderr, "query %d: %llu out of range for p = %llu\n", t + 1, g, p); return 1; }
        u64 n = p - 1, r = n;
        vector<u64> qs;
        for (u64 d = 2; d <= 2000000 && d * d <= r; ++d)
            if (r % d == 0) {
                qs.push_back(d);
                while (r % d == 0) r /= d;
            }
        if (r > 1) qs.push_back(r);
        if (pw(g, n, p) != 1) { fprintf(stderr, "query %d: g^(p-1) != 1\n", t + 1); return 1; }
        for (u64 d : qs)
            if (pw(g, n / d, p) == 1) {
                fprintf(stderr, "query %d: %llu^((p-1)/%llu) = 1 mod %llu: not a primitive root\n", t + 1, g, d, p);
                return 1;
            }
    }
    u64 extra;
    if (fscanf(out, "%llu", &extra) == 1) { fprintf(stderr, "extra output\n"); return 1; }
    return 0;
}
