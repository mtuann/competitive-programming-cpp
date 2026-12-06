// Problem: Second Sum (ABC140 E)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc140/tasks/abc140_e
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/secondsum/
// Idea: the same contribution count, built the other way: visit the values from the LARGEST down and INSERT each
// position into a std::set after it is counted. When v is visited, the set holds exactly the positions of the
// larger values, so l1, l2 (left) and r1, r2 (right) are the two predecessors and two successors of p.
// Sentinels 0, 0 on the left and n + 1, n + 1 on the right stand for "no larger value" (width 0 past them).
// v is the second largest of [L, R] when L in (l2, l1], R in [p, r1), or L in (l1, p], R in [r1, r2).
// Complexity: O(N log N) time, O(N) memory.

#include <iostream>
#include <iterator>
#include <set>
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

    multiset<int> larger = {0, 0, n + 1, n + 1};  // two sentinels on each side
    long long answer = 0;
    for (int v = n; v >= 1; --v) {
        int p = pos[v];
        auto it = larger.lower_bound(p);  // first larger position to the right (or a sentinel n + 1)
        int r1 = *it, r2 = *next(it);
        int l1 = *prev(it), l2 = *prev(prev(it));
        long long ranges = 0;
        if (l1 >= 1) ranges += 1LL * (l1 - l2) * (r1 - p);  // the larger value is at l1
        if (r1 <= n) ranges += 1LL * (p - l1) * (r2 - r1);  // the larger value is at r1
        answer += ranges * v;
        larger.insert(p);
    }

    cout << answer << '\n';
    return 0;
}
