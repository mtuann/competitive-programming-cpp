// Brute force for Library Checker Rectangle Sum: for each rectangle, scan every point, O(NQ).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> x(n), y(n), w(n);
    for (int i = 0; i < n; ++i) cin >> x[i] >> y[i] >> w[i];
    while (q--) {
        long long l, d, r, u, s = 0;
        cin >> l >> d >> r >> u;
        for (int i = 0; i < n; ++i)
            if (l <= x[i] && x[i] < r && d <= y[i] && y[i] < u) s += w[i];
        cout << s << '\n';
    }
    return 0;
}
