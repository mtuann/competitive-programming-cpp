// Brute force for Rational Approximation: try every pair 1 <= a, b <= N (small N only), keep the largest
// a/b <= x/y and the smallest a/b >= x/y, comparing by cross-multiplication; reduce by gcd at the end.
#include <cstdio>
#include <numeric>
using namespace std;
typedef long long ll;

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        ll n, x, y;
        scanf("%lld %lld %lld", &n, &x, &y);
        ll la = 0, lb = 1, ha = 1, hb = 0;  // 0/1 and 1/0 are the fallbacks
        for (ll b = 1; b <= n; ++b)
            for (ll a = 1; a <= n; ++a) {
                if (a * y <= x * b && a * lb > la * b) la = a, lb = b;   // a/b <= x/y and bigger
                if (a * y >= x * b && a * hb < ha * b) ha = a, hb = b;   // a/b >= x/y and smaller
            }
        ll g1 = gcd(la, lb), g2 = gcd(ha, hb);
        printf("%lld %lld %lld %lld\n", la / g1, lb / g1, ha / g2, hb / g2);
    }
    return 0;
}
