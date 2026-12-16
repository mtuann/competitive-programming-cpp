// Problem: P6348 [PA 2011] Journeys
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P6348
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/segment-tree-graph/journeys/
// Topic: segment tree graph (range-to-range rules both ways, 0-1 BFS)
// Idea: a line (a, b, c, d) joins every x in a..b with every y in c..d both ways: two range-to-range rules
//       a..b -> c..d and c..d -> a..b, each through its own helper node. Entering a helper costs 1 (one road),
//       every other edge costs 0, so a 0-1 BFS from P gives the fewest roads.
// Memory: the template (SegmentTreeGraph + zero_one_bfs) is also correct here, but its weighted adjacency lists took
//       267 MB on the kit's random max test. This version keeps the tree edges implicit (computed from the node id)
//       and stores only the rule edges as plain ints: the weight follows from the target (a helper costs 1, anything
//       else 0). Same test: 128 MB.
// Node ids (S = power of two >= n): out tree 1..2S-1, leaves S..S+n-1 are the countries 1..n and are shared,
//       in-tree internal nodes 2S+1..3S-1, helper of rule j is 3S + j.
// Complexity: O(n + m log n) nodes and edges, 0-1 BFS linear in them.

#include <cstdio>
#include <deque>
#include <string>
#include <vector>

using namespace std;

int n, S;
vector<vector<int>> adj;  // stored rule edges only

int leaf(int v) { return S + v - 1; }
int in_id(int k) { return k >= S ? k : 2 * S + k; }

template <class F>
void cover(int l, int r, F f) {  // canonical nodes (out-tree numbering) whose leaves are exactly l..r
    for (int lo = leaf(l), hi = leaf(r) + 1; lo < hi; lo /= 2, hi /= 2) {
        if (lo & 1) f(lo++);
        if (hi & 1) f(--hi);
    }
}

void add_range_to_range(int l1, int r1, int l2, int r2) {
    int h = (int)adj.size();
    adj.emplace_back();
    cover(l1, r1, [&](int k) { adj[in_id(k)].push_back(h); });  // costs 1: one road
    cover(l2, r2, [&](int k) { adj[h].push_back(k); });         // costs 0
}

int main() {
    int m, P;
    if (scanf("%d %d %d", &n, &m, &P) != 3) return 0;
    S = 1;
    while (S < n) S *= 2;
    adj.assign(3 * S, {});
    adj.reserve(3 * S + 2 * m);
    for (int i = 0; i < m; ++i) {
        int a, b, c, d;
        scanf("%d %d %d %d", &a, &b, &c, &d);
        add_range_to_range(a, b, c, d);
        add_range_to_range(c, d, a, b);
    }

    const int INF = 1 << 30;
    vector<int> dist(adj.size(), INF);
    deque<int> dq;
    dist[leaf(P)] = 0;
    dq.push_back(leaf(P));
    while (!dq.empty()) {
        int x = dq.front();
        dq.pop_front();
        int d = dist[x];
        auto go = [&](int to, int w) {
            if (d + w < dist[to]) {
                dist[to] = d + w;
                if (w == 0) dq.push_front(to);
                else dq.push_back(to);
            }
        };
        if (x < S) {  // out tree: parent -> children
            go(2 * x, 0), go(2 * x + 1, 0);
        } else if (x < 3 * S) {  // a leaf or an in-tree node: child -> parent, then its rule edges
            int k = x < 2 * S ? x : x - 2 * S;
            if (k > 1) go(in_id(k / 2), 0);
            for (int h : adj[x]) go(h, 1);
        } else {  // helper: into the out-tree cover of the target range
            for (int k : adj[x]) go(k, 0);
        }
    }

    string out;
    for (int v = 1; v <= n; ++v) out += to_string(dist[leaf(v)]) + '\n';
    fputs(out.c_str(), stdout);
    return 0;
}
