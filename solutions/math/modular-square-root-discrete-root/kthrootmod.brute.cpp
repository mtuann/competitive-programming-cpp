// Brute force for Library Checker Kth Root (Mod): for P <= 2e6 try every x (0^0 = 1) and print the
// smallest root or -1. For a larger P (edge cases only) it prints only existence: "R" or -1, from the
// textbook criterion (K = 0: Y = 1; Y = 0: yes; otherwise Y^((P-1)/gcd(K, P-1)) = 1), computed here.
#include <cstdio>
#include <numeric>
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
        ll k, y, p;
        scanf("%lld %lld %lld", &k, &y, &p);
        if (p <= 2000000) {
            ll ans = -1;
            for (ll x = 0; x < p && ans < 0; ++x)
                if (pw(x, k, p) == y) ans = x;  // pw(0, 0) = 1
            printf("%lld\n", ans);
        } else {
            bool exists = k == 0 ? y == 1 : y == 0 || pw(y, (p - 1) / std::gcd(k, p - 1), p) == 1;
            puts(exists ? "R" : "-1");
        }
    }
}
