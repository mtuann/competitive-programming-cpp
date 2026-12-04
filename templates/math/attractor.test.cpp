// Stress test: attractor() vs a naive fixpoint (add vertices until nothing changes), the trap property of the
// complement, and buchi() vs a search over all positional strategies of both players on small graphs.
#define main template_demo_main
#include "attractor.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

static mt19937_64 rng(20171);
static int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

// Attr by definition: repeat "p-vertex with an edge into the set, or opponent vertex with all alive edges into it".
static vector<char> naive_attractor(const vector<vector<int>>& adj, const vector<int>& owner, int p,
                                    const vector<char>& target, const vector<char>& alive) {
    int n = (int)adj.size();
    vector<char> in(n, 0);
    for (int v = 0; v < n; ++v) in[v] = alive[v] && target[v];
    for (bool changed = true; changed;) {
        changed = false;
        for (int u = 0; u < n; ++u) {
            if (!alive[u] || in[u]) continue;
            int alive_out = 0, into = 0;
            for (int v : adj[u])
                if (alive[v]) ++alive_out, into += in[v];
            bool add = owner[u] == p ? into > 0 : (alive_out > 0 && into == alive_out);
            if (add) in[u] = 1, changed = true;
        }
    }
    return in;
}

// Buchi by brute force: p wins from s when some positional choice of p beats every positional choice of the
// other player (Buchi games are positionally determined), i.e. the cycle the token ends on has an accepting vertex.
static vector<char> naive_buchi(const vector<vector<int>>& adj, const vector<int>& owner, int p,
                                const vector<char>& accepting) {
    int n = (int)adj.size();
    vector<int> mine, theirs;
    for (int v = 0; v < n; ++v) (owner[v] == p ? mine : theirs).push_back(v);
    auto count = [&](const vector<int>& vs) {
        long long c = 1;
        for (int v : vs) c *= (long long)adj[v].size();
        return c;
    };
    vector<char> win(n, 0);
    vector<int> nxt(n);
    for (long long a = 0; a < count(mine); ++a) {
        long long x = a;
        for (int v : mine) nxt[v] = adj[v][x % adj[v].size()], x /= (long long)adj[v].size();
        vector<char> ok(n, 1);  // ok[s]: this choice of p wins from s against every reply
        for (long long b = 0; b < count(theirs); ++b) {
            long long y = b;
            for (int v : theirs) nxt[v] = adj[v][y % adj[v].size()], y /= (long long)adj[v].size();
            for (int s = 0; s < n; ++s) {
                int v = s;
                for (int i = 0; i < n; ++i) v = nxt[v];  // now v is on the final cycle
                bool acc = false;
                int w = v;
                do acc |= accepting[w] != 0, w = nxt[w];
                while (w != v);
                if (!acc) ok[s] = 0;
            }
        }
        for (int s = 0; s < n; ++s) win[s] |= ok[s];
    }
    return win;
}

static void random_graph(int n, int maxdeg, vector<vector<int>>& adj, vector<vector<int>>& radj) {
    adj.assign(n, {});
    radj.assign(n, {});
    for (int u = 0; u < n; ++u) {
        vector<int> all(n);
        for (int v = 0; v < n; ++v) all[v] = v;
        shuffle(all.begin(), all.end(), rng);
        int d = rnd(1, min(n, maxdeg));
        for (int i = 0; i < d; ++i) adj[u].push_back(all[i]), radj[all[i]].push_back(u);
    }
}

int main() {
    // 1. attractor vs the fixpoint, with random alive sets (including opponent vertices with no alive edge),
    //    and the complement is a trap for p: no p-vertex outside has an edge in, no opponent vertex outside is
    //    forced in.
    for (int it = 0; it < 3000; ++it) {
        int n = rnd(1, 12);
        vector<vector<int>> adj, radj;
        random_graph(n, 4, adj, radj);
        vector<int> owner(n);
        vector<char> target(n), alive(n);
        for (int v = 0; v < n; ++v) owner[v] = rnd(0, 1), target[v] = rnd(0, 3) == 0, alive[v] = rnd(0, 5) != 0;
        int p = rnd(0, 1);
        vector<char> a = attractor(radj, owner, p, target, alive);
        assert(a == naive_attractor(adj, owner, p, target, alive));
        for (int u = 0; u < n; ++u) {
            if (!alive[u] || a[u]) continue;
            int alive_out = 0, into = 0;
            for (int v : adj[u])
                if (alive[v]) ++alive_out, into += a[v];
            if (owner[u] == p) assert(into == 0);
            else assert(alive_out == 0 || into < alive_out);
        }
    }
    // 2. buchi vs all positional strategies (every vertex has an out-edge, as the template assumes).
    for (int it = 0; it < 1500; ++it) {
        int n = rnd(1, 6);
        vector<vector<int>> adj, radj;
        random_graph(n, 3, adj, radj);
        vector<int> owner(n);
        vector<char> acc(n);
        for (int v = 0; v < n; ++v) owner[v] = rnd(0, 1), acc[v] = rnd(0, 2) == 0;
        int p = rnd(0, 1);
        assert(buchi(radj, owner, p, acc) == naive_buchi(adj, owner, p, acc));
    }
    // 3. the chain that needs n / 2 rounds: y_k (player 1, not accepting) has y_k -> y_k and y_k -> c_k;
    //    c_k (player 0, accepting) has c_k -> c_k and c_k -> y_{k-1}; y_0 has only its self-loop. Player 1 loses
    //    everywhere, one level per round.
    {
        int K = 300, n = 2 * K + 1;  // y_k = 2k, c_k = 2k - 1
        vector<vector<int>> radj(n);
        vector<int> owner(n);
        vector<char> acc(n, 0);
        auto edge = [&](int u, int v) { radj[v].push_back(u); };
        edge(0, 0);
        owner[0] = 1;
        for (int k = 1; k <= K; ++k) {
            int y = 2 * k, c = 2 * k - 1;
            owner[y] = 1, owner[c] = 0, acc[c] = 1;
            edge(y, y), edge(y, c), edge(c, c), edge(c, 2 * (k - 1));
        }
        vector<char> w = buchi(radj, owner, 1, acc);
        for (int v = 0; v < n; ++v) assert(!w[v]);
    }
    cout << "attractor: all tests passed\n";
    return 0;
}
