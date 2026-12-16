// Problem: E. Maximum Subsequence
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/888/E
// Topic: complexity and hardness, meet in the middle on a subset problem with huge values
// Idea: n <= 35 but a_i, m up to 1e9, so neither 2^35 subsets nor a table over the residues fits. List the
//   residues of all subset sums of each half (at most 2^18 each), sort the right list, and for each left
//   residue l take the largest right residue r <= m - 1 - l, so (l + r) mod m = l + r. A pair that wraps past m
//   gives l + r - m < l = l + 0, and r = 0 (the empty subset) is always in the list, so wrapping pairs never win.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/complexity-and-hardness/maximumsubsequence/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

using ll = long long;

// residues mod m of all 2^|a| subset sums of a (the empty subset gives 0)
vector<ll> subset_residues(const vector<ll> &a, ll m) {
    vector<ll> res = {0};
    res.reserve(size_t(1) << a.size());
    for (ll x : a) {
        size_t half = res.size();
        for (size_t i = 0; i < half; ++i) res.push_back((res[i] + x) % m);
    }
    return res;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    ll m;
    cin >> n >> m;
    vector<ll> a(n);
    for (ll &v : a) {
        cin >> v;
        v %= m;
    }

    int mid = n / 2;
    vector<ll> L = subset_residues(vector<ll>(a.begin(), a.begin() + mid), m);
    vector<ll> R = subset_residues(vector<ll>(a.begin() + mid, a.end()), m);
    sort(R.begin(), R.end());

    ll best = 0;
    for (ll l : L) {
        // R[0] = 0 <= m - 1 - l, so the search always finds a right residue that does not wrap
        auto it = upper_bound(R.begin(), R.end(), m - 1 - l);
        best = max(best, l + *prev(it));  // l + r <= m - 1
    }
    cout << best << '\n';
    return 0;
}
