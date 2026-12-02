// Brute force for CSES 1091 Concert Tickets: scan every ticket that is still unsold.
// O(n * m): too slow for 2 * 10^5, but obviously correct.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> h(n);
    for (auto &x : h) cin >> x;
    vector<bool> sold(n, false);
    for (int j = 0; j < m; ++j) {
        long long t;
        cin >> t;
        int best = -1;
        for (int i = 0; i < n; ++i)
            if (!sold[i] && h[i] <= t && (best == -1 || h[i] > h[best])) best = i;
        if (best == -1) {
            cout << -1 << '\n';
        } else {
            sold[best] = true;
            cout << h[best] << '\n';
        }
    }
    return 0;
}
