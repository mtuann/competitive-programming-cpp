// Problem: Planets Cycles
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1751
// Topic: functional graph, tail length and cycle length of every vertex
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/functional-graphs/
// Idea: the walk from v visits tail[v] planets before its cycle, then the cycle's cyc[v] planets, and the next
// teleport repeats a planet. So the answer is tail[v] + cyc[v]. Walk from every unvisited planet with an
// explicit path (no recursion: a path can be 2e5 long), close new cycles, then fill the path backwards. O(n).

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> next(n + 1);  // planets 1..n, as in the input
    for (int v = 1; v <= n; ++v) cin >> next[v];

    vector<int> tail(n + 1), cyc(n + 1), state(n + 1, 0), pos(n + 1, -1), path;  // state: 0 new, 1 on the path, 2 done
    for (int s = 1; s <= n; ++s) {
        if (state[s]) continue;
        path.clear();
        int v = s;
        while (state[v] == 0) {
            state[v] = 1;
            pos[v] = (int)path.size();
            path.push_back(v);
            v = next[v];
        }
        if (state[v] == 1) {  // the walk closed a new cycle: path[pos[v]..] is on it
            int len = (int)path.size() - pos[v];
            for (int i = pos[v]; i < (int)path.size(); ++i) tail[path[i]] = 0, cyc[path[i]] = len, state[path[i]] = 2;
            path.resize(pos[v]);
        }
        for (int i = (int)path.size() - 1; i >= 0; --i) {  // one step further from a finished planet
            int u = path[i];
            tail[u] = tail[next[u]] + 1, cyc[u] = cyc[next[u]], state[u] = 2;
        }
    }

    for (int v = 1; v <= n; ++v) cout << tail[v] + cyc[v] << (v < n ? ' ' : '\n');
    return 0;
}
