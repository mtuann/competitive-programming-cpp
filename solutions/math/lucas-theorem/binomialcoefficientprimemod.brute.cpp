// Brute force for Binomial Coefficient (Prime Mod): C(n, k) = prod_{i<k} (n - i) / (i + 1) mod m, one modular
// inverse per factor (m is prime and n < m, so no factor is 0 mod m). O(k log m) per case.
#include <cstdio>
typedef long long ll;
ll pw(ll a, ll e, ll m) {
    ll r = 1 % m;
    for (a %= m; e; e >>= 1, a = a * a % m)
        if (e & 1) r = r * a % m;
    return r;
}
int main() {
    int t;
    ll m;
    if (scanf("%d %lld", &t, &m) != 2) return 0;
    while (t--) {
        ll n, k;
        scanf("%lld %lld", &n, &k);
        ll r = k > n ? 0 : 1 % m;
        for (ll i = 0; i < k && k <= n; ++i) r = r * ((n - i) % m) % m * pw(i + 1, m - 2, m) % m;
        printf("%lld\n", r);
    }
}
