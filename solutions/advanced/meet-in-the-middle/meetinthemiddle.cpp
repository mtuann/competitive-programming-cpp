// Problem: Meet in the Middle
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1628
// Topic: meet in the middle, subset sums, sort + two pointers with multiplicity
// Idea: list the 2^(n/2) subset sums of each half, sort both lists, and walk them with two pointers;
//   a run of p equal left sums meeting a run of q equal right sums adds p * q subsets.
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

ll count_pairs_with_sum(const vector<ll> &L, const vector<ll> &R, ll x) {
    ll pairs = 0;
    size_t i = 0;
    size_t j = R.size();
    while (i < L.size() && j > 0) {
        ll need = x - L[i];
        if (R[j - 1] > need) { --j; continue; }
        if (R[j - 1] < need) { ++i; continue; }
        size_t i2 = i, j2 = j;
        while (i2 < L.size() && L[i2] == L[i]) ++i2;
        while (j2 > 0 && R[j2 - 1] == need) --j2;
        pairs += ll(i2 - i) * ll(j - j2);
        i = i2;
        j = j2;
    }
    return pairs;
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
    sort(L.begin(), L.end());
    sort(R.begin(), R.end());

    cout << count_pairs_with_sum(L, R, x) << '\n';
    return 0;
}
