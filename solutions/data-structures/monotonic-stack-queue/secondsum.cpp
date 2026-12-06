// Problem: Second Sum (ABC140 E)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc140/tasks/abc140_e
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/secondsum/
// Topic: contribution counting with a doubly linked list (the k-th neighbor generalization, k = 2)
// Idea: visit the values from
// the smallest up and delete each position after it is counted. When value v is visited, the positions
// still in the list hold exactly the values larger than v, so its two nearest neighbors on each side
// (l1, l2 to the left, r1, r2 to the right) are read in O(1). v is the second largest of [L, R] exactly
// when the range contains one larger value: L in (l2, l1] and R in [p, r1), or L in (l1, p] and R in [r1, r2).
// Complexity: O(N) time and memory.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> pos(n + 1);
    for (int i = 1; i <= n; ++i) {
        int p;
        cin >> p;
        pos[p] = i;
    }

    // Positions 1..n, with sentinels 0 and n + 1 that are never deleted; prv[0] = 0 and nxt[n + 1] = n + 1,
    // so a step past a sentinel stays on it and the width it gives is 0.
    vector<int> prv(n + 2), nxt(n + 2);
    for (int i = 0; i <= n + 1; ++i) {
        prv[i] = i > 0 ? i - 1 : 0;
        nxt[i] = i <= n ? i + 1 : n + 1;
    }

    long long answer = 0;
    for (int v = 1; v <= n; ++v) {
        int p = pos[v];
        int l1 = prv[p], l2 = prv[l1];
        int r1 = nxt[p], r2 = nxt[r1];
        long long ranges = 0;
        if (l1 >= 1) ranges += 1LL * (l1 - l2) * (r1 - p);      // the larger value is at l1
        if (r1 <= n) ranges += 1LL * (p - l1) * (r2 - r1);      // the larger value is at r1
        answer += ranges * v;
        nxt[l1] = r1;  // delete p
        prv[r1] = l1;
    }

    cout << answer << '\n';
    return 0;
}
