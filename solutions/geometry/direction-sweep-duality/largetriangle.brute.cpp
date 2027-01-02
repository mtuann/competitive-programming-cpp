// Brute force for Codeforces 1019D: every triple, twice the area in __int128, O(n^3).
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n;
    long long s;
    cin >> n >> s;
    vector<pair<long long, long long>> p(n);
    for (auto &[x, y] : p) cin >> x >> y;
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                __int128 t = (__int128)(p[b].first - p[a].first) * (p[c].second - p[a].second) -
                             (__int128)(p[b].second - p[a].second) * (p[c].first - p[a].first);
                if (t == 2 * (__int128)s || -t == 2 * (__int128)s) {
                    cout << "Yes\n";
                    for (int i : {a, b, c}) cout << p[i].first << ' ' << p[i].second << '\n';
                    return 0;
                }
            }
    cout << "No\n";
    return 0;
}
