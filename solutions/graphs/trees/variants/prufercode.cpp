// Problem: Prüfer Code (variant: min-heap of leaves)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1134
// Topic: trees, Prüfer code, decoding, priority queue
// Idea: a vertex occurs deg(v) - 1 times in the code, so the vertices missing from the code are the leaves.
// Replay the encoder literally: keep every current leaf in a min-heap; for each code value x pop the smallest
// leaf v, print the edge v x, and push x when its degree drops to 1. After the code, the heap holds the last two
// vertices: print the edge between them. O(n log n), shorter to get right than the forward pointer.
// Indices: vertices 1..n as in the input, arrays of size n + 1; edges are printed as found (any order is accepted).

#include <functional>
#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> code(n - 2), deg(n + 1, 1);
    for (int& x : code) {
        cin >> x;
        ++deg[x];  // deg(v) = 1 + occurrences of v
    }

    priority_queue<int, vector<int>, greater<int>> leaves;
    for (int v = 1; v <= n; ++v)
        if (deg[v] == 1) leaves.push(v);

    for (int x : code) {
        int v = leaves.top();
        leaves.pop();
        cout << v << ' ' << x << '\n';
        if (--deg[x] == 1) leaves.push(x);
    }
    int a = leaves.top();
    leaves.pop();
    int b = leaves.top();
    cout << a << ' ' << b << '\n';
    return 0;
}
