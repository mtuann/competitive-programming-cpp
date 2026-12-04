// Problem: C11XU - Bộ sưu tập đồng xu (coin collection)
// Judge: VNOJ
// Source URL: https://oj.vnoi.info/problem/c11xu
// Topic: matroid intersection (graphic matroid x partition matroid), exchange graph, BFS augmenting paths
// Idea: an envelope with coin types u, v is the edge u - v of a graph on the types. A nonempty set of envelopes has
//       every type an even number of times exactly when its edges have all degrees even, which a nonempty edge set
//       has exactly when it contains a cycle (a loop u = u is a cycle by itself). So the taken envelopes must form a
//       forest (graphic matroid M1), and each pair of envelopes 2k-1, 2k gives at most one (partition matroid M2).
//       Answer = 2 * (largest common independent set). Augment by shortest paths in the exchange graph, built from
//       the structure instead of oracle calls:
//         - M1 (forest): x outside Y is a start if its ends lie in different trees of Y; otherwise Y - y + x is a
//           forest exactly for the edges y on the tree path between the ends of x: arc y -> x;
//         - M2 (one per group): x is an end if its group is free; otherwise arc x -> (the edge chosen in its group).
// Complexity: at most N / 4 + 1 rounds; each roots the forest (O(M + N)) and walks one tree path per outside
//             envelope (O(N) each): O(N * (M + N^2)) in the worst case, far less in practice (at most 0.2 s).

#include <algorithm>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct Edge {
    int u, v, group;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<int> coin(n);
    for (int& c : coin) cin >> c, --c;

    const int E = n / 2;  // envelopes = edges; envelope i holds coins 2i, 2i + 1 (0-based); group i / 2
    vector<Edge> edges(E);
    for (int i = 0; i < E; ++i) edges[i] = Edge{coin[2 * i], coin[2 * i + 1], i / 2};

    vector<char> in_set(E, 0);
    vector<int> chosen_in_group(E / 2);
    vector<vector<pair<int, int>>> forest(m);  // (neighbor type, edge id) for the edges of Y
    vector<int> comp(m), depth(m), up_vertex(m), up_edge(m);
    vector<vector<int>> exchange(E);
    vector<char> is_end(E);
    vector<int> starts, stack;

    while (true) {
        // the current forest Y, rooted: component, depth, parent vertex and parent edge of every type
        for (auto& adj : forest) adj.clear();
        fill(chosen_in_group.begin(), chosen_in_group.end(), -1);
        for (int i = 0; i < E; ++i)
            if (in_set[i]) {
                chosen_in_group[edges[i].group] = i;
                forest[edges[i].u].push_back({edges[i].v, i});
                forest[edges[i].v].push_back({edges[i].u, i});
            }
        fill(comp.begin(), comp.end(), -1);
        for (int root = 0; root < m; ++root) {
            if (comp[root] != -1) continue;
            comp[root] = root, depth[root] = 0, up_vertex[root] = up_edge[root] = -1;
            stack.assign(1, root);
            while (!stack.empty()) {
                int a = stack.back();
                stack.pop_back();
                for (auto [b, id] : forest[a])
                    if (comp[b] == -1) comp[b] = root, depth[b] = depth[a] + 1, up_vertex[b] = a, up_edge[b] = id, stack.push_back(b);
            }
        }

        // the exchange graph
        starts.clear();
        for (int i = 0; i < E; ++i) exchange[i].clear(), is_end[i] = 0;
        for (int x = 0; x < E; ++x) {
            if (in_set[x] || edges[x].u == edges[x].v) continue;  // a loop is never independent in M1
            int chosen = chosen_in_group[edges[x].group];
            if (chosen == -1) is_end[x] = 1;                      // Y + x keeps one envelope per group
            else exchange[x].push_back(chosen);                   // M2 arc x -> y
            int a = edges[x].u, b = edges[x].v;
            if (comp[a] != comp[b]) {                             // Y + x is still a forest
                starts.push_back(x);
                continue;
            }
            while (a != b) {                                      // the tree path a .. b: M1 arcs y -> x
                if (depth[a] < depth[b]) swap(a, b);
                exchange[up_edge[a]].push_back(x);
                a = up_vertex[a];
            }
        }

        // BFS from the starts; the first end popped closes a shortest path
        vector<int> parent(E, -2);
        queue<int> q;
        for (int s : starts) parent[s] = -1, q.push(s);
        int finish = -1;
        while (!q.empty()) {
            int a = q.front();
            q.pop();
            if (is_end[a]) { finish = a; break; }
            for (int b : exchange[a])
                if (parent[b] == -2) parent[b] = a, q.push(b);
        }
        if (finish == -1) break;
        for (int v = finish; v != -1; v = parent[v]) in_set[v] ^= 1;
    }

    int taken = 0;
    for (char c : in_set) taken += c;
    cout << 2 * taken << '\n';
    return 0;
}
