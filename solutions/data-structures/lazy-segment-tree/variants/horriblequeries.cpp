// Problem: HORRIBLE - Horrible Queries
// Judge: SPOJ
// Source URL: https://www.spoj.com/problems/HORRIBLE/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/lazy-segment-tree/horriblequeries/
// Idea: two Fenwick trees instead of a lazy segment tree. With d the difference array of a (a[i] = d[1] + ... + d[i]),
//   prefix(x) = a[1] + ... + a[x] = sum_{i<=x} d[i] * (x - i + 1) = (x + 1) * sum d[i] - sum i * d[i],
// so B1 holds d[i] and B2 holds i * d[i]. "add v on [p, q]" is d[p] += v, d[q + 1] -= v (two point updates in each
// tree), and the range sum is prefix(q) - prefix(p - 1).
// Convention: 1-based, inclusive [p, q], as read; p > q is swapped (defensive, like the main file).
// Complexity: O(log N) per command, O(N) memory per test case. Sums reach 1e17: long long.

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;
    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}
    void add(int i, long long v) {
        for (; i <= n; i += i & -i) bit[i] += v;
    }
    long long sum(int i) const {
        long long r = 0;
        for (; i > 0; i -= i & -i) r += bit[i];
        return r;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int tc;
    cin >> tc;
    while (tc--) {
        int n, c;
        cin >> n >> c;
        Fenwick b1(n + 1), b2(n + 1);  // size n + 1 so that d[q + 1] with q = n is a valid index
        auto add_d = [&](int i, long long v) {
            b1.add(i, v);
            b2.add(i, v * i);
        };
        auto prefix = [&](int x) { return (x + 1) * b1.sum(x) - b2.sum(x); };
        while (c--) {
            int type, p, q;
            cin >> type >> p >> q;
            if (p > q) swap(p, q);
            if (type == 0) {
                long long v;
                cin >> v;
                add_d(p, v);
                add_d(q + 1, -v);
            } else {
                cout << prefix(q) - prefix(p - 1) << '\n';
            }
        }
    }
    return 0;
}
