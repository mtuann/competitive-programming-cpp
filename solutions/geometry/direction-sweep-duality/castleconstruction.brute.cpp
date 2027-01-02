// Brute force for Codeforces 1284E: for every p and every 4 other points, p is enclosed when it lies strictly inside
// one of the 4 triangles of the set (that is, inside its convex hull; no three points are collinear). O(n^5).
#include <iostream>
#include <vector>
using namespace std;

using ll = long long;
vector<ll> X, Y;
int turn(int a, int b, int c) {
    __int128 t = (__int128)(X[b] - X[a]) * (Y[c] - Y[a]) - (__int128)(Y[b] - Y[a]) * (X[c] - X[a]);
    return (t > 0) - (t < 0);
}
bool inside(int q, int a, int b, int c) { return turn(a, b, q) == turn(b, c, q) && turn(b, c, q) == turn(c, a, q); }

int main() {
    int n;
    cin >> n;
    X.resize(n), Y.resize(n);
    for (int i = 0; i < n; ++i) cin >> X[i] >> Y[i];
    ll ans = 0;
    for (int p = 0; p < n; ++p)
        for (int a = 0; a < n; ++a)
            for (int b = a + 1; b < n; ++b)
                for (int c = b + 1; c < n; ++c)
                    for (int d = c + 1; d < n; ++d)
                        if (p != a && p != b && p != c && p != d)
                            ans += inside(p, a, b, c) || inside(p, a, b, d) || inside(p, a, c, d) || inside(p, b, c, d);
    cout << ans << '\n';
    return 0;
}
