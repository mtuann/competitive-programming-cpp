// Brute force for Library Checker Sqrt Mod: for P <= 2e6 try every x and print the smallest root (or -1);
// for a larger P (edge cases only) decide existence by Euler's criterion Y^((P-1)/2) and print "R" for
// "a root exists" (the checker then only needs existence) or -1.
#include <cstdio>
typedef long long ll;
ll pw(ll a, ll e, ll m) {
    ll r = 1 % m;
    for (a %= m; e; e >>= 1, a = (__int128)a * a % m)
        if (e & 1) r = (__int128)r * a % m;
    return r;
}
int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        ll y, p;
        scanf("%lld %lld", &y, &p);
        if (p <= 2000000) {
            ll ans = -1;
            for (ll x = 0; x < p && ans < 0; ++x)
                if (x * x % p == y) ans = x;
            printf("%lld\n", ans);
        } else {
            bool exists = y == 0 || pw(y, (p - 1) / 2, p) == 1;
            puts(exists ? "R" : "-1");
        }
    }
}
