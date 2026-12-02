// Brute force for CSES 1648 Dynamic Range Sum Queries: keep the plain array, assign on an update and
// add up a[l..r] with a loop on a query. O(n) per query: too slow for the limits, obviously correct.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int k;
            long long u;
            cin >> k >> u;
            a[k] = u;
        } else {
            int l, r;
            cin >> l >> r;
            long long s = 0;
            for (int i = l; i <= r; ++i) s += a[i];
            cout << s << '\n';
        }
    }
    return 0;
}
