// Template: pairing heap (meldable min-heap) over items 1..n, array-based, two-pass delete-min.
// Signal: the same statements as a leftist heap (meld, top, pop of many heaps), when shorter code or O(1)
//   meld / push matter. No decrease-key here (it needs a parent or previous-sibling pointer).
// Assumes: items are 1-based (1..n), id 0 is the null node; a[0] is unused; equal keys are ordered by the
//   smaller id. A heap is named by its root id; the caller keeps the roots (or a DSU, as in the leftist template).
// Exposes: PairingHeap h(a); h.meld(x, y) on roots -> new root; h.pop(r) -> new root after removing the root r.
// Complexity: meld O(1) worst case; pop O(log n) amortized (Fredman, Sedgewick, Sleator, Tarjan 1986);
//   memory 3 arrays of n + 1 plus one scratch vector. pop is iterative: no deep recursion on long child lists.
// Main trap: pop links the children in pairs left to right, THEN melds the pairs right to left; the
//   O(log n) amortized proof is for exactly this order (other orders are other variants).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/pairing-leftist-heap/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct PairingHeap {
    vector<long long> key;
    vector<int> child, sib;  // first child; next sibling in the parent's child list
    vector<int> buf;

    explicit PairingHeap(const vector<long long>& a) : key(a), child(a.size()), sib(a.size()) {}

    bool before(int x, int y) const { return key[x] != key[y] ? key[x] < key[y] : x < y; }

    int meld(int x, int y) {  // roots (0 = empty) -> root; the loser becomes the first child
        if (!x || !y) return x | y;
        if (before(y, x)) swap(x, y);
        sib[y] = child[x];
        child[x] = y;
        return x;
    }

    int pop(int r) {  // removes the root r, returns the root of the rest (0 if empty)
        buf.clear();
        for (int c = child[r]; c;) {
            int nxt = sib[c];
            sib[c] = 0;
            buf.push_back(c);
            c = nxt;
        }
        child[r] = 0;
        int k = buf.size(), m = 0;
        for (int i = 0; i + 1 < k; i += 2) buf[m++] = meld(buf[i], buf[i + 1]);  // pass 1: pairs, left to right
        if (k % 2) buf[m++] = buf[k - 1];
        int root = 0;
        for (int i = m - 1; i >= 0; --i) root = meld(buf[i], root);              // pass 2: right to left
        return root;
    }
};

int main() {
    PairingHeap h({0, 5, 2, 7, 1, 4});
    int root = 0;
    for (int i = 1; i <= 5; ++i) root = h.meld(root, i);
    while (root) {
        cout << h.key[root] << ' ';  // 1 2 4 5 7
        root = h.pop(root);
    }
    cout << '\n';
    return 0;
}
