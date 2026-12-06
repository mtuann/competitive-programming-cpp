// Template: difference constraints (a system of conditions x_v - x_u <= c)
// Signal: unknown numbers (positions, times, amounts) and conditions that each compare two of them by a constant;
//         "is there a solution?", "print one", "how large can x_t - x_s be?".
// Assumes: variables 1..n; integer constants (strict "<" over integers is rewritten as "<= c - 1" by the caller);
//          the condition x_v - x_u <= c is the edge u -> v of weight c.
// Exposes: DifferenceConstraints dc(n); dc.add_le(u, v, c) (x_v - x_u <= c); dc.add_ge(u, v, c) (x_v - x_u >= c);
//          dc.add_eq(u, v, c) (x_v - x_u = c); dc.solve() -> false if there is no solution, else true and dc.x[1..n]
//          is the componentwise largest solution with every x_i <= 0; dc.max_gap(s, t) -> the largest x_t - x_s over
//          all solutions (INF = unbounded); call it only after solve() returned true.
// Complexity: O(n * m) time per call, O(n + m) memory.
// Main trap: decide feasibility from the virtual source (every dist starts at 0), never from s alone: a negative cycle
//            that s does not reach still makes the whole system impossible.
// Demo input: Luogu P5960: n m, then m lines "a b y" meaning x_a - x_b <= y.
// Demo output: one solution x_1 .. x_n (any solution is accepted), or NO.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/difference-constraints/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/difference-constraints/layout/

#include <iostream>
#include <limits>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;

struct DifferenceConstraints {
    struct Edge {
        int from, to;
        long long w;
    };
    int n;
    vector<Edge> edges;
    vector<long long> x;

    explicit DifferenceConstraints(int n_) : n(n_) {}
    void add_le(int u, int v, long long c) { edges.push_back({u, v, c}); }  // x_v - x_u <= c: edge u -> v
    void add_ge(int u, int v, long long c) { add_le(v, u, -c); }            // x_v - x_u >= c: edge v -> u, -c
    void add_eq(int u, int v, long long c) { add_le(u, v, c), add_le(v, u, -c); }

    // Bellman-Ford rounds from the given start; false if round n still improves (a negative cycle the start reaches).
    bool relax(vector<long long> &dist) const {
        for (int round = 1; round <= n; ++round) {
            bool changed = false;
            for (const Edge &e : edges)
                if (dist[e.from] < INF && dist[e.from] + e.w < dist[e.to]) {
                    dist[e.to] = dist[e.from] + e.w;
                    changed = true;
                }
            if (!changed) return true;
        }
        return false;
    }

    bool solve() {
        x.assign(n + 1, 0);  // virtual source q with a 0-edge to every variable: its round is already done
        return relax(x);
    }

    long long max_gap(int s, int t) const {  // = d(s, t) in the constraint graph
        vector<long long> dist(n + 1, INF);
        dist[s] = 0;
        relax(dist);
        return dist[t];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    DifferenceConstraints dc(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long y;
        cin >> a >> b >> y;
        dc.add_le(b, a, y);  // x_a - x_b <= y
    }
    if (!dc.solve()) {
        cout << "NO\n";
        return 0;
    }
    for (int i = 1; i <= n; ++i) cout << dc.x[i] << (i < n ? ' ' : '\n');
    return 0;
}
