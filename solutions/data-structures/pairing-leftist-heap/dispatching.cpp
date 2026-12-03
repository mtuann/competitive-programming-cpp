// Problem: P1552 [APIO2012] Dispatching (派遣)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P1552
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/dispatching/
// N <= 1e5 ninjas in a tree rooted at the Master (B_i = 0); every other ninja has a boss B_i < i. Salary
// 1 <= C_i <= M, leadership 1 <= L_i <= 1e9, budget M <= 1e9. Choose a manager u and dispatch ninjas of u's
// subtree (u included or not) with total salary <= M; maximize L_u * (number dispatched). Print the maximum.
// For a fixed u, the best set is the cheapest salaries of the subtree. Keep, for every node, a leftist
// MAX-heap of the salaries it keeps; merge the children's heaps into the node, pop the largest salary while
// the sum exceeds M. A salary popped at a node is never needed above it (an ancestor's set is the cheapest
// prefix of a superset). B_i < i, so going i = N..1 visits every child before its boss: no DFS needed.
// Built on templates/data-structures/leftist-heap-meldable-pq.cpp: same merge, max-heap order, no DSU
// (each heap is reached through its tree node's root[]).

#include <algorithm>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct LeftistMaxHeap {
    vector<long long> key;
    vector<int> lc, rc, dist;

    explicit LeftistMaxHeap(int n) : key(n + 1), lc(n + 1), rc(n + 1), dist(n + 1, 1) { dist[0] = 0; }

    int merge(int x, int y) {  // roots (0 = empty) -> root of the union; the larger key on top
        if (!x || !y) return x | y;
        if (key[y] > key[x]) swap(x, y);
        rc[x] = merge(rc[x], y);
        if (dist[lc[x]] < dist[rc[x]]) swap(lc[x], rc[x]);
        dist[x] = dist[rc[x]] + 1;
        return x;
    }

    int pop(int r) { return merge(lc[r], rc[r]); }  // root r -> root of the rest
};

int main() {
    int n;
    long long budget;
    if (scanf("%d %lld", &n, &budget) != 2) return 0;
    vector<int> boss(n + 1);
    vector<long long> lead(n + 1);
    LeftistMaxHeap h(n);
    for (int i = 1; i <= n; ++i) scanf("%d %lld %lld", &boss[i], &h.key[i], &lead[i]);

    vector<int> root(n + 1);
    vector<long long> sum(n + 1);  // up to 1e5 * 1e9 before the pops: long long
    vector<int> cnt(n + 1);
    for (int i = 1; i <= n; ++i) root[i] = i, sum[i] = h.key[i], cnt[i] = 1;

    long long best = 0;  // L * count up to 1e9 * 1e5
    for (int i = n; i >= 1; --i) {  // every child j > i is already merged into i
        while (sum[i] > budget) {  // while, not if: one merge can push the sum over by many salaries
            sum[i] -= h.key[root[i]];
            --cnt[i];
            root[i] = h.pop(root[i]);
        }
        best = max(best, lead[i] * cnt[i]);
        int b = boss[i];
        if (b) {
            root[b] = h.merge(root[b], root[i]);
            sum[b] += sum[i];
            cnt[b] += cnt[i];
        }
    }
    printf("%lld\n", best);
    return 0;
}
