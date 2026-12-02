// Template: Fenwick tree / BIT
// Signal: point updates plus prefix or range sums.
// Assumes: 1-based a[1..n], natively (lowbit(0) = 0, so position 0 cannot exist); inclusive ranges, sum_range(l, r) = sum_prefix(r) - sum_prefix(l - 1); combine = addition.
// Exposes: Fenwick with add(idx, delta), sum_prefix(idx), sum_range(l, r).
// Complexity: O(log n) per update or query, O(n) memory.
// Main trap: calling add(0, ...) (the loop never ends) or feeding it 0-based indices; 1-based judge input goes in as read.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/fenwick-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/fenwick-tree/cvp00001/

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
    Fenwick fw(5);
    fw.add(1, 3);
    fw.add(3, 4);
    fw.add(5, 2);
    cout << fw.sum_range(2, 5) << '\n';
    return 0;
}
