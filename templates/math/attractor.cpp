// Template: attractor sets of a two-player game on a finite directed graph, and the Buchi game solved by
//           repeated attractors ("can player p visit the target set infinitely often?")
// Signal: a token moves along the edges of a graph; each vertex belongs to one of two players, who picks the next
//         edge there; one player wants to reach (or keep returning to) a target set; plays may be infinite.
// Assumes: vertices 0..n-1; radj[v] lists u once for every edge u -> v (distinct edges, self-loops allowed);
//          owner[v] is 0 or 1; inside `alive`, every vertex has at least one alive successor (true for the whole
//          graph when every vertex has an out-edge, and kept by buchi() because it only removes attractors).
// Exposes: attractor(radj, owner, p, target, alive) = Attr_p(target) inside alive;
//          buchi(radj, owner, p, accepting) = the vertices from which p can visit `accepting` infinitely often.
// Complexity: attractor O(n + m); buchi O(n * (n + m)) worst case (at most n rounds, each two attractors).
// Main trap: an opponent vertex joins the attractor only when ALL its alive edges lead in (count them down);
//            and one attractor to the target is not enough for "infinitely often": recompute after removing
//            the opponent's attractor of the rest.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/game-theory/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/game-theory/toytrain/

#include <iostream>
#include <queue>
#include <vector>

using namespace std;

// Attr_p(target) inside alive: the alive vertices from which player p can force the token into target
// (target included) whatever the other player does, while the token stays in alive.
vector<char> attractor(const vector<vector<int>>& radj, const vector<int>& owner, int p,
                       const vector<char>& target, const vector<char>& alive) {
    int n = (int)radj.size();
    vector<int> cnt(n, 0);  // cnt[u] = alive successors of u not yet in the attractor
    for (int v = 0; v < n; ++v)
        if (alive[v])
            for (int u : radj[v])
                if (alive[u]) ++cnt[u];
    vector<char> in(n, 0);
    queue<int> q;
    for (int v = 0; v < n; ++v)
        if (alive[v] && target[v]) in[v] = 1, q.push(v);
    while (!q.empty()) {
        int v = q.front();
        q.pop();
        for (int u : radj[v]) {  // edge u -> v, and v is in the attractor
            if (!alive[u] || in[u]) continue;
            if (owner[u] == p || --cnt[u] == 0) {  // p needs one edge in; the opponent has no edge left out
                in[u] = 1;
                q.push(u);
            }
        }
    }
    return in;
}

// Buchi game: win[v] = 1 when player p can make the token visit an accepting vertex infinitely often from v.
vector<char> buchi(const vector<vector<int>>& radj, const vector<int>& owner, int p, const vector<char>& accepting) {
    int n = (int)radj.size();
    vector<char> alive(n, 1);
    while (true) {
        vector<char> target(n, 0), rest(n, 0);
        for (int v = 0; v < n; ++v) target[v] = alive[v] && accepting[v];
        vector<char> a = attractor(radj, owner, p, target, alive);
        bool any = false;
        for (int v = 0; v < n; ++v)
            if (alive[v] && !a[v]) rest[v] = 1, any = true;
        if (!any) return alive;  // p can return to an accepting vertex from everywhere that is left
        vector<char> b = attractor(radj, owner, 1 - p, rest, alive);  // the opponent's winning region grows
        for (int v = 0; v < n; ++v)
            if (b[v]) alive[v] = 0;
    }
}

int main() {
    // IOI 2017 Toy Train, the example: station 0 (Borzou = 0, charging), station 1 (Arezou = 1),
    // tracks 0->0, 0->1, 1->0, 1->1. Arezou wins from both stations.
    vector<int> owner = {0, 1};
    vector<char> charging = {1, 0};
    vector<vector<int>> radj(2);
    int edges[4][2] = {{0, 0}, {0, 1}, {1, 0}, {1, 1}};
    for (auto& e : edges) radj[e[1]].push_back(e[0]);
    vector<char> win = buchi(radj, owner, 1, charging);
    cout << (int)win[0] << ' ' << (int)win[1] << '\n';  // 1 1

    // Attractor alone: Borzou (0) forces the token into {1} from both stations? Station 0 has the edge 0->1.
    vector<char> alive(2, 1), target = {0, 1};
    vector<char> a = attractor(radj, owner, 0, target, alive);
    cout << (int)a[0] << ' ' << (int)a[1] << '\n';  // 1 1
    return 0;
}
