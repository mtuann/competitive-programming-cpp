// Brute force for Codeforces 279B Books: try every start l and extend r while the sum fits.
// O(n^2): too slow for n = 1e5, but obviously correct, so we trust it on small tests.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    long long t;
    cin >> n >> t;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    int best = 0;
    for (int l = 0; l < n; ++l) {
        long long sum = 0;
        for (int r = l; r < n; ++r) {
            sum += a[r];
            if (sum <= t) best = max(best, r - l + 1);
        }
    }
    cout << best << '\n';
    return 0;
}
