// Stress test: DirectedMST (Tarjan, O(E log V), with the edge set) against an exhaustive search on small digraphs
// and against directed_mst (Chu-Liu / Edmonds) on medium ones; self-loops, parallel edges, negative weights,
// unreachable vertices, any root. Every recovered edge set is checked: one edge entering each non-root vertex,
// parent links reach the root, weights add up to the total. Also the Library Checker samples, the page's worked
// example (edges 1->2, 2->3, 3->4, 4->5, 5->6) and a 2 * 10^5 deep instance (many nested contractions).
#define main tarjan_demo_main
#include "directed-mst-tarjan.cpp"
#undef main
#define main chuliu_demo_main
#include "directed-mst-chu-liu.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <optional>
#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

using TE = DirectedMST::Edge;

optional<long long> brute(int n, int r, const vector<TE>& e) {  // e[1..m]
    vector<vector<int>> into(n + 1);
    for (int i = 1; i < (int)e.size(); ++i)
        if (e[i].u != e[i].v) into[e[i].v].push_back(i);
    for (int v = 1; v <= n; ++v)
        if (v != r && into[v].empty()) return nullopt;
    optional<long long> best;
    vector<int> pick(n + 1, 0);
    while (true) {
        long long sum = 0;
        bool ok = true;
        for (int v = 1; v <= n && ok; ++v) {
            if (v == r) continue;
            sum += e[into[v][pick[v]]].w;
            int x = v, steps = 0;
            while (x != r && steps <= n) x = e[into[x][pick[x]]].u, ++steps;
            ok = x == r;
        }
        if (ok && (!best || sum < *best)) best = sum;
        int v = 1;
        while (v <= n && (v == r || ++pick[v] == (int)into[v].size())) {
            if (v != r) pick[v] = 0;
            ++v;
        }
        if (v > n) break;
    }
    return best;
}

// The recovered edges form an arborescence rooted at r whose weight is d.total.
void check_tree(const DirectedMST& d, int n, int r, const vector<TE>& e) {
    long long sum = 0;
    assert(d.in[r] == 0);
    vector<int> par(n + 1, 0);
    for (int v = 1; v <= n; ++v) {
        if (v == r) continue;
        int id = d.in[v];
        assert(id >= 1 && id < (int)e.size() && e[id].v == v && e[id].u != v);
        sum += e[id].w, par[v] = e[id].u;
    }
    assert(sum == d.total);
    vector<int> state(n + 1, 0);  // 0 new, 1 on the stack, 2 reaches r
    state[r] = 2;
    for (int v = 1; v <= n; ++v) {
        vector<int> st;
        int x = v;
        while (state[x] == 0) state[x] = 1, st.push_back(x), x = par[x];
        assert(state[x] == 2);  // never back onto the current climb: no cycle
        for (int y : st) state[y] = 2;
    }
}

optional<long long> run(int n, int r, const vector<TE>& e) {
    DirectedMST d(n, e);
    if (!d.solve(r)) return nullopt;
    check_tree(d, n, r, e);
    return d.total;
}

optional<long long> chuliu(int n, int r, const vector<TE>& e) {
    vector<DEdge> c;
    for (int i = 1; i < (int)e.size(); ++i) c.push_back({e[i].u, e[i].v, e[i].w});
    return directed_mst(n, r, c);
}

vector<TE> random_graph(int n, int r, int m, long long lo, long long hi, bool cover) {
    vector<TE> e(1);
    for (int i = 0; i < m; ++i) e.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(lo, hi)});
    if (cover)
        for (int v = 1; v <= n; ++v)
            if (v != r) e.push_back({(int)rnd(1, n), v, rnd(lo, hi) + (hi - lo)});
    shuffle(e.begin() + 1, e.end(), rng);
    return e;
}

int main() {
    // Library Checker samples, converted to 1-based.
    {
        vector<TE> e = {{0, 0, 0}, {1, 2, 10}, {1, 3, 10}, {1, 4, 3}, {4, 3, 4}};
        DirectedMST d(4, e);
        assert(d.solve(1) && d.total == 17 && d.in[2] == 1 && d.in[3] == 4 && d.in[4] == 3);
    }
    {
        vector<TE> e = {{0, 0, 0}, {4, 2, 10}, {2, 3, 1}, {3, 1, 1}, {1, 2, 1}, {3, 7, 10}, {7, 5, 1}, {5, 6, 1}, {6, 7, 1}};
        assert(run(7, 4, e) == optional<long long>(24));
    }
    // Luogu P4716 samples.
    {
        vector<TE> e = {{0, 0, 0}, {1, 2, 3}, {1, 3, 1}, {4, 1, 2}, {4, 2, 2}, {3, 2, 1}, {3, 4, 1}};
        DirectedMST d(4, e);
        assert(d.solve(1) && d.total == 3 && d.in[2] == 5 && d.in[3] == 2 && d.in[4] == 6);  // edges 2, 5, 6
        assert(run(4, 3, e) == optional<long long>(4) && !run(4, 2, e));
    }
    // The page's worked example: the tree is 1->2, 2->3, 3->4, 4->5, 5->6 (edges 1, 3, 4, 6, 7), weight 17.
    {
        vector<TE> e = {{0, 0, 0}, {1, 2, 8}, {1, 3, 9}, {2, 3, 2}, {3, 4, 1}, {4, 2, 3},
                        {4, 5, 4}, {5, 6, 2}, {6, 5, 1}, {2, 6, 7}, {6, 3, 3}};
        DirectedMST d(6, e);
        assert(d.solve(1) && d.total == 17);
        assert(d.in[2] == 1 && d.in[3] == 3 && d.in[4] == 4 && d.in[5] == 6 && d.in[6] == 7);
    }
    // n = 1; self-loops only.
    assert(run(1, 1, {{0, 0, 0}}) == optional<long long>(0));
    assert(run(1, 1, {{0, 0, 0}, {1, 1, -3}}) == optional<long long>(0));
    assert(!run(2, 1, {{0, 0, 0}, {2, 2, 1}}));

    int small = 0, unreachable = 0;
    for (int it = 0; it < 6000; ++it) {
        int n = (int)rnd(1, 6), r = (int)rnd(1, n), m = (int)rnd(0, 11);
        long long lo = it % 3 == 0 ? -20 : 0, hi = it % 5 == 0 ? 2 : 30;
        vector<TE> e = random_graph(n, r, m, lo, hi, it % 4 == 0);
        optional<long long> got = run(n, r, e), want = brute(n, r, e);
        if (got != want) {
            fprintf(stderr, "mismatch n=%d r=%d got=%lld want=%lld\n", n, r, got ? *got : -1LL, want ? *want : -1LL);
            for (size_t i = 1; i < e.size(); ++i) fprintf(stderr, "%d %d %lld\n", e[i].u, e[i].v, e[i].w);
            return 1;
        }
        ++small, unreachable += !want;
    }
    assert(unreachable > 300 && unreachable < 5700);
    int medium = 0;
    for (int it = 0; it < 1500; ++it) {
        int n = (int)rnd(1, 60), r = (int)rnd(1, n), m = (int)rnd(0, 5 * n);
        vector<TE> e = random_graph(n, r, m, it % 2 ? -1000 : 0, it % 7 == 0 ? 3 : 1000, it % 3 != 0);
        assert(run(n, r, e) == chuliu(n, r, e));
        ++medium;
    }
    // Deep instance: a path 1 -> 2 -> ... -> n with heavy weights, plus cheap back edges v -> v - 1 that make long
    // cycles, plus random edges; checked against Chu-Liu on n = 2000 and for validity on n = 2 * 10^5.
    for (int n : {2000, 200000}) {
        vector<TE> e(1);
        for (int v = 2; v <= n; ++v) e.push_back({v - 1, v, 1000000});
        for (int v = 2; v <= n; ++v) e.push_back({v, v - 1, (long long)rnd(0, 10)});
        for (int i = 0; i < n; ++i) e.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(0, 1000000000)});
        DirectedMST d(n, e);
        assert(d.solve(1));
        check_tree(d, n, 1, e);
        if (n == 2000) assert(chuliu(n, 1, e) == optional<long long>(d.total));
    }
    printf("DirectedMST (Tarjan): %d small vs brute, %d medium vs Chu-Liu, deep n = 2e5 OK\n", small, medium);
}
