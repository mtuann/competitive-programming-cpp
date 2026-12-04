// Problem: Prüfer Code
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1134
// Topic: trees, Prüfer code, decoding
// Idea: a vertex occurs deg(v) - 1 times in the code, so the vertices missing from the code are exactly the
// leaves. Decoding replays the encoder: the code's next value x is the neighbor of the smallest current leaf;
// join them, remove the leaf (x loses one degree and may become a leaf). Instead of a heap, keep a pointer ptr
// to the smallest leaf: when x becomes a leaf with x < ptr it is the smallest leaf, so take it next; otherwise
// move ptr forward to the next leaf. ptr only moves forward: O(n). The last two vertices are the leaf and n.
// Indices: vertices 1..n as in the input, arrays of size n + 1; edges are printed as found (any order is accepted).

#include <iostream>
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

    int ptr = 1;
    while (deg[ptr] != 1) ++ptr;
    int leaf = ptr;
    for (int x : code) {
        cout << leaf << ' ' << x << '\n';
        if (--deg[x] == 1 && x < ptr) {
            leaf = x;  // x is now a leaf smaller than every leaf ptr can still see
        } else {
            ++ptr;
            while (deg[ptr] != 1) ++ptr;
            leaf = ptr;
        }
    }
    cout << leaf << ' ' << n << '\n';
    return 0;
}
