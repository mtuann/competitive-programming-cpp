// Template: functional (successor) graph: k-th successor, cycle finding, tail and cycle of every vertex
// Signal: every vertex has exactly one outgoing edge (next[v]: "teleport to", "after one second", "x -> f(x)"),
//         and you need the vertex after k steps, the cycle a walk falls into, or how long the walk stays new.
// Assumes: vertices 1..n; next has size n + 1 with next[v] in [1, n] for v = 1..n (self-loops allowed) and
//          next[0] = 0 (index 0 unused: a harmless self-loop no walk from 1..n reaches).
// Exposes:
//   Jumps(next, max_k)       up[j][v] = the 2^j-th successor of v, for 2^j <= max_k
//   Jumps::kth(v, k)         the k-th successor of v, 0 <= k <= max_k, in O(log k)
//   floyd_cycle(x0, f)       {mu, lambda}: the walk x0, f(x0), ... has a tail of mu vertices, then a cycle of
//                            lambda vertices (Floyd, O(1) memory); states have the type f returns (int, long long, ...)
//   brent_cycle(x0, f)       the same answer with fewer calls of f (Brent)
//   rho_shape(next)          for every vertex v = 1..n: tail[v] (steps to reach a cycle), cyc[v] (length of that cycle),
//                            entry[v] (the first cycle vertex reached); iterative, O(n)
// Complexity: Jumps O(n log K) time and memory, kth O(log K); floyd/brent O(mu + lambda) calls, O(1) memory;
//             rho_shape O(n) time and memory, no recursion.
// Main trap: too few levels (2^LOG must exceed the largest k), int overflow of k, recursive DFS on a 2e5-long path.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/functional-graphs/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/functional-graphs/planetsqueriesi/
// Demo input: n q, then next[1..n], then q queries "x k" (read directly, no conversion).
// Demo output: the k-th successor of x per query.

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct Jumps {
    vector<vector<int>> up;  // up[j][v] = 2^j-th successor of v

    Jumps(const vector<int> &next, long long max_k) {
        int levels = 1;
        while ((1LL << levels) <= max_k) ++levels;  // bits 0 .. levels-1 cover every k <= max_k
        up.assign(levels, next);                    // level 0 is next itself
        int n = (int)next.size() - 1;
        for (int j = 1; j < levels; ++j)
            for (int v = 1; v <= n; ++v)
                up[j][v] = up[j - 1][up[j - 1][v]];  // 2^j = 2^(j-1) + 2^(j-1)
    }

    int kth(int v, long long k) const {
        for (int j = 0; k > 0; ++j, k >>= 1)
            if (k & 1) v = up[j][v];  // take the jump of every set bit of k
        return v;
    }
};

template <class S, class F>
pair<long long, long long> floyd_cycle(S x0, F f) {
    auto t = f(x0), h = f(f(x0));  // tortoise: 1 step per round, hare: 2 steps
    while (t != h) t = f(t), h = f(f(h));
    long long mu = 0;  // phase 2: restart the tortoise; both move 1 step; they meet at the cycle entry
    t = x0;
    while (t != h) t = f(t), h = f(h), ++mu;
    long long lambda = 1;  // phase 3: walk once around the cycle
    h = f(t);
    while (t != h) h = f(h), ++lambda;
    return {mu, lambda};
}

template <class S, class F>
pair<long long, long long> brent_cycle(S x0, F f) {
    long long power = 1, lambda = 1;
    decltype(f(x0)) t = x0, h = f(x0);
    while (t != h) {
        if (power == lambda) {  // start a new window of length 2 * power at the hare
            t = h;
            power *= 2;
            lambda = 0;
        }
        h = f(h);
        ++lambda;
    }
    t = h = x0;  // put the hare lambda steps ahead, then move both until they meet at the entry
    for (long long i = 0; i < lambda; ++i) h = f(h);
    long long mu = 0;
    while (t != h) t = f(t), h = f(h), ++mu;
    return {mu, lambda};
}

struct Rho {
    vector<int> tail, cyc, entry;
};

Rho rho_shape(const vector<int> &next) {
    int n = (int)next.size() - 1;
    Rho r{vector<int>(n + 1), vector<int>(n + 1), vector<int>(n + 1)};
    vector<int> state(n + 1, 0), pos(n + 1, -1), path;  // state: 0 new, 1 on the current path, 2 finished
    for (int s = 1; s <= n; ++s) {
        if (state[s]) continue;
        path.clear();
        int v = s;
        while (state[v] == 0) {  // walk until a vertex repeats or a finished vertex is reached
            state[v] = 1;
            pos[v] = (int)path.size();
            path.push_back(v);
            v = next[v];
        }
        if (state[v] == 1) {  // v is on the current path: path[pos[v]..] is a new cycle
            int len = (int)path.size() - pos[v];
            for (int i = pos[v]; i < (int)path.size(); ++i) {
                int c = path[i];
                r.tail[c] = 0, r.cyc[c] = len, r.entry[c] = c, state[c] = 2;
            }
            path.resize(pos[v]);
        }
        for (int i = (int)path.size() - 1; i >= 0; --i) {  // the rest of the path hangs off a finished vertex
            int u = path[i], w = next[u];
            r.tail[u] = r.tail[w] + 1, r.cyc[u] = r.cyc[w], r.entry[u] = r.entry[w], state[u] = 2;
        }
    }
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> next(n + 1, 0);  // next[0] = 0 stays unused
    for (int v = 1; v <= n; ++v) cin >> next[v];
    Jumps jumps(next, 1000000000LL);
    while (q--) {
        int x;
        long long k;
        cin >> x >> k;
        cout << jumps.kth(x, k) << '\n';
    }
    return 0;
}
