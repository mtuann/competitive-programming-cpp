// Brute force for CSES 1651 Range Update Queries: keep the array itself, add u to every cell of
// [a, b] on an update, read x[k] on a query. O(n) per update: obviously correct on small tests.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> x(n + 1);
    for (int i = 1; i <= n; ++i) cin >> x[i];
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int a, b;
            long long u;
            cin >> a >> b >> u;
            for (int i = a; i <= b; ++i) x[i] += u;
        } else {
            int k;
            cin >> k;
            cout << x[k] << '\n';
        }
    }
    return 0;
}
