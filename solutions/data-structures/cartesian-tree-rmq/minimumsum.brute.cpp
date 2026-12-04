// Brute force for AGC005 B Minimum Sum: every subarray, with a running minimum. O(n^2).
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    long long total = 0;
    for (int l = 0; l < n; ++l) {
        long long m = a[l];
        for (int r = l; r < n; ++r) {
            m = min(m, a[r]);
            total += m;
        }
    }
    cout << total << '\n';
    return 0;
}
