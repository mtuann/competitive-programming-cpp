// Problem: Removal Game
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1097
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/interval-dp/removalgame/
// Convention: a[1..n] (a[0] unused), intervals [l, r] with 1 <= l <= r <= n.
// diff[l][r] = (mover's total) - (other player's total) on a[l..r] with best play; one row is kept:
// while row l is being filled, d[r] holds diff[l + 1][r] before the update and diff[l][r] after it.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n + 1);
    long long total = 0;
    for (int i = 1; i <= n; ++i) {
        cin >> a[i];
        total += a[i];
    }

    vector<long long> d(n + 1, 0);
    for (int l = n; l >= 1; --l) {
        d[l] = a[l];                                         // diff[l][l]
        for (int r = l + 1; r <= n; ++r)
            d[r] = max(a[l] - d[r], a[r] - d[r - 1]);        // take a[l]: -diff[l+1][r]; take a[r]: -diff[l][r-1]
    }
    cout << (total + d[n]) / 2 << '\n';                      // first = (total + diff) / 2
    return 0;
}
