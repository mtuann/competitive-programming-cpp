// Brute force for VNOJ VMSCALE: plain interval DP over every pivot, per query.
// g(L, R) = 0 when the interval has at most one candidate, else
//   g(L, R) = min over pivots T in [L, R] of cost(T) + max(g(L, T - 1), g(T + 1, R)),
// where cost(T) = number of nonzero digits of T in balanced ternary (digits -1, 0, 1), computed here
// by trying every digit string with 10 digits (3^10 = 59049 > 2 * 10000). O(len^3) per query: small
// intervals only.
#include <algorithm>
#include <iostream>
#include <map>
#include <vector>

using namespace std;

int main() {
    map<int, int> cost;   // value -> fewest nonzero digits over all balanced ternary strings of 10 digits
    for (int code = 0; code < 59049; ++code) {
        int v = 0, nz = 0, p = 1, t = code;
        for (int d = 0; d < 10; ++d, p *= 3) {
            int digit = t % 3 - 1;
            t /= 3;
            v += digit * p;
            nz += digit != 0;
        }
        if (v >= 1 && v <= 10000 && (!cost.count(v) || nz < cost[v])) cost[v] = nz;
    }
    int q;
    cin >> q;
    while (q--) {
        int L, R;
        cin >> L >> R;
        int len = R - L + 1;
        // g[a][b] for the sub-interval [L + a, L + b]; empty or single intervals cost 0.
        vector<vector<int>> g(len + 1, vector<int>(len + 1, 0));
        for (int span = 2; span <= len; ++span)
            for (int a = 0; a + span - 1 < len; ++a) {
                int b = a + span - 1, best = 1 << 30;
                for (int t = a; t <= b; ++t) {
                    int left = t > a ? g[a][t - 1] : 0, right = t < b ? g[t + 1][b] : 0;
                    best = min(best, cost[L + t] + max(left, right));
                }
                g[a][b] = best;
            }
        cout << g[0][len - 1] << '\n';
    }
    return 0;
}
