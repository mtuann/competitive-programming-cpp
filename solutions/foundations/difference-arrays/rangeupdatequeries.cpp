// CSES 1651 - Range Update Queries: the difference array of x kept in a Fenwick tree.
// 0-based, inclusive ranges (same convention as Prefix Sums and the Fenwick template): the input is converted
// once after reading. Range add [l, r] = two point updates of diff; x[k] = diff[0] + ... + diff[k].
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/difference-arrays/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/difference-arrays/rangeupdatequeries/
#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {  // public API 0-based; the tree inside is 1-based (idx & -idx is 0 at 0)
    int n;
    vector<long long> bit;

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    void add(int idx, long long delta) {  // diff[idx] += delta
        for (++idx; idx <= n; idx += idx & -idx) {
            bit[idx] += delta;
        }
    }

    long long sum_prefix(int idx) const {  // diff[0] + ... + diff[idx]
        long long result = 0;
        for (++idx; idx > 0; idx -= idx & -idx) {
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
    for (int i = 0; i < n; ++i) {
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
            long long delta;
            cin >> a >> b >> delta;
            int l = a - 1, r = b - 1;  // 1-based [a, b] -> 0-based inclusive [l, r]
            bit.add(l, delta);
            if (r + 1 < n) bit.add(r + 1, -delta);
        } else {
            int k;
            cin >> k;
            cout << bit.sum_prefix(k - 1) << '\n';  // 1-based k -> 0-based k - 1
        }
    }

    return 0;
}
