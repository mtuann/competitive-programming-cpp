// Brute force for CSES 1647 Static Range Minimum Queries: scan a[l..r] for every query.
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
        int l, r;
        cin >> l >> r;
        long long best = a[l];
        for (int i = l; i <= r; ++i) best = min(best, a[i]);
        cout << best << '\n';
    }
    return 0;
}
