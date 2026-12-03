// Template: meet in the middle for subset sums: split the items into two halves, list the 2^(n/2) subset
//   sums of each half, sort both lists, and pair them with two pointers.
// Signal: subset-like exact search with n around 35..45, where 2^n is too slow but 2^(n/2) sums fit.
// Exposes: subset_sums(a) (sums[mask] = sum of a[i] over the bits i of mask), sorted_subset_sums(a) (the same
//   multiset in increasing order, built by merging, no sort), count_pairs_with_sum(L, R, x) (pairs from two
//   increasing lists with L[i] + R[j] = x, counted with multiplicity), count_subsets_with_sum(a, x).
// Assumes: a is a 0-based vector; item i is bit i of a mask (bit 0 = a[0]); the left half is a[0..n/2-1]
//   (n/2 items, rounded down), the right half the rest; every subset sum fits in long long; the empty
//   subset counts (sum 0). Values may be negative or zero.
// Complexity: O(2^(n/2) * n) time (O(2^(n/2)) to list, O(2^(n/2) log 2^(n/2)) to sort, linear merge);
//   O(2^(n/2)) memory: 2^20 long longs = 8 MB per half at n = 40.
// Main trap: equal sums are different subsets: a run of p equal left sums meeting a run of q equal right
//   sums is p * q answers, not 1; the answer itself can exceed int (C(40, 20) = 137846528820).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/meet-in-the-middle/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/meet-in-the-middle/meetinthemiddle/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

using ll = long long;

// sums[mask] = sum of a[i] for every bit i of mask; 2^k values for k = a.size().
vector<ll> subset_sums(const vector<ll> &a) {
    vector<ll> sums = {0};
    sums.reserve(size_t(1) << a.size());
    for (ll x : a) {
        size_t half = sums.size();
        for (size_t i = 0; i < half; ++i) sums.push_back(sums[i] + x);
    }
    return sums;
}

// The same 2^k sums in increasing order: merge the sorted list with itself shifted by x (no sort).
vector<ll> sorted_subset_sums(const vector<ll> &a) {
    vector<ll> sums = {0}, next;
    for (ll x : a) {
        size_t m = sums.size(), i = 0, j = 0;
        next.resize(2 * m);
        for (size_t k = 0; k < 2 * m; ++k) {
            if (j == m || (i < m && sums[i] <= sums[j] + x)) next[k] = sums[i++];
            else next[k] = sums[j++] + x;
        }
        sums.swap(next);
    }
    return sums;
}

// Number of pairs (i, j) with L[i] + R[j] == x; L and R are sorted increasingly.
ll count_pairs_with_sum(const vector<ll> &L, const vector<ll> &R, ll x) {
    ll pairs = 0;
    size_t i = 0;
    size_t j = R.size();  // R[j..] holds the right sums that are too big for L[i]
    while (i < L.size() && j > 0) {
        ll need = x - L[i];
        if (R[j - 1] > need) { --j; continue; }   // too big now, and too big for every later L[i]
        if (R[j - 1] < need) { ++i; continue; }   // no partner for L[i]
        size_t i2 = i, j2 = j;                    // equal: measure both runs
        while (i2 < L.size() && L[i2] == L[i]) ++i2;
        while (j2 > 0 && R[j2 - 1] == need) --j2;
        pairs += ll(i2 - i) * ll(j - j2);         // p * q pairs, not 1
        i = i2;
        j = j2;
    }
    return pairs;
}

// Number of subsets of a (the empty one included) whose sum is x.
ll count_subsets_with_sum(const vector<ll> &a, ll x) {
    size_t mid = a.size() / 2;
    vector<ll> L = subset_sums(vector<ll>(a.begin(), a.begin() + mid));
    vector<ll> R = subset_sums(vector<ll>(a.begin() + mid, a.end()));
    sort(L.begin(), L.end());
    sort(R.begin(), R.end());
    return count_pairs_with_sum(L, R, x);
}

int main() {
    vector<ll> a = {1, 2, 3, 2};                   // the CSES sample: x = 5
    cout << count_subsets_with_sum(a, 5) << '\n';  // 3
    return 0;
}
