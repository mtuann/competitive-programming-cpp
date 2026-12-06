// Problem: Traffic Lights
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1163
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/heaps-and-ordered-sets/trafficlights/
// Idea: offline, in reverse. After all n lights the passages are known (sort the positions). Removing the lights
// in reverse order only MERGES passages, so the longest passage can only grow: answer[n] is the largest gap of the
// full sorted array, and removing light i (with its neighbors in a doubly linked list over the sorted order)
// gives answer[i - 1] = max(answer[i], right - left). No ordered set or heap needed.
// Complexity: O(n log n) for the sort, then O(n); O(n) memory.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int x, n;
    cin >> x >> n;
    vector<int> p(n);
    for (int &v : p) cin >> v;

    // sorted positions with the two ends: pos[0] = 0, pos[n + 1] = x
    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i;
    sort(order.begin(), order.end(), [&](int i, int j) { return p[i] < p[j]; });
    vector<int> pos(n + 2), where(n);  // where[i] = index in pos of light i
    pos[0] = 0;
    pos[n + 1] = x;
    for (int k = 0; k < n; ++k) {
        pos[k + 1] = p[order[k]];
        where[order[k]] = k + 1;
    }

    vector<int> prv(n + 2), nxt(n + 2);
    int best = 0;
    for (int k = 0; k <= n + 1; ++k) {
        prv[k] = k - 1;
        nxt[k] = k + 1;
        if (k > 0) best = max(best, pos[k] - pos[k - 1]);
    }

    vector<int> answer(n);
    for (int i = n - 1; i >= 0; --i) {
        answer[i] = best;  // the longest passage with lights 0..i present
        int k = where[i];
        int l = prv[k], r = nxt[k];
        best = max(best, pos[r] - pos[l]);  // remove light i: its two passages merge
        nxt[l] = r;
        prv[r] = l;
    }

    for (int i = 0; i < n; ++i) cout << answer[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
