// Stress test for pointer-jumping-list-ranking.cpp:
//  1. random lists (a random order of 0..n-1) with weights 1 and with random weights up to 1e9 in absolute value:
//     dist and root equal a sequential walk; n = 1..80 exhaustively, random n up to 5000;
//  2. random forests of in-trees (each node points to a random earlier node in a random order, roots to
//     themselves): the same, so the template also handles concurrent reads of a shared successor;
//  3. the cost is exact: span = ceil(log2(n - 1)) for n >= 2 (0 for n <= 2), work = n * span; and on a list of n
//     nodes the answer is NOT final one round earlier when n - 1 is not reached (the bound is tight);
//  4. the counterexample of the page: jumping before adding gives ranks 2 1 1 0 on the list 0 -> 1 -> 2 -> 3;
//     an in-place update in the right order (add, then jump), in any node order, is still correct.
#define main template_demo_main
#include "pointer-jumping-list-ranking.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

mt19937_64 trng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(trng() % (unsigned long long)(hi - lo + 1)); }

pair<vector<long long>, vector<int>> walk(const vector<int>& nxt, const vector<long long>& w) {
    int n = (int)nxt.size();
    vector<long long> d(n);
    vector<int> r(n);
    for (int v = 0; v < n; ++v) {
        int u = v;
        long long s = 0;
        while (nxt[u] != u) s += w[u], u = nxt[u];
        d[v] = s, r[v] = u;
    }
    return {d, r};
}

long long rounds_for(int n) {
    long long r = 0;
    for (long long reach = 1; reach < n - 1; reach <<= 1) ++r;
    return r;
}

void run(int n, bool forest) {
    vector<int> order(n), nxt(n);
    iota(order.begin(), order.end(), 0);
    shuffle(order.begin(), order.end(), trng);
    for (int i = 0; i < n; ++i) {
        int v = order[i];
        if (i == 0) nxt[v] = v;
        else if (forest) nxt[v] = (rnd(0, 9) == 0) ? v : order[rnd(0, i - 1)];
        else nxt[v] = order[i - 1];  // the list order[n-1] -> ... -> order[0], tail order[0]
    }
    vector<long long> w(n, 1);
    if (trng() % 2)
        for (auto& x : w) x = rnd(-1000000000, 1000000000);
    JumpCost c;
    auto got = pointer_jumping(nxt, w, &c);
    assert(got == walk(nxt, w));
    assert(c.span == rounds_for(n));
    assert(c.work == (long long)n * c.span);
}

int main() {
    for (int n = 1; n <= 80; ++n)
        for (int rep = 0; rep < 6; ++rep) run(n, rep % 2 == 1);
    for (int rep = 0; rep < 80; ++rep) run((int)rnd(1, 5000), rep % 2 == 1);

    // the bound is tight: on the list 0 -> 1 -> ... -> n-1, ceil(log2(n - 1)) - 1 rounds leave node 0 short
    for (int n = 3; n <= 300; ++n) {
        vector<int> nxt(n);
        for (int v = 0; v < n; ++v) nxt[v] = min(v + 1, n - 1);
        vector<int> p = nxt;
        for (long long r = 0; r + 1 < rounds_for(n); ++r) {
            vector<int> q(n);
            for (int v = 0; v < n; ++v) q[v] = p[p[v]];
            p = q;
        }
        assert(p[0] != n - 1);
    }

    // the demo list of the page
    vector<int> nxt = {4, 2, 2, 0, 1};
    JumpCost c;
    auto [rank, root] = pointer_jumping(nxt, vector<long long>(5, 1), &c);
    assert((rank == vector<long long>{3, 1, 0, 4, 2}));
    assert(c.work == 10 && c.span == 2);

    // counterexample: jump first, then add, on 0 -> 1 -> 2 -> 3 (ranks 3 2 1 0)
    {
        vector<int> p = {1, 2, 3, 3};
        vector<long long> d = {1, 1, 1, 0};
        for (int r = 0; r < 2; ++r)
            for (int v = 0; v < 4; ++v) p[v] = p[p[v]], d[v] += d[p[v]];
        assert((d == vector<long long>{2, 1, 1, 0}));
    }
    // in place, add then jump, random node order every round: still the right ranks
    for (int rep = 0; rep < 2000; ++rep) {
        int n = (int)rnd(1, 40);
        vector<int> ord(n), p(n);
        iota(ord.begin(), ord.end(), 0);
        shuffle(ord.begin(), ord.end(), trng);
        vector<long long> d(n, 1);
        for (int i = 0; i < n; ++i) p[ord[i]] = i ? ord[i - 1] : ord[i];
        d[ord[0]] = 0;
        for (long long r = 0; r < rounds_for(n); ++r) {
            vector<int> o(n);
            iota(o.begin(), o.end(), 0);
            shuffle(o.begin(), o.end(), trng);
            for (int v : o) d[v] += d[p[v]], p[v] = p[p[v]];
        }
        for (int i = 0; i < n; ++i) assert(d[ord[i]] == i);
    }
    puts("pointer-jumping-list-ranking: all tests passed");
    return 0;
}
