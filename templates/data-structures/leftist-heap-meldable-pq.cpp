// Template: leftist heap (meldable min-heap) over items 1..n, plus a DSU that finds the heap of an item.
// Signal: every item starts as its own heap; "merge the heaps of x and y", "pop the minimum of the heap of x".
// Assumes: items are 1-based (1..n), id 0 is the null node; a[0] is unused; keys are fixed while an item is in
//   a heap; equal keys are ordered by the smaller id (Luogu P3377: "delete the one given first").
//   dist[0] = 0, a leaf has dist 1 (dist = number of nodes on the right spine).
// Exposes: LeftistHeap h(a); h.merge(x, y) on roots; h.root_of(x) (0 if x was popped); h.meld(x, y);
//   h.pop(x) -> id of the popped minimum of x's heap (0 if x was popped); h.key[id].
// Complexity: merge / meld / pop O(log n) worst case (right spines have at most log2(n + 1) nodes);
//   root_of amortized O(log n) (path compression); memory 6 arrays of n + 1.
// Main trap: after pop, both the popped root and the new root must point to the new root (fa[r] = fa[c] = c).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/pairing-leftist-heap/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/mergeableheap1/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct LeftistHeap {
    vector<long long> key;
    vector<int> lc, rc, dist, fa;
    vector<char> dead;

    explicit LeftistHeap(const vector<long long>& a)  // a[1..n]
        : key(a), lc(a.size()), rc(a.size()), dist(a.size(), 1), fa(a.size()), dead(a.size()) {
        dist[0] = 0;
        for (int i = 0; i < (int)a.size(); ++i) fa[i] = i;
    }

    bool before(int x, int y) const { return key[x] != key[y] ? key[x] < key[y] : x < y; }

    int merge(int x, int y) {  // roots of two heaps (0 = empty) -> root of the union
        if (!x || !y) return x | y;
        if (before(y, x)) swap(x, y);           // x keeps the smaller key
        rc[x] = merge(rc[x], y);                // walk down the right spine only
        if (dist[lc[x]] < dist[rc[x]]) swap(lc[x], rc[x]);
        dist[x] = dist[rc[x]] + 1;
        return x;
    }

    int find(int x) {  // DSU root, iterative path compression
        int r = x;
        while (fa[r] != r) r = fa[r];
        while (fa[x] != r) {
            int nxt = fa[x];
            fa[x] = r;
            x = nxt;
        }
        return r;
    }

    int root_of(int x) { return dead[x] ? 0 : find(x); }

    void meld(int x, int y) {
        x = root_of(x), y = root_of(y);
        if (!x || !y || x == y) return;
        fa[x] = fa[y] = merge(x, y);
    }

    int pop(int x) {
        int r = root_of(x);
        if (!r) return 0;
        dead[r] = 1;
        int c = merge(lc[r], rc[r]);
        fa[r] = fa[c] = c;                      // c = 0 when the heap became empty
        lc[r] = rc[r] = 0;
        return r;
    }
};

int main() {
    // keys of items 1..5: 1 5 4 2 3 (the Luogu P3377 sample)
    LeftistHeap h({0, 1, 5, 4, 2, 3});
    h.meld(1, 5);
    h.meld(2, 5);
    cout << h.key[h.pop(2)] << '\n';  // 1
    h.meld(4, 2);
    cout << h.key[h.pop(2)] << '\n';  // 2
    return 0;
}
