// Brute force for ABC333 G Nearest Fraction: every reduced p/q with 0 <= p <= q <= N (small N only); the
// distance |r - p/q| = |x q - p y| / (y q) is compared exactly by cross-multiplication in __int128.
#include <iostream>
#include <numeric>
#include <string>
using namespace std;
typedef long long ll;
typedef __int128 L;

int main() {
    string r;
    ll n;
    cin >> r >> n;
    string digits = r.substr(r.find('.') + 1);
    ll x = 0, y = 1;
    for (char c : digits) x = x * 10 + (c - '0'), y *= 10;
    ll bp = -1, bq = 1;
    L bnum = 0;  // best distance = bnum / (y * bq)
    for (ll q = 1; q <= n; ++q)
        for (ll p = 0; p <= q; ++p) {
            if (gcd(p, q) != 1) continue;
            L num = (L)x * q - (L)p * y;
            if (num < 0) num = -num;
            // num / q  <  bnum / bq ?  (equal: keep the smaller fraction)
            if (bp < 0 || num * bq < bnum * q || (num * bq == bnum * q && (L)p * bq < (L)bp * q)) bp = p, bq = q, bnum = num;
        }
    cout << bp << ' ' << bq << '\n';
    return 0;
}
