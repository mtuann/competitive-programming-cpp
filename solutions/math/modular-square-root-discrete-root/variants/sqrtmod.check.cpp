// Checker for Library Checker Sqrt Mod: ./check <in> <sol-out> <ref-out>. Any root is accepted. For each
// query the solution's X must be -1 or satisfy 0 <= X < P and X^2 = Y (mod P). Existence must match the
// reference line (-1 means none; any other token, e.g. a root or "R", means a root exists); when the
// reference is empty (max tests) existence comes from Euler's criterion, computed here.
#include <cstdio>
#include <cstring>
typedef long long ll;
ll pw(ll a, ll e, ll m) {
    ll r = 1 % m;
    for (a %= m; e; e >>= 1, a = (__int128)a * a % m)
        if (e & 1) r = (__int128)r * a % m;
    return r;
}
int main(int argc, char** argv) {
    if (argc < 4) return 2;
    FILE *in = fopen(argv[1], "r"), *so = fopen(argv[2], "r"), *ref = fopen(argv[3], "r");
    if (!in || !so || !ref) return 2;
    int t;
    if (fscanf(in, "%d", &t) != 1) return 2;
    for (int i = 0; i < t; ++i) {
        ll y, p, x;
        fscanf(in, "%lld %lld", &y, &p);
        if (fscanf(so, "%lld", &x) != 1) {
            printf("query %d: missing output\n", i + 1);
            return 1;
        }
        char tok[64];
        bool exists;
        if (fscanf(ref, "%63s", tok) == 1) exists = strcmp(tok, "-1") != 0;
        else exists = y == 0 || p == 2 || pw(y, (p - 1) / 2, p) == 1;
        if (x == -1) {
            if (exists) {
                printf("query %d (Y=%lld P=%lld): printed -1 but a root exists\n", i + 1, y, p);
                return 1;
            }
        } else if (x < 0 || x >= p || (__int128)x * x % p != y) {
            printf("query %d (Y=%lld P=%lld): %lld is not a root\n", i + 1, y, p, x);
            return 1;
        } else if (!exists) {
            printf("query %d: the reference says no root\n", i + 1);
            return 1;
        }
    }
    ll extra;
    if (fscanf(so, "%lld", &extra) == 1) {
        puts("extra output");
        return 1;
    }
    return 0;
}
