// Checker for Library Checker Factorize: ./check <in> <sol-out> <brute-out>. The factorisation is
// unique, so when the brute output is present the lines must be equal. On max tests (empty brute
// output) it checks each line on its own: k factors, ascending, every factor prime (deterministic
// Miller-Rabin, independent of the solution) and their product equal to a (no overflow: 128 bits).
#include <cstdio>
#include <vector>
using namespace std;
typedef unsigned long long u64;
typedef unsigned __int128 u128;
u64 pw(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    for (a %= m; e; e >>= 1, a = (u128)a * a % m)
        if (e & 1) r = (u128)r * a % m;
    return r;
}
bool is_prime(u64 n) {
    if (n < 2) return false;
    for (u64 p : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37})
        if (n % p == 0) return n == p;
    u64 d = n - 1;
    int s = 0;
    while (d % 2 == 0) d /= 2, ++s;
    for (u64 a : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        u64 x = pw(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool comp = true;
        for (int r = 1; r < s && comp; ++r) {
            x = (u128)x * x % n;
            if (x == n - 1) comp = false;
        }
        if (comp) return false;
    }
    return true;
}
bool read_line(FILE* f, vector<u64>& v) {
    int k;
    if (fscanf(f, "%d", &k) != 1 || k < 0 || k > 64) return false;
    v.assign(k, 0);
    for (u64& x : v)
        if (fscanf(f, "%llu", &x) != 1) return false;
    return true;
}
int main(int argc, char** argv) {
    if (argc < 4) return 2;
    FILE* in = fopen(argv[1], "r");
    FILE* out = fopen(argv[2], "r");
    FILE* ref = fopen(argv[3], "r");
    if (!in || !out || !ref) return 2;
    int q;
    if (fscanf(in, "%d", &q) != 1) return 2;
    for (int t = 1; t <= q; ++t) {
        u64 a;
        fscanf(in, "%llu", &a);
        vector<u64> got, want;
        if (!read_line(out, got)) { fprintf(stderr, "query %d (a = %llu): bad or missing line\n", t, a); return 1; }
        u128 prod = 1;
        for (size_t i = 0; i < got.size(); ++i) {
            if (i && got[i] < got[i - 1]) { fprintf(stderr, "query %d: factors not ascending\n", t); return 1; }
            if (!is_prime(got[i])) { fprintf(stderr, "query %d: %llu is not prime\n", t, got[i]); return 1; }
            prod *= got[i];
            if (prod > a) { fprintf(stderr, "query %d: product exceeds a = %llu\n", t, a); return 1; }
        }
        if (prod != a) { fprintf(stderr, "query %d: product %llu != a = %llu\n", t, (u64)prod, a); return 1; }
        if (read_line(ref, want) && want != got) { fprintf(stderr, "query %d: differs from the brute force\n", t); return 1; }
    }
    return 0;
}
