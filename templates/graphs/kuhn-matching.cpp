// Template: maximum bipartite matching by Kuhn's augmenting paths, plus König's minimum vertex cover
// Signal: "pair as many as possible", each left and each right object used at most once (boys / girls, workers / jobs,
//         rows / columns); "fewest rows and columns that cover every marked cell" (König).
// Assumes: left vertices 1..nl, right vertices 1..nr (two separate numberings, index 0 unused); add_edge(u, v) joins
//          left u to right v, read directly from a 1-based input; 0 = unmatched. Parallel edges are harmless.
// Exposes: Kuhn km(nl, nr); km.add_edge(u, v); km.max_matching() -> size; match_l[u] (right partner of u, 0 = none),
//          match_r[v] (left partner of v, 0 = none); km.vertex_cover() -> {left cover, right cover} after max_matching(),
//          a minimum vertex cover with exactly max_matching() vertices. max_matching() may be called again after more
//          add_edge calls: it keeps the pairs, goes on from them and returns the full size.
// Complexity: O(nl * (nr + m)) time (nl searches, each tries every right vertex and reads every edge at most once);
//             O(nl + nr + m) memory; recursion depth <= min(nl, nr) + 1.
// Main trap: the graph must be bipartite with the sides fixed BEFORE matching; a general graph needs blossoms.
// Demo input: nl nr m, then m edges "u v". Demo output: the size, then the matched pairs "u v".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/matching/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/matching/schooldance/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct Kuhn {
    int nl, nr;
    vector<vector<int>> adj;           // adj[u] = right neighbors of left u
    vector<int> match_l, match_r, seen;
    int stamp = 0;

    Kuhn(int nl, int nr) : nl(nl), nr(nr), adj(nl + 1), match_l(nl + 1, 0), match_r(nr + 1, 0), seen(nr + 1, 0) {}

    void add_edge(int u, int v) { adj[u].push_back(v); }

    // One search: an alternating path from left u to a free right vertex; flips it on the way back.
    bool try_kuhn(int u) {
        for (int v : adj[u]) {
            if (seen[v] == stamp) continue;  // v already tried in this search
            seen[v] = stamp;
            if (match_r[v] == 0 || try_kuhn(match_r[v])) {
                match_l[u] = v;
                match_r[v] = u;
                return true;
            }
        }
        return false;
    }

    int max_matching() {
        int size = 0;
        for (int u = 1; u <= nl; ++u) {
            if (match_l[u]) { ++size; continue; }  // matched by an earlier call
            ++stamp;
            if (try_kuhn(u)) ++size;
        }
        return size;
    }

    // König: Z = vertices reachable from free left vertices by alternating paths (any edge left -> right, the
    // matched edge right -> left). Cover = left vertices NOT in Z plus right vertices in Z.
    pair<vector<int>, vector<int>> vertex_cover() {
        vector<char> zl(nl + 1, 0), zr(nr + 1, 0);
        vector<int> stack;
        for (int u = 1; u <= nl; ++u)
            if (match_l[u] == 0) zl[u] = 1, stack.push_back(u);
        while (!stack.empty()) {
            int u = stack.back();
            stack.pop_back();
            for (int v : adj[u]) {
                if (zr[v]) continue;
                zr[v] = 1;
                int w = match_r[v];  // never 0 after max_matching(): that would be an augmenting path
                if (w && !zl[w]) zl[w] = 1, stack.push_back(w);
            }
        }
        vector<int> left, right;
        for (int u = 1; u <= nl; ++u)
            if (!zl[u]) left.push_back(u);
        for (int v = 1; v <= nr; ++v)
            if (zr[v]) right.push_back(v);
        return {left, right};
    }
};

int main() {
    int nl, nr, m;
    if (!(cin >> nl >> nr >> m)) return 0;
    Kuhn km(nl, nr);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        km.add_edge(u, v);
    }
    cout << km.max_matching() << '\n';
    for (int u = 1; u <= nl; ++u)
        if (km.match_l[u]) cout << u << ' ' << km.match_l[u] << '\n';
    return 0;
}
