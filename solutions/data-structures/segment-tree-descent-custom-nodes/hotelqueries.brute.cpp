// Brute force for CSES 1143 Hotel Queries: scan the hotels from 1 for each group. O(n * m).
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<long long> h(n + 1);
    for (int i = 1; i <= n; ++i) cin >> h[i];
    for (int j = 0; j < m; ++j) {
        long long r;
        cin >> r;
        int ans = 0;
        for (int i = 1; i <= n; ++i) {
            if (h[i] >= r) {
                ans = i;
                h[i] -= r;
                break;
            }
        }
        cout << ans << (j + 1 < m ? ' ' : '\n');
    }
    return 0;
}
