// Problem: Subordinates (variant: peel leaves upward)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1674
// Topic: trees, subtree sizes, topological order from the leaves
// Idea: count the direct subordinates of every employee. Employees with none are finished (subtree size 1):
// put them in a queue. Popping v adds sub[v] into its boss and removes v; when the boss has no unfinished
// direct subordinate left, it is finished and joins the queue. This is Kahn's algorithm on the edges
// child -> boss, so every child is added before its parent, with no children lists and no BFS from the root.
// Indices: employees 1..n as in the input (the director is 1), arrays of size n + 1; no conversion.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> boss(n + 1, 0), pending(n + 1, 0), sub(n + 1, 1);
    for (int v = 2; v <= n; ++v) {
        cin >> boss[v];
        ++pending[boss[v]];  // unfinished direct subordinates
    }

    vector<int> queue;
    queue.reserve(n);
    for (int v = 1; v <= n; ++v)
        if (pending[v] == 0) queue.push_back(v);
    for (size_t head = 0; head < queue.size(); ++head) {
        int v = queue[head];
        if (v == 1) continue;  // the director has no boss
        int b = boss[v];
        sub[b] += sub[v];
        if (--pending[b] == 0) queue.push_back(b);
    }

    for (int v = 1; v <= n; ++v) cout << sub[v] - 1 << (v == n ? '\n' : ' ');
    return 0;
}
