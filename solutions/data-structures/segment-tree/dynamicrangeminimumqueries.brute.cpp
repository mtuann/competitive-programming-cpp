// Brute force for CSES 1649 Dynamic Range Minimum Queries: a plain array, assign and scan a[l..r].
// O(n * q): too slow for the real limits, but obviously correct, so we trust it on small tests.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    while (q--) {
        int type, x, y;
        cin >> type >> x >> y;
        if (type == 1) {
            a[x] = y;
        } else {
            long long best = a[x];
            for (int i = x; i <= y; ++i) best = min(best, a[i]);
            cout << best << '\n';
        }
    }
    return 0;
}
