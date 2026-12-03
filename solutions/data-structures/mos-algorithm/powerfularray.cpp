// Problem: Powerful Array
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/86/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/mos-algorithm/powerfularray/
// Mo's algorithm (templates/data-structures/mos-algorithm.cpp): the window keeps K_s for every value and
// power = sum K_s^2 * s; one more s changes power by (2K_s + 1) * s, one less by -(2K_s - 1) * s.
// Positions 0-based inside (the input's l, r become l - 1, r - 1). O(n sqrt(t)) moves, 64-bit answers.

#include <algorithm>
#include <cmath>
#include <iostream>
#include <string>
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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, t;
    cin >> n >> t;
    vector<int> a(n);
    int max_value = 0;
    for (int &x : a) cin >> x, max_value = max(max_value, x);

    MoAlgorithm mo(n);
    for (int i = 0; i < t; ++i) {
        int l, r;
        cin >> l >> r;
        mo.add_query(l - 1, r - 1, i);
    }

    vector<long long> cnt(max_value + 1, 0), ans(t);
    long long power = 0;
    auto add = [&](int i) { power += (2 * cnt[a[i]] + 1) * a[i]; ++cnt[a[i]]; };
    auto remove = [&](int i) { --cnt[a[i]]; power -= (2 * cnt[a[i]] + 1) * a[i]; };
    mo.process(add, remove, [&](int idx) { ans[idx] = power; });

    string out;
    for (long long x : ans) out += to_string(x), out += '\n';
    cout << out;
    return 0;
}
