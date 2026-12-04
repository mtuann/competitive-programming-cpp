// Template: coordinate compression (sort + unique + lower_bound), with the way back and interval blocks.
// Use when: values up to 1e9 or 1e18 must become array indices (counts, a Fenwick tree, a grid), and only
//           their order or equality matters; every value that will ever be looked up is known first.
// Assumes: 0-based ranks 0..m-1 (use rank + 1 for a 1-based Fenwick tree); rank(x) needs x in the list.
//          Interval blocks: a closed integer interval [l, r] is stored half-open as [l, r + 1);
//          block k is [xs[k], xs[k + 1]) and has length xs[k + 1] - xs[k].
// Exposes: Compressor { add(x), build(), rank(x), value(r), size(), count_le(x) },
//          compress(a) -> ranks of a, in place of the values.
// Complexity: O(n log n) to build; O(log m) per rank / count_le; 8 bytes per distinct value.
// Main trap: looking up a value that was never added (lower_bound silently returns the next larger one);
//            compressing interval endpoints without r + 1 merges the gap between two intervals.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/sorting/
//   Note:  https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting/reordercards/

#include <algorithm>
#include <cassert>
#include <iostream>
#include <vector>

using namespace std;

struct Compressor {
    vector<long long> xs;

    void add(long long x) { xs.push_back(x); }

    void build() {
        sort(xs.begin(), xs.end());
        xs.erase(unique(xs.begin(), xs.end()), xs.end());
    }

    int size() const { return (int)xs.size(); }

    // Rank of a value that was added: 0 for the smallest distinct value.
    int rank(long long x) const {
        int r = (int)(lower_bound(xs.begin(), xs.end(), x) - xs.begin());
        assert(r < size() && xs[r] == x);
        return r;
    }

    // The way back: the value whose rank is r.
    long long value(int r) const { return xs[r]; }

    // Number of distinct values <= x; works for any x, added or not.
    int count_le(long long x) const { return (int)(upper_bound(xs.begin(), xs.end(), x) - xs.begin()); }
};

// Replaces every value by its rank among the distinct values; returns the sorted distinct values.
vector<long long> compress(vector<long long> &a) {
    vector<long long> xs = a;
    sort(xs.begin(), xs.end());
    xs.erase(unique(xs.begin(), xs.end()), xs.end());
    for (long long &v : a) v = lower_bound(xs.begin(), xs.end(), v) - xs.begin();
    return xs;
}

int main() {
    vector<long long> a = {100, 5, 1000000000, 5, 42};
    vector<long long> xs = compress(a);
    for (long long r : a) cout << r << ' ';  // 2 0 3 0 1
    cout << '\n' << xs.size() << '\n';       // 4

    // Closed intervals [1, 10], [1, 4], [6, 10] on integer cells: keep l and r + 1.
    Compressor c;
    for (auto [l, r] : vector<pair<long long, long long>>{{1, 10}, {1, 4}, {6, 10}}) {
        c.add(l);
        c.add(r + 1);
    }
    c.build();
    for (int k = 0; k + 1 < c.size(); ++k)  // blocks [1, 5) [5, 6) [6, 11)
        cout << '[' << c.value(k) << ", " << c.value(k + 1) << ") ";
    cout << '\n';
    return 0;
}
