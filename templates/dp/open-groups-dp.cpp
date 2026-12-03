// Template: open-groups DP - count the ways to split values into groups by the number of groups still open.
// Signal: split items into groups (teams, segments of a chain) whose cost is max - min of the group; count or optimise
//   the total; n <= ~100..2000 and a small bound on the total cost.
// Assumes: values in a 0-based vector, sorted inside; groups are sets of items (items are distinct even when values are
//   equal); cost of a group = max - min; ways[c] for every total cost c = 0..X inclusive (X + 1 cells).
// State: after the first i sorted values, f[j][c] = number of ways in which j groups are still open (have a minimum but
//   no maximum yet) and the cost paid so far is c.
// Trick: max - min = sum of the gaps between consecutive sorted values inside [min, max], so before value i every open
//   group pays the gap (t[i] - t[i-1]): c grows by gap * j. The cost never decreases, so c > X can be dropped.
// Transitions for value i: alone (open and close at once) / open a new group / join one of the j open groups and keep it
//   open / join one of the j open groups and close it (it becomes that group's maximum).
// Exposes: count_by_cost(t, X) -> ways[0..X] modulo MOD; the answer to "total cost <= X" is their sum.
// Complexity: O(n^2 * X) time, O(n * X) memory (two layers).
// Main trap: adding the gap to the cost only once per step instead of once per open group.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/open-groups-dp/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1000000007;

vector<long long> count_by_cost(vector<int> t, int X) {
    sort(t.begin(), t.end());
    int n = t.size();
    // f[j][c]: j open groups, cost c (only the current layer is kept)
    vector<vector<long long>> f(n + 2, vector<long long>(X + 1, 0)), g = f;
    f[0][0] = 1;
    for (int i = 0; i < n; ++i) {
        int gap = i ? t[i] - t[i - 1] : 0;
        for (auto &row : g) fill(row.begin(), row.end(), 0);
        for (int j = 0; j <= i; ++j)
            for (int c = 0; c <= X; ++c) {
                if (!f[j][c]) continue;
                long long nc = c + 1LL * gap * j;      // every open group pays the gap
                if (nc > X) continue;                  // the cost never decreases: drop it
                long long v = f[j][c];
                g[j][nc] = (g[j][nc] + v * (j + 1)) % MOD;             // alone, or join and stay open
                g[j + 1][nc] = (g[j + 1][nc] + v) % MOD;               // open a new group
                if (j) g[j - 1][nc] = (g[j - 1][nc] + v * j) % MOD;    // join and close
            }
        swap(f, g);
    }
    return f[0];                                       // every group closed
}

int main() {
    // CSES 1665 sample: skills 2 5 3, penalty at most 2 -> 3 divisions.
    vector<long long> w = count_by_cost({2, 5, 3}, 2);
    long long total = 0;
    for (long long x : w) total += x;
    cout << total % MOD << '\n';   // 3
    return 0;
}
