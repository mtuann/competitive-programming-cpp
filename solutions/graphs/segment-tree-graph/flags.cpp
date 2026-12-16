// Problem: ARC 069 F - Flags
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/arc069/tasks/arc069_d
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/segment-tree-graph/flags/
// Topic: segment tree graph used for reachability (2-SAT with range clauses), binary search on the answer
// Idea: binary search the gap d. For a fixed d, flag i is a 2-SAT variable: literal 2i = "at x_i", 2i + 1 = "at y_i".
//       Sort all 2N positions; choosing the literal at sorted index j forbids every other literal whose position is
//       within distance < d, and those form one sorted window [lo, hi] minus j itself. The clause "j -> not u for every
//       u in the window" is two vertex-to-range edges into an out tree whose leaf j leads to the NEGATION of the
//       literal at sorted index j. d is possible iff no flag has both literals in one SCC.
// Assumes: sorted positions are 0-based (index j = 0..2N-1, leaf S + j); literals 0..2N-1; tree node k is id 2N + k.
// Complexity: per d, 2N + 2S nodes and O(N log N) edges, Tarjan SCC linear in them; times about 30 values of d.

#include <algorithm>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

int N, M, S;                 // M = 2N literals, S = power of two >= M
vector<pair<int, int>> pts;  // (position, literal), sorted
vector<vector<int>> g;       // implication graph: literals 0..M-1, tree node k at M + k

// Iterative Tarjan; returns comp[] for every node.
vector<int> scc(int V) {
    vector<int> idx(V, -1), low(V), comp(V, -1), st, it(V, 0);
    vector<int> call;
    int timer = 0, ncomp = 0;
    for (int s = 0; s < V; ++s) {
        if (idx[s] >= 0) continue;
        call.push_back(s);
        idx[s] = low[s] = timer++, st.push_back(s);
        while (!call.empty()) {
            int v = call.back();
            if (it[v] < (int)g[v].size()) {
                int u = g[v][it[v]++];
                if (idx[u] < 0) {
                    idx[u] = low[u] = timer++, st.push_back(u);
                    call.push_back(u);
                } else if (comp[u] < 0) {
                    low[v] = min(low[v], idx[u]);  // u is still on the stack
                }
            } else {
                call.pop_back();
                if (!call.empty()) low[call.back()] = min(low[call.back()], low[v]);
                if (low[v] == idx[v]) {
                    int u;
                    do {
                        u = st.back();
                        st.pop_back();
                        comp[u] = ncomp;
                    } while (u != v);
                    ++ncomp;
                }
            }
        }
    }
    return comp;
}

bool feasible(int d) {
    for (int t = 0; t < M; ++t) g[t].clear();  // only the literal edges change with d
    for (int j = 0; j < M; ++j) {
        int p = pts[j].first, lit = pts[j].second;
        // window of positions q with |p - q| < d, i.e. p - d < q < p + d
        int lo = (int)(upper_bound(pts.begin(), pts.end(), make_pair(p - d, M)) - pts.begin());
        int hi = (int)(lower_bound(pts.begin(), pts.end(), make_pair(p + d, -1)) - pts.begin()) - 1;
        auto add = [&](int l, int r) {  // lit -> every leaf l..r of the out tree
            if (l > r) return;
            for (int a = S + l, b = S + r + 1; a < b; a /= 2, b /= 2) {
                if (a & 1) g[lit].push_back(M + a++);
                if (b & 1) g[lit].push_back(M + --b);
            }
        };
        add(lo, j - 1);
        add(j + 1, hi);
    }
    vector<int> comp = scc(M + 2 * S);
    for (int i = 0; i < N; ++i)
        if (comp[2 * i] == comp[2 * i + 1]) return false;
    return true;
}

int main() {
    if (scanf("%d", &N) != 1) return 0;
    M = 2 * N;
    for (int i = 0; i < N; ++i) {
        int x, y;
        scanf("%d %d", &x, &y);
        pts.push_back({x, 2 * i}), pts.push_back({y, 2 * i + 1});
    }
    sort(pts.begin(), pts.end());
    S = 1;
    while (S < M) S *= 2;
    g.assign(M + 2 * S, {});
    for (int k = 1; k < S; ++k) g[M + k] = {M + 2 * k, M + 2 * k + 1};  // out tree: parent -> children
    for (int j = 0; j < M; ++j) g[M + S + j] = {pts[j].second ^ 1};     // leaf j -> NOT (literal at index j)

    int lo = 0, hi = 1000000000;  // d = lo is possible, d = hi is not (two flags are at most 10^9 - 1 apart)
    while (hi - lo > 1) {
        int mid = lo + (hi - lo) / 2;
        if (feasible(mid)) lo = mid;
        else hi = mid;
    }
    printf("%d\n", lo);
    return 0;
}
