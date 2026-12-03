// Brute force for CSES 1655 Maximum Xor Subarray: every subarray, O(n^2). For small tests only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    int best = 0;
    for (int l = 1; l <= n; ++l) {
        int x = 0;
        for (int r = l; r <= n; ++r) x ^= a[r], best = max(best, x);
    }
    cout << best << '\n';
    return 0;
}
