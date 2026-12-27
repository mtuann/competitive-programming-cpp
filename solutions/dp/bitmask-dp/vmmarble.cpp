#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

/*
Problem: VMMARBLE - Phân loại bi (VM 14 Bài 13)
Judge: VNOJ
URL: https://oj.vnoi.info/problem/vmmarble
Topic: DP, bitmask DP, assignment, parity counting

Every box gets a label: the one color it keeps (a box that ends empty can take any
label). Every color that appears needs at least one box with its label.

K = 1 (M <= 10): every marble outside its labeled box costs exactly one move, so
maximize the marbles kept in place with a DP over the set of covered colors.

K = 2 (M <= 3): fix the labels. Group (box i, color j != label) holds A[i][j] marbles;
ship them in pairs, ceil(A/2) moves, total D0. The odd groups leave one single marble
("token"); one move can carry two tokens of different colors. A box with label c and
tokens of both other colors a, b is a "B_c box"; a box with label x and one token y is
an "S_xy box". A move saves (compared with D0) only when a box sends two tokens and
each one lands on its keeper or on a token of its own color. That happens when
- B_c goes into an S_ab or S_ba box (a "slot" for c), or into another B box;
- three B boxes of three different labels: two send to the third (saves 2).
An S_xy box can also relay: B_y sends its tokens {x, z} there, x lands on its keeper,
z stays, and the S box is now a B_x box (no saving, but the demand moved from y to x).
So every B_c is a demand at c, every S_xy is either a slot for the third color z or a
relay (+1 at y, -1 at x). With d_c = slots - demands and r_c = max(0, -d_c) unmet
demands, the unmet B boxes still pair up or form triangles:
  saved = (number of B boxes) - sum r_c + floor((sum r_c + min r_c) / 2).
The DP over boxes keeps (d_0, d_1, d_2, covered colors) and the least cost
D0 - (number of B boxes); every |d_c| <= N.
This model was checked against an exact search over all box-type counts (sum <= 6,
plus 3000 random larger ones) and the BFS brute force (vmmarble.brute.cpp).
Judge status (VNOJ, 2026-12-03): 19 of 20 scored tests; test 19 (K = 2, N about 35) is
Wrong Answer, cause not found. Ruled out by testing: a mistake in the saving formula or in
the DP over labelings, and extra savings from even groups, carrier marbles or paid moves
(exact searches on small cases).
*/

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    long long k;
    cin >> n >> m >> k;
    vector<vector<long long>> a(n, vector<long long>(max(m, 3), 0));
    int required = 0;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < m; ++j) {
            cin >> a[i][j];
            if (a[i][j] > 0) required |= 1 << j;
        }

    if (k == 1) {
        // dp[mask] = most marbles kept in place, mask = colors that already have a keeper
        const long long NEG = LLONG_MIN / 4;
        long long total = 0;
        vector<long long> dp(1 << m, NEG);
        dp[0] = 0;
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < m; ++j) total += a[i][j];
            vector<long long> next(1 << m, NEG);
            for (int mask = 0; mask < (1 << m); ++mask) {
                if (dp[mask] == NEG) continue;
                for (int c = 0; c < m; ++c)
                    next[mask | 1 << c] = max(next[mask | 1 << c], dp[mask] + a[i][c]);
            }
            dp.swap(next);
        }
        long long best = NEG;
        for (int mask = 0; mask < (1 << m); ++mask)
            if ((mask & required) == required) best = max(best, dp[mask]);
        cout << total - best << '\n';
        return 0;
    }

    // K = 2, colors 0..2 (missing colors are all-zero and need no keeper)
    const int OFF = n, W = 2 * n + 1;
    const int INF = INT_MAX / 2;
    auto idx = [&](int d0, int d1, int d2, int cov) {
        return (((d0 + OFF) * W + (d1 + OFF)) * W + (d2 + OFF)) * 8 + cov;
    };
    vector<int> dp((size_t)W * W * W * 8, INF), next(dp.size(), INF);
    dp[idx(0, 0, 0, 0)] = 0;
    for (int i = 0; i < n; ++i) {
        fill(next.begin(), next.end(), INF);
        // options: (label, cost, change of d); an S box has two roles
        struct Option { int label, cost, dd[3]; };
        vector<Option> opts;
        for (int c = 0; c < 3; ++c) {
            long long moves = 0;
            vector<int> odd;
            for (int j = 0; j < 3; ++j)
                if (j != c) {
                    moves += (a[i][j] + 1) / 2;
                    if (a[i][j] % 2) odd.push_back(j);
                }
            if (odd.size() == 2) {  // B_c box: counted as a saving, needs a landing for c
                opts.push_back({c, (int)moves - 1, {0, 0, 0}});
                opts.back().dd[c] = -1;
            } else if (odd.size() == 1) {
                int y = odd[0], z = 3 - c - y;
                opts.push_back({c, (int)moves, {0, 0, 0}});  // slot for the third color
                opts.back().dd[z] = +1;
                opts.push_back({c, (int)moves, {0, 0, 0}});  // relay: B_y arrives, leaves as B_c
                opts.back().dd[y] = +1, opts.back().dd[c] = -1;
            } else {
                opts.push_back({c, (int)moves, {0, 0, 0}});
            }
        }
        // after i boxes every |d_c| <= i
        for (int d0 = -i; d0 <= i; ++d0)
            for (int d1 = -i; d1 <= i; ++d1)
                for (int d2 = -i; d2 <= i; ++d2)
                    for (int cov = 0; cov < 8; ++cov) {
                        int cur = dp[idx(d0, d1, d2, cov)];
                        if (cur >= INF) continue;
                        for (const Option &o : opts) {
                            int &cell = next[idx(d0 + o.dd[0], d1 + o.dd[1], d2 + o.dd[2],
                                                 cov | 1 << o.label)];
                            cell = min(cell, cur + o.cost);
                        }
                    }
        dp.swap(next);
    }
    long long best = LLONG_MAX;
    for (int d0 = -n; d0 <= n; ++d0)
        for (int d1 = -n; d1 <= n; ++d1)
            for (int d2 = -n; d2 <= n; ++d2)
                for (int cov = 0; cov < 8; ++cov) {
                    if ((cov & required) != required) continue;
                    int cur = dp[idx(d0, d1, d2, cov)];
                    if (cur >= INF) continue;
                    int r[3] = {max(0, -d0), max(0, -d1), max(0, -d2)};
                    int sum = r[0] + r[1] + r[2], lo = min({r[0], r[1], r[2]});
                    best = min(best, (long long)cur + sum - (sum + lo) / 2);
                }
    cout << best << '\n';
    return 0;
}
