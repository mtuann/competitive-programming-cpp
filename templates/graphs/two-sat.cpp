// Template: 2-SAT by Kosaraju's SCC algorithm on the implication graph (no recursion)
// Signal: every object has two states (on/off, left/right, take/skip) and every constraint talks about at most two
//         of them: "a or b", "if a then b", "not both", "exactly one"; print any valid assignment or IMPOSSIBLE.
// Assumes: boolean variables 1..n, read directly from a 1-based input. Literal "x_i is true" is vertex i and literal
//          "x_i is false" is vertex i + n, so the implication graph has vertices 1..2n (index 0 unused).
// Exposes: TwoSat ts(n); ts.add_or(a, va, b, vb) adds the clause (x_a == va) or (x_b == vb);
//          ts.add_imply(a, va, b, vb) adds (x_a == va) -> (x_b == vb); ts.force(a, va) adds x_a == va;
//          ts.solve() returns false when no assignment exists, otherwise value[1..n] satisfies every clause.
// Complexity: O(n + m) time and memory for m clauses (2n vertices, 2m edges, plus the reversed copy).
// Main trap: forgetting the second edge of a clause (not b -> a), or reading the answer with the wrong comparison:
//            Kosaraju numbers components in topological order, so the literal with the LARGER comp is true.
// Demo input: n m, then m clauses "a b" with signed literals (3 = x_3, -3 = not x_3).
// Demo output: IMPOSSIBLE, or value[1..n] as 0/1.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/two-sat/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/two-sat/giantpizza/

#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <vector>

using namespace std;

struct TwoSat {
    int n;
    vector<vector<int>> adj;  // implication graph on literals 1..2n
    vector<int> comp;         // Kosaraju ids 1..count, in topological order
    vector<char> value;       // value[1..n] after solve()

    explicit TwoSat(int n) : n(n), adj(2 * n + 1), comp(2 * n + 1, 0), value(n + 1, 0) {}

    int lit(int var, bool val) const { return val ? var : var + n; }  // x_var == val
    int neg(int v) const { return v <= n ? v + n : v - n; }

    // clause p or q: if p is false then q, and if q is false then p
    void add_or(int a, bool va, int b, bool vb) {
        int p = lit(a, va), q = lit(b, vb);
        adj[neg(p)].push_back(q);
        adj[neg(q)].push_back(p);
    }
    void add_imply(int a, bool va, int b, bool vb) { add_or(a, !va, b, vb); }  // p -> q  ==  not p or q
    void force(int a, bool va) { add_or(a, va, a, va); }                       // p or p: edge not p -> p

    bool solve() {
        int N = 2 * n;
        vector<vector<int>> radj(N + 1);
        for (int u = 1; u <= N; ++u)
            for (int v : adj[u]) radj[v].push_back(u);

        // Pass 1: iterative DFS on adj; order lists the literals by finish time.
        vector<int> order, it(N + 1, 0), st;
        vector<char> seen(N + 1, 0);
        order.reserve(N);
        for (int s = 1; s <= N; ++s) {
            if (seen[s]) continue;
            seen[s] = 1;
            st.push_back(s);
            while (!st.empty()) {
                int u = st.back();
                if (it[u] < static_cast<int>(adj[u].size())) {
                    int v = adj[u][it[u]++];
                    if (!seen[v]) {
                        seen[v] = 1;
                        st.push_back(v);
                    }
                } else {
                    order.push_back(u);
                    st.pop_back();
                }
            }
        }

        // Pass 2: on radj from the latest finish; components come out in topological order.
        int count = 0;
        fill(comp.begin(), comp.end(), 0);
        for (int i = N - 1; i >= 0; --i) {
            int s = order[i];
            if (comp[s]) continue;
            comp[s] = ++count;
            st.push_back(s);
            while (!st.empty()) {
                int u = st.back();
                st.pop_back();
                for (int v : radj[u]) {
                    if (!comp[v]) {
                        comp[v] = count;
                        st.push_back(v);
                    }
                }
            }
        }

        // x_i and not x_i in one component: contradiction. Otherwise the later component is true.
        for (int i = 1; i <= n; ++i) {
            if (comp[i] == comp[i + n]) return false;
            value[i] = comp[i] > comp[i + n];
        }
        return true;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    TwoSat ts(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        ts.add_or(abs(a), a > 0, abs(b), b > 0);
    }
    if (!ts.solve()) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    for (int i = 1; i <= n; ++i) cout << int(ts.value[i]) << (i < n ? ' ' : '\n');
    return 0;
}
