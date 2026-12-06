// Problem: P1456 Monkey King
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P1456
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/monkeyking/
// Idea: no meldable heap: a DSU over the monkeys, and for every DSU root a std::priority_queue of the group's
// strengths. A quarrel pops the top of both groups, pushes the halves back, and merges the smaller queue into the
// larger one element by element (small to large), then prints the new top.
// Several test cases until end of file: every array is rebuilt per case.
// Complexity: each strength moves O(log N) times, O(log N) per push: O((N + M) log^2 N) per test, O(N) memory.

#include <cstdio>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

vector<int> fa;
int find(int x) {
    while (fa[x] != x) x = fa[x] = fa[fa[x]];
    return x;
}

int main() {
    int n;
    while (scanf("%d", &n) == 1) {
        fa.assign(n + 1, 0);
        vector<priority_queue<int>> pq(n + 1);
        for (int i = 1; i <= n; ++i) {
            int s;
            scanf("%d", &s);
            fa[i] = i;
            pq[i].push(s);
        }
        int m;
        scanf("%d", &m);
        while (m--) {
            int x, y;
            scanf("%d %d", &x, &y);
            int a = find(x), b = find(y);
            if (a == b) {
                printf("-1\n");
                continue;
            }
            for (int r : {a, b}) {  // the strongest of each group fights and halves
                int s = pq[r].top();
                pq[r].pop();
                pq[r].push(s / 2);
            }
            if (pq[a].size() < pq[b].size()) swap(a, b);  // a keeps the larger queue
            while (!pq[b].empty()) {
                pq[a].push(pq[b].top());
                pq[b].pop();
            }
            fa[b] = a;
            printf("%d\n", pq[a].top());
        }
    }
    return 0;
}
