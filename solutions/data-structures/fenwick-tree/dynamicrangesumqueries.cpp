// Problem: Dynamic Range Sum Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1648
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/fenwick-tree/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/fenwick-tree/dynamicrangesumqueries/
// Idea: one Fenwick tree over the array; "set a[k] = u" is the point update add(k, u - a[k]),
// and a range sum is the difference of two prefix sums. Keep a copy of the array for the deltas.

#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    void add(int idx, long long delta) {
        for (; idx <= n; idx += idx & -idx) {
            bit[idx] += delta;
        }
    }

    long long sum_prefix(int idx) const {
        long long result = 0;
        for (; idx > 0; idx -= idx & -idx) {
            result += bit[idx];
        }
        return result;
    }

    long long sum_range(int l, int r) const {
        return sum_prefix(r) - sum_prefix(l - 1);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1);
    Fenwick fw(n);
    for (int i = 1; i <= n; ++i) {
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
            fw.add(k, u - a[k]);
            a[k] = u;
        } else {
            int l, r;
            cin >> l >> r;
            cout << fw.sum_range(l, r) << '\n';
        }
    }
    return 0;
}
