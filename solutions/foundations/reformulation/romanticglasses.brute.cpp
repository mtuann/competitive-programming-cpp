// Brute force for Codeforces 1915E - Romantic Glasses: try every subarray [l, r] and add up the
// odd-position and even-position glasses directly. O(n^2) per test.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<long long> a(n + 1);
        for (int i = 1; i <= n; ++i) cin >> a[i];
        bool found = false;
        for (int l = 1; l <= n && !found; ++l) {
            long long odd = 0, even = 0;
            for (int r = l; r <= n; ++r) {
                if (r % 2 == 1) odd += a[r];
                else even += a[r];
                if (odd == even) {
                    found = true;
                    break;
                }
            }
        }
        cout << (found ? "YES" : "NO") << '\n';
    }
    return 0;
}
