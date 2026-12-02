// Problem: Dynamic Range Sum Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1648
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/fenwick-tree/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/fenwick-tree/dynamicrangesumqueries/
// Idea: one Fenwick tree over the array; "set a[k] = u" is the point update add(k, u - a[k]),
// and a range sum is the difference of two prefix sums. Keep a copy of the array for the deltas.
// Positions are converted to 0-based once, right after reading.

#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;  // bit[1..n]: 1-based inside, because idx & -idx is 0 at idx = 0

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    void add(int idx, long long delta) {  // a[idx] += delta, idx is 0-based
        ++idx;                            // public 0-based index -> tree position 1..n
        for (; idx <= n; idx += idx & -idx) {
            bit[idx] += delta;
        }
    }

    long long sum_prefix(int idx) const {  // a[0] + ... + a[idx], 0-based inclusive; idx = -1 gives 0
        long long result = 0;
        ++idx;                             // tree position: the prefix is [1, idx] inside the tree
        for (; idx > 0; idx -= idx & -idx) {
            result += bit[idx];
        }
        return result;
    }

    long long sum_range(int l, int r) const {  // a[l] + ... + a[r], 0-based inclusive
        return sum_prefix(r) - sum_prefix(l - 1);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<long long> a(n);  // 0-based copy of the array
    Fenwick fw(n);
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
        fw.add(i, a[i]);
    }
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int k;
            long long u;
            cin >> k >> u;
            --k;  // 1-based position -> 0-based, once
            fw.add(k, u - a[k]);
            a[k] = u;
        } else {
            int l, r;
            cin >> l >> r;
            --l, --r;  // 1-based inclusive [a, b] -> 0-based inclusive [l, r], once
            cout << fw.sum_range(l, r) << '\n';
        }
    }
    return 0;
}
