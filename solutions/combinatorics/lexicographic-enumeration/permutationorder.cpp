// Problem: Permutation Order
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3397
// Topic: lexicographic unranking / ranking of permutations, factorial number system
// Idea: the permutations starting with a fixed value form one block of (n - 1)! consecutive ranks.
//       Unrank: skip r / (n - 1 - i)! whole blocks at position i. Rank: add (#smaller free values) · (n - 1 - i)!.
//       CSES ranks are 1-based: read k, use r = k - 1; print rank + 1.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/lexicographic-enumeration/permutationorder/

#include <climits>
#include <iostream>
#include <vector>

using namespace std;

// templates/combinatorics/permutation-rank.cpp
long long fact_capped(int m) {
    long long f = 1;
    for (int i = 2; i <= m; ++i) {
        if (f > LLONG_MAX / i) return LLONG_MAX;
        f *= i;
    }
    return f;
}

vector<int> kth_permutation(int n, long long r) {
    int m = 1;
    while (m < n && fact_capped(m) <= r) ++m;
    vector<int> p(n), rest;
    for (int i = 0; i < n - m; ++i) p[i] = i + 1;
    for (int v = n - m + 1; v <= n; ++v) rest.push_back(v);
    for (int i = n - m; i < n; ++i) {
        long long block = fact_capped(n - 1 - i);
        int d = (int)(r / block);
        r %= block;
        p[i] = rest[d];
        rest.erase(rest.begin() + d);
    }
    return p;
}

long long permutation_rank(const vector<int>& p) {
    int n = (int)p.size();
    long long r = 0;
    for (int i = 0; i < n; ++i) {
        int smaller = 0;
        for (int j = i + 1; j < n; ++j) smaller += p[j] < p[i];
        r += smaller * fact_capped(n - 1 - i);
    }
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t;
    cin >> t;
    while (t--) {
        int type, n;
        cin >> type >> n;
        if (type == 1) {
            long long k;
            cin >> k;
            vector<int> p = kth_permutation(n, k - 1);          // 1-based k -> 0-based rank
            for (int i = 0; i < n; ++i) cout << p[i] << (i + 1 < n ? ' ' : '\n');
        } else {
            vector<int> p(n);
            for (int& x : p) cin >> x;
            cout << permutation_rank(p) + 1 << '\n';            // 0-based rank -> 1-based k
        }
    }
    return 0;
}
