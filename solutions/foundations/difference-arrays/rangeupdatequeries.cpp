// CSES 1651 - Range Update Queries: the difference array of x kept in a Fenwick tree.
// 1-based like the input and the Fenwick template: range add [a, b] = two point updates of diff,
// and the value x[k] = diff[1] + ... + diff[k] is a prefix sum.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/difference-arrays/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/difference-arrays/rangeupdatequeries/
#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {  // 1-based, the same add / sum_prefix as templates/data-structures/fenwick-point-prefix.cpp
    int n;
    vector<long long> bit;

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    void add(int idx, long long delta) {  // diff[idx] += delta
        for (; idx <= n; idx += idx & -idx) {
            bit[idx] += delta;
        }
    }

    long long sum_prefix(int idx) const {  // diff[1] + ... + diff[idx]
        long long result = 0;
        for (; idx > 0; idx -= idx & -idx) {
            result += bit[idx];
        }
        return result;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;

    Fenwick bit(n);
    long long previous = 0;
    for (int i = 1; i <= n; ++i) {
        long long value;
        cin >> value;
        bit.add(i, value - previous);
        previous = value;
    }

    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int a, b;
            long long u;
            cin >> a >> b >> u;
            bit.add(a, u);
            if (b + 1 <= n) bit.add(b + 1, -u);
        } else {
            int k;
            cin >> k;
            cout << bit.sum_prefix(k) << '\n';
        }
    }

    return 0;
}
