// Brute force for CSES 1734 Distinct Values Queries: for each query, sort a copy of a[l..r] and count
// the distinct values. O(q * n log n); for small tests only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    while (q--) {
        int l, r;
        cin >> l >> r;
        vector<int> b(a.begin() + l, a.begin() + r + 1);
        sort(b.begin(), b.end());
        cout << (unique(b.begin(), b.end()) - b.begin()) << '\n';
    }
    return 0;
}
