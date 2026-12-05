// Problem: Meet in the Middle
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1628
// Topic: meet in the middle, subset sums, sort one half + binary search (equal_range) with multiplicity
// Idea: list the 2^(n/2) subset sums of each half and sort only the right list; for every left sum s the
//   partners are the right sums equal to x - s, counted at once by equal_range. O(2^(n/2) * n) like the
//   two-pointer merge, with a log factor in the merge instead of a linear walk.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/meet-in-the-middle/meetinthemiddle/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

using ll = long long;

vector<ll> subset_sums(const vector<ll> &a) {
    vector<ll> sums = {0};
    sums.reserve(size_t(1) << a.size());
    for (ll x : a) {
        size_t half = sums.size();
        for (size_t i = 0; i < half; ++i) sums.push_back(sums[i] + x);
    }
    return sums;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    ll x;
    cin >> n >> x;
    vector<ll> t(n);
    for (ll &v : t) cin >> v;

    int mid = n / 2;
    vector<ll> L = subset_sums(vector<ll>(t.begin(), t.begin() + mid));
    vector<ll> R = subset_sums(vector<ll>(t.begin() + mid, t.end()));
    sort(R.begin(), R.end());

    ll ways = 0;
    for (ll s : L) {
        if (s > x) continue;
        auto [lo, hi] = equal_range(R.begin(), R.end(), x - s);  // every equal right sum is a different subset
        ways += hi - lo;
    }
    cout << ways << '\n';
    return 0;
}
