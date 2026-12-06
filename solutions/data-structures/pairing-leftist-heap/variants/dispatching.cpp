// Problem: P1552 [APIO2012] Dispatching
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P1552
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/dispatching/
// Idea: small to large with std::priority_queue instead of a meldable heap. Each node owns a max-heap of the
// salaries of its best set (plus their sum). To merge a child into its parent, swap so that the parent holds the
// larger heap, then push the smaller heap's elements one by one; then pop the largest salary while sum > M.
// Since B_i < i, the loop i = N..1 meets every node after all its children.
// Complexity: every salary moves O(log N) times (each move at least doubles its heap), O(log N) per push:
// O(N log^2 N) time, O(N) memory.

#include <cstdio>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n;
    long long m;
    if (scanf("%d %lld", &n, &m) != 2) return 0;
    vector<int> boss(n + 1);
    vector<long long> lead(n + 1), sum(n + 1);
    vector<priority_queue<long long>> heap(n + 1);
    for (int i = 1; i <= n; ++i) {
        long long c;
        scanf("%d %lld %lld", &boss[i], &c, &lead[i]);
        heap[i].push(c);
        sum[i] = c;
    }
    long long best = 0;
    for (int i = n; i >= 1; --i) {
        while (sum[i] > m) {  // children are already merged in: trim to the budget
            sum[i] -= heap[i].top();
            heap[i].pop();
        }
        best = max(best, lead[i] * (long long)heap[i].size());
        int b = boss[i];
        if (b == 0) continue;
        if (heap[b].size() < heap[i].size()) swap(heap[b], heap[i]);  // O(1) swap of the containers
        while (!heap[i].empty()) {
            heap[b].push(heap[i].top());
            heap[i].pop();
        }
        sum[b] += sum[i];
    }
    printf("%lld\n", best);
    return 0;
}
