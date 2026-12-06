// Problem: P3377 [Template] Mergeable Heap 1
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3377
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/mergeableheap1/
// Idea: the same DSU + meldable heap, with a PAIRING heap instead of a leftist heap
// (templates/data-structures/pairing-heap.cpp). meld links two roots in O(1): the larger root becomes the first
// child of the smaller. pop removes the root and combines its children by the two-pass rule (pair them left to
// right, then meld the pairs right to left), done iteratively so a long child list cannot overflow the stack.
// Order by (key, index): equal minima leave in the order they were given.
// Complexity: O(1) meld, O(log n) amortized pop; O(n) memory.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

int n;
vector<long long> key;
vector<int> child, sib, fa;
vector<char> dead;

bool before(int x, int y) { return key[x] != key[y] ? key[x] < key[y] : x < y; }

int link(int x, int y) {  // roots x, y (0 = empty)
    if (!x || !y) return x | y;
    if (before(y, x)) swap(x, y);
    sib[y] = child[x];
    child[x] = y;
    return x;
}

int find(int x) {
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

int combine(int first) {  // two-pass pairing of a sibling list
    vector<int> pairs;
    while (first) {
        int a = first, b = sib[a];
        first = b ? sib[b] : 0;
        sib[a] = 0;
        if (b) sib[b] = 0;
        pairs.push_back(link(a, b));
    }
    int r = 0;
    for (int i = (int)pairs.size() - 1; i >= 0; --i) r = link(pairs[i], r);
    return r;
}

int main() {
    int m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    key.assign(n + 1, 0);
    child.assign(n + 1, 0);
    sib.assign(n + 1, 0);
    fa.resize(n + 1);
    dead.assign(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        scanf("%lld", &key[i]);
        fa[i] = i;
    }
    while (m--) {
        int type, x, y;
        scanf("%d %d", &type, &x);
        if (type == 1) {
            scanf("%d", &y);
            x = root_of(x), y = root_of(y);
            if (!x || !y || x == y) continue;
            fa[x] = fa[y] = link(x, y);
        } else {
            int r = root_of(x);
            if (!r) {
                printf("-1\n");
                continue;
            }
            printf("%lld\n", key[r]);
            dead[r] = 1;
            int c = combine(child[r]);
            child[r] = 0;
            fa[r] = c;  // items below still point (through the DSU) to r, so r forwards to the new root
            if (c) fa[c] = c;
        }
    }
    return 0;
}
