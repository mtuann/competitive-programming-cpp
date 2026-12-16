// Codeforces 1324D - Pair of Topics: with c_i = a_i - b_i the condition a_i + a_j > b_i + b_j becomes
// c_i + c_j > 0, which is symmetric in i and j, so the order does not matter: sort c, then two pointers.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/reformulation/
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> a(n), c(n);
    for (auto &x : a) cin >> x;
    for (int i = 0; i < n; ++i) {
        long long b;
        cin >> b;
        c[i] = a[i] - b;
    }
    sort(c.begin(), c.end());

    // For the sorted c, count pairs lo < hi with c[lo] + c[hi] > 0.
    // If c[lo] + c[hi] > 0, every lo' in [lo, hi) also works with hi: add hi - lo and move hi down.
    // Otherwise c[lo] is too small for every remaining partner: move lo up.
    long long pairs = 0;  // up to n(n-1)/2, about 2 * 10^10
    int lo = 0, hi = n - 1;
    while (lo < hi) {
        if (c[lo] + c[hi] > 0) {
            pairs += hi - lo;
            --hi;
        } else {
            ++lo;
        }
    }
    cout << pairs << '\n';
    return 0;
}
