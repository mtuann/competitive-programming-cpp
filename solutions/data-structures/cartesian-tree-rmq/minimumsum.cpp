// Problem: AGC005 B - Minimum Sum
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/agc005/tasks/agc005_b
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/cartesian-tree-rmq/minimumsum/
// Divide and conquer on the Cartesian tree: node v is the minimum of exactly the subarrays [l, r] with
// lo[v] <= l <= v <= r <= hi[v], where [lo[v], hi[v]] is its subtree range.

#include <iostream>
#include <vector>

using namespace std;

struct CartesianTree {
    int n = 0, root = 0;
    vector<int> par, lc, rc, lo, hi;  // 1-based, 0 = none

    explicit CartesianTree(const vector<int>& a) {  // a[1..n]
        n = static_cast<int>(a.size()) - 1;
        par.assign(n + 1, 0);
        lc.assign(n + 1, 0);
        rc.assign(n + 1, 0);
        lo.assign(n + 1, 0);
        hi.assign(n + 1, 0);
        vector<int> st;
        for (int i = 1; i <= n; ++i) {
            int last = 0;
            while (!st.empty() && a[st.back()] > a[i]) {
                last = st.back();
                hi[last] = i - 1;
                st.pop_back();
            }
            lc[i] = last;
            if (last) par[last] = i;
            if (!st.empty()) {
                par[i] = st.back();
                rc[st.back()] = i;
            }
            lo[i] = st.empty() ? 1 : st.back() + 1;
            st.push_back(i);
        }
        for (int v : st) hi[v] = n;
        root = st.empty() ? 0 : st[0];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> a(n + 1, 0);  // a[1..n], a permutation of 1..n
    for (int i = 1; i <= n; ++i) cin >> a[i];

    CartesianTree ct(a);
    long long total = 0;
    for (int v = 1; v <= n; ++v) {
        long long left = v - ct.lo[v] + 1;   // choices of l in [lo[v], v]
        long long right = ct.hi[v] - v + 1;  // choices of r in [v, hi[v]]
        total += a[v] * left * right;
    }
    cout << total << '\n';
    return 0;
}
