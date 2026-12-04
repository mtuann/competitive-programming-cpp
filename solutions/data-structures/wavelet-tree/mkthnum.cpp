// Problem: MKTHNUM - K-th Number
// Judge: SPOJ
// Source URL: https://www.spoj.com/problems/MKTHNUM/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/wavelet-tree/mkthnum/
// The wavelet-tree template unchanged; the statement is 1-based and inclusive with 1-based k, like the template.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

struct WaveletTree {
    int n = 0, sigma = 0;
    vector<long long> vals;     // the sorted distinct values: rank -> value
    vector<vector<int>> left;   // left[v][i] = how many of the first i elements of node v go to the left child

    // Node 1 holds ranks [0, sigma - 1]; node v with ranks [lo, hi] has children 2v ([lo, mid]) and 2v + 1.
    explicit WaveletTree(const vector<long long> &a) : n((int)a.size() - 1) {
        vals.assign(a.begin() + 1, a.end());
        sort(vals.begin(), vals.end());
        vals.erase(unique(vals.begin(), vals.end()), vals.end());
        sigma = (int)vals.size();
        vector<int> seq(n);
        for (int i = 0; i < n; ++i) seq[i] = int(lower_bound(vals.begin(), vals.end(), a[i + 1]) - vals.begin());
        left.assign(4 * max(sigma, 1), {});
        if (n > 0) build(1, 0, sigma - 1, seq);
    }

    // The k-th smallest value of a[l..r].
    long long kth(int l, int r, int k) const {
        int v = 1, lo = 0, hi = sigma - 1;
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            int ll = left[v][l - 1], lr = left[v][r];  // left-goers before l, and up to r
            int cnt = lr - ll;                          // left-goers inside [l, r]
            if (k <= cnt) {
                l = ll + 1, r = lr, v = 2 * v, hi = mid;
            } else {
                k -= cnt, l = l - ll, r = r - lr, v = 2 * v + 1, lo = mid + 1;
            }
        }
        return vals[lo];
    }

    // How many values of a[l..r] are <= x.
    int count_leq(int l, int r, long long x) const {
        int rank = int(upper_bound(vals.begin(), vals.end(), x) - vals.begin()) - 1;  // largest rank <= x
        if (rank < 0 || l > r) return 0;
        int v = 1, lo = 0, hi = sigma - 1, res = 0;
        while (lo < hi && l <= r) {
            int mid = (lo + hi) / 2;
            int ll = left[v][l - 1], lr = left[v][r];
            if (rank <= mid) {
                l = ll + 1, r = lr, v = 2 * v, hi = mid;
            } else {
                res += lr - ll;  // the whole left child is <= x
                l = l - ll, r = r - lr, v = 2 * v + 1, lo = mid + 1;
            }
        }
        return l <= r ? res + (r - l + 1) : res;  // at a leaf, rank lo <= rank: all of them count
    }

    // How many values of a[l..r] are equal to x.
    int count_equal(int l, int r, long long x) const {
        auto it = lower_bound(vals.begin(), vals.end(), x);
        if (it == vals.end() || *it != x) return 0;
        return count_leq(l, r, x) - (it == vals.begin() ? 0 : count_leq(l, r, *(it - 1)));
    }

private:
    void build(int v, int lo, int hi, const vector<int> &seq) {
        vector<int> &lf = left[v];
        lf.assign(seq.size() + 1, 0);
        if (lo == hi) return;
        int mid = (lo + hi) / 2;
        vector<int> ls, rs;  // stable partition of seq by rank <= mid
        for (size_t i = 0; i < seq.size(); ++i) {
            bool goes_left = seq[i] <= mid;
            lf[i + 1] = lf[i] + goes_left;
            (goes_left ? ls : rs).push_back(seq[i]);
        }
        if (!ls.empty()) build(2 * v, lo, mid, ls);
        if (!rs.empty()) build(2 * v + 1, mid + 1, hi, rs);
    }
};

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]);
    WaveletTree wt(a);
    while (m--) {
        int i, j, k;
        scanf("%d %d %d", &i, &j, &k);
        printf("%lld\n", wt.kth(i, j, k));
    }
    return 0;
}
