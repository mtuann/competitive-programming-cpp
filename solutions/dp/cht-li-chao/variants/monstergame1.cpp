// Problem: Monster Game I (variant: Li Chao tree over the strengths 1..1e6)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2084
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/cht-li-chao/monstergame1/
// Same DP as the main solution: dp[i] = min over the previous kill j (or the start, f_0 = x, dp[0] = 0) of
// dp[j] + f_j * s_i, one line y = f_j * X + dp[j] per kill, queried at X = s_i. A Li Chao tree over the integer
// domain [1, 1e6] ignores both sorted orders, so it needs no deque argument (and would also solve Monster Game II).
// O(n log C) with C = 1e6. Values: dp <= 1e12 and f * s <= 1e12, so long long is enough.

#include <iostream>
#include <vector>

using namespace std;

struct Line {
    long long m, b;
    long long at(long long x) const { return m * x + b; }
};

struct LiChaoMin {
    int lo, hi;
    vector<Line> tree;
    vector<char> has;

    LiChaoMin(int lo, int hi) : lo(lo), hi(hi), tree(4 * (hi - lo + 1)), has(4 * (hi - lo + 1), 0) {}

    void add(Line line) {
        int node = 1, l = lo, r = hi;
        while (true) {
            if (!has[node]) {
                tree[node] = line;
                has[node] = 1;
                return;
            }
            int mid = l + (r - l) / 2;
            bool left_better = line.at(l) < tree[node].at(l);
            bool mid_better = line.at(mid) < tree[node].at(mid);
            if (mid_better) swap(tree[node], line);
            if (l == r) return;
            if (left_better != mid_better) {
                node = 2 * node, r = mid;
            } else {
                node = 2 * node + 1, l = mid + 1;
            }
        }
    }

    long long query(int x) const {
        int node = 1, l = lo, r = hi;
        long long best = tree[1].at(x);
        while (has[node]) {
            best = min(best, tree[node].at(x));
            if (l == r) break;
            int mid = l + (r - l) / 2;
            if (x <= mid) {
                node = 2 * node, r = mid;
            } else {
                node = 2 * node + 1, l = mid + 1;
            }
        }
        return best;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long x;
    cin >> n >> x;
    vector<int> s(n), f(n);
    for (auto& v : s) cin >> v;
    for (auto& v : f) cin >> v;

    LiChaoMin tree(1, 1000000);
    tree.add({x, 0});
    long long dp = 0;
    for (int i = 0; i < n; i++) {
        dp = tree.query(s[i]);
        tree.add({f[i], dp});
    }
    cout << dp << '\n';
    return 0;
}
