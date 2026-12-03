// Brute force for CSES 1130 Tree Matching: try every subset of the n - 1 edges (n <= 16) and keep the largest
// one in which no vertex is used twice.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n - 1), b(n - 1);
    for (int i = 0; i < n - 1; ++i) cin >> a[i] >> b[i];
    int m = n - 1, best = 0;
    for (int mask = 0; mask < (1 << m); ++mask) {
        vector<int> used(n + 1, 0);
        bool ok = true;
        int cnt = 0;
        for (int e = 0; e < m && ok; ++e)
            if (mask >> e & 1) {
                if (used[a[e]] || used[b[e]]) ok = false;
                used[a[e]] = used[b[e]] = 1;
                ++cnt;
            }
        if (ok && cnt > best) best = cnt;
    }
    cout << best << '\n';
    return 0;
}
