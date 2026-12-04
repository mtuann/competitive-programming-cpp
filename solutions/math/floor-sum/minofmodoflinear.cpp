// Library Checker Min of Mod of Linear: T cases N M A B, print min_{0 <= x < N} (A*x + B) mod M;
// 1 <= T <= 10^5, 1 <= N, M <= 10^9, 0 <= A, B < M.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/floor-sum/ (Going Deeper)
// Route: min_mod_rec of templates/math/floor-sum.cpp, O(log M) per case. The values form runs between
// wraps past M; the smallest value of each run is again a linear residue modulo a smaller number.
#include <algorithm>
#include <cstdio>
using namespace std;
typedef long long ll;

// 0 <= a, b < m, n >= 1
ll min_mod_rec(ll n, ll m, ll a, ll b) {
    if (a == 0 || n == 1) return b;
    if (2 * a <= m) {  // runs go up by a; run j >= 1 starts at (b - m j) mod a
        ll k = (ll)(((__int128)a * (n - 1) + b) / m);
        if (k == 0) return b;
        return min(b, min_mod_rec(k, a, (a - m % a) % a, ((b - m) % a + a) % a));
    }
    ll c = m - a;  // runs go down by c; run j ends at (b + m j) mod c; the last run ends at x = n - 1
    ll k = (ll)(((__int128)c * (n - 1) + (m - 1 - b)) / m);
    ll last = (ll)(((__int128)a * (n - 1) + b) % m);
    if (k == 0) return last;
    return min(last, min_mod_rec(k, c, m % c, b % c));
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        ll n, m, a, b;
        scanf("%lld %lld %lld %lld", &n, &m, &a, &b);
        printf("%lld\n", min_mod_rec(n, m, a, b));
    }
    return 0;
}
