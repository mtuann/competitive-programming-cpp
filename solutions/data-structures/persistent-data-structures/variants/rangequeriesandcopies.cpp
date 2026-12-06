// Problem: Range Queries and Copies
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1737
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/persistent-data-structures/rangequeriesandcopies/
// Idea (offline, no persistence): every state an array ever has is a node of a version tree. Node 0 is the initial
// array; "1 k a x" adds a child of cur[k] that sets position a to x and moves cur[k] to it; "3 k" appends an array
// whose cur is cur[k]; "2 k a b" is attached to node cur[k]. One DFS from node 0 over this tree with one ordinary
// Fenwick tree applies a node's assignment on entry and undoes it on exit, and answers the sums attached to each node.
// Arrays and positions are 1-based as in the input.
// Complexity: O((n + q) log n) time, O(n + q) memory.

#include <iostream>
#include <vector>

using namespace std;

int n;
vector<long long> fw;  // Fenwick tree over positions 1..n
void add(int i, long long d) {
    for (; i <= n; i += i & -i) fw[i] += d;
}
long long prefix(int i) {
    long long s = 0;
    for (; i > 0; i -= i & -i) s += fw[i];
    return s;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int q;
    cin >> n >> q;
    vector<long long> val(n + 1);
    fw.assign(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> val[i], add(i, val[i]);

    // node 0 = initial array; node v > 0 assigns pos[v] := x[v] on top of its parent
    vector<int> pos(1, 0), head(1, -1), nxt;  // children lists: head[v], nxt[child]
    vector<long long> x(1, 0);
    vector<int> cur = {0, 0};                  // cur[k] = node of array k (1-based); cur[0] unused
    vector<int> qhead(1, -1), qnext, ql, qr;  // sum queries attached to each node, by answer index
    nxt.push_back(-1);                         // node 0 has no sibling
    for (int i = 0; i < q; ++i) {
        int type, k;
        cin >> type >> k;
        if (type == 1) {
            int a;
            long long v;
            cin >> a >> v;
            int id = (int)pos.size();
            pos.push_back(a), x.push_back(v), head.push_back(-1), qhead.push_back(-1);
            nxt.push_back(head[cur[k]]), head[cur[k]] = id;
            cur[k] = id;
        } else if (type == 2) {
            int a, b;
            cin >> a >> b;
            int id = (int)ql.size();
            ql.push_back(a), qr.push_back(b), qnext.push_back(qhead[cur[k]]), qhead[cur[k]] = id;
        } else {
            cur.push_back(cur[k]);
        }
    }

    vector<long long> ans(ql.size());
    vector<long long> saved(pos.size(), 0);  // value at pos[v] before node v was applied
    // iterative DFS: a stack of (node, entered?) pairs
    vector<pair<int, bool>> st = {{0, false}};
    while (!st.empty()) {
        auto [v, done] = st.back();
        st.pop_back();
        if (done) {  // leave v: undo its assignment
            if (v > 0) add(pos[v], saved[v] - val[pos[v]]), val[pos[v]] = saved[v];
            continue;
        }
        if (v > 0) saved[v] = val[pos[v]], add(pos[v], x[v] - val[pos[v]]), val[pos[v]] = x[v];
        for (int id = qhead[v]; id != -1; id = qnext[id]) ans[id] = prefix(qr[id]) - prefix(ql[id] - 1);
        st.push_back({v, true});
        for (int c = head[v]; c != -1; c = nxt[c]) st.push_back({c, false});
    }
    for (long long s : ans) cout << s << '\n';
    return 0;
}
