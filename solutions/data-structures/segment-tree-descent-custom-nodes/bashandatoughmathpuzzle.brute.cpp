// Brute force for CF 914D: for a guess (l, r, x), try "change nothing" and "change a[j] to x" for every j in [l, r]
// (a[j] = x is the best change: x must divide the new value, and then gcd(x, others) is x or nothing works). O(len^2) per guess.
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    int q;
    cin >> q;
    while (q--) {
        int type;
        cin >> type;
        if (type == 2) {
            int i;
            long long y;
            cin >> i >> y;
            a[i] = y;
            continue;
        }
        int l, r;
        long long x;
        cin >> l >> r >> x;
        bool ok = false;
        long long g0 = 0;
        for (int i = l; i <= r; ++i) g0 = gcd(g0, a[i]);
        if (g0 == x) ok = true;
        for (int j = l; j <= r && !ok; ++j) {
            long long g = 0;
            for (int i = l; i <= r; ++i) g = gcd(g, i == j ? x : a[i]);
            if (g == x) ok = true;
        }
        cout << (ok ? "YES" : "NO") << '\n';
    }
    return 0;
}
