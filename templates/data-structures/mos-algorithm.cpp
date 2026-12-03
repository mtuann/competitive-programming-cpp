// Template: Mo's algorithm (offline range queries on a static array by moving one window)
// Signal: many range queries [l, r] on one array that never changes, all known before answering, and the answer of
//         a window is cheap to update when one element enters or leaves it (counts of values, pairs, a sum of f(count)).
// Assumes: positions are 0-based and queries inclusive [l, r] with 0 <= l <= r < n (read 1-based input with l - 1,
//          r - 1); add(i) / remove(i) put a[i] into / take it out of the window and are exact inverses; output(idx)
//          reads the answer of the current window, which is exactly [l, r] of query idx.
// Exposes: MoAlgorithm(n), add_query(l, r, idx), process(add, remove, output) -> number of add/remove calls made.
// Complexity: O(n * sqrt(q) + q log q) add/remove calls with block = n / sqrt(q) (about (n + q) * sqrt(n) when q ~ n);
//             O(q) memory besides the window state.
// Main trap: shrinking before extending (the window becomes negative and counts go below zero), and add/remove that
//            are not exact inverses (forgetting to subtract the old contribution before changing a count).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/mos-algorithm/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/mos-algorithm/powerfularray/

#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>

using namespace std;

struct MoQuery {
    int l, r, idx;
};

struct MoAlgorithm {
    int n, block = 1;
    vector<MoQuery> queries;

    explicit MoAlgorithm(int n) : n(n) {}

    void add_query(int l, int r, int idx) { queries.push_back({l, r, idx}); }

    template <class Add, class Remove, class Output>
    long long process(Add &&add, Remove &&remove, Output &&output) {
        int q = (int)queries.size();
        block = max(1, (int)(n / sqrt((double)max(1, q))));  // B = n / sqrt(q): balances q * B left moves vs n * n / B right moves
        sort(queries.begin(), queries.end(), [&](const MoQuery &a, const MoQuery &b) {
            int ba = a.l / block, bb = b.l / block;
            if (ba != bb) return ba < bb;
            return (ba & 1) ? a.r > b.r : a.r < b.r;  // odd blocks sweep r downwards ("snake" order)
        });
        long long moves = 0;
        int cur_l = 0, cur_r = -1;  // the empty window
        for (const MoQuery &qu : queries) {
            while (cur_l > qu.l) add(--cur_l), ++moves;  // extend first ...
            while (cur_r < qu.r) add(++cur_r), ++moves;
            while (cur_l < qu.l) remove(cur_l++), ++moves;  // ... then shrink: the window never becomes negative
            while (cur_r > qu.r) remove(cur_r--), ++moves;
            output(qu.idx);
        }
        return moves;
    }
};

int main() {
    // Number of distinct values in a[l..r] (0-based, inclusive).
    vector<int> a = {1, 2, 1, 3, 2};
    vector<int> freq(4, 0), answers(3);
    int distinct = 0;
    auto add = [&](int i) { distinct += freq[a[i]]++ == 0; };
    auto remove = [&](int i) { distinct -= --freq[a[i]] == 0; };

    MoAlgorithm mo((int)a.size());
    mo.add_query(0, 2, 0);  // {1, 2, 1} -> 2
    mo.add_query(1, 4, 1);  // {2, 1, 3, 2} -> 3
    mo.add_query(3, 3, 2);  // {3} -> 1
    mo.process(add, remove, [&](int idx) { answers[idx] = distinct; });

    for (int x : answers) cout << x << ' ';
    cout << '\n';  // 2 3 1
    return 0;
}
