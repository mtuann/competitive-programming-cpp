// Tests for mis-meet-in-the-middle.cpp:
//  1. the result is independent and as large as the brute force over all subsets (n <= 16, densities 0..100%,
//     including n = 0 and n = 1);
//  2. n = 20..40 random graphs of every density: the same size as the branching solver of max-independent-set.cpp;
//  3. shapes where the answer lies across the split: a perfect matching between the halves (answer n/2), the
//     complete bipartite graph between the halves (answer max(h, b)), the empty graph (answer n), K40 (answer 1).
#define main template_demo_main
#include "mis-meet-in-the-middle.cpp"
#undef main
#define main template_demo_main_branching
#include "max-independent-set.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 trng(20261204);

vector<u64> random_graph(int n, int pct) {
    vector<u64> adj(n, 0);
    for (int u = 0; u < n; ++u)
        for (int v = u + 1; v < n; ++v)
            if ((int)(trng() % 100) < pct) adj[u] |= 1ULL << v, adj[v] |= 1ULL << u;
    return adj;
}
bool independent(const vector<u64> &adj, u64 s) {
    for (u64 c = s; c; c &= c - 1)
        if (adj[__builtin_ctzll(c)] & s) return false;
    return true;
}
bool within(int n, u64 s) { return n == 64 || (s >> n) == 0; }

int main() {
    // 1.
    for (int t = 0; t < 3000; ++t) {
        int n = (int)(trng() % 17);
        vector<u64> adj = random_graph(n, (int)(trng() % 101));
        int best = 0;
        for (u64 s = 0; s < (1ULL << n); ++s)
            if (independent(adj, s)) best = max(best, __builtin_popcountll(s));
        u64 got = mis_meet_in_the_middle(adj);
        assert(within(n, got) && independent(adj, got) && __builtin_popcountll(got) == best);
    }
    // 2.
    for (int t = 0; t < 60; ++t) {
        int n = 20 + (int)(trng() % 21);
        vector<u64> adj = random_graph(n, 3 + (int)(trng() % 95));
        u64 got = mis_meet_in_the_middle(adj);
        assert(within(n, got) && independent(adj, got));
        assert(__builtin_popcountll(got) == __builtin_popcountll(max_independent_set(adj)));
    }
    // 3.
    {
        int n = 40, h = n / 2;
        vector<u64> mt(n, 0), kb(n, 0), none(n, 0), kn(n, 0);
        for (int v = 0; v < h; ++v) mt[v] |= 1ULL << (v + h), mt[v + h] |= 1ULL << v;
        for (int u = 0; u < h; ++u)
            for (int v = h; v < n; ++v) kb[u] |= 1ULL << v, kb[v] |= 1ULL << u;
        for (int u = 0; u < n; ++u)
            for (int v = 0; v < n; ++v)
                if (u != v) kn[u] |= 1ULL << v;
        assert(__builtin_popcountll(mis_meet_in_the_middle(mt)) == 20);
        assert(__builtin_popcountll(mis_meet_in_the_middle(kb)) == 20);
        assert(mis_meet_in_the_middle(none) == (1ULL << n) - 1);
        assert(__builtin_popcountll(mis_meet_in_the_middle(kn)) == 1);
        vector<u64> kb2(41, 0);                           // h = 20, b = 21: the larger side is B
        for (int u = 0; u < 20; ++u)
            for (int v = 20; v < 41; ++v) kb2[u] |= 1ULL << v, kb2[v] |= 1ULL << u;
        assert(mis_meet_in_the_middle(kb2) == ((1ULL << 41) - 1) - ((1ULL << 20) - 1));
    }
    puts("mis-meet-in-the-middle: all tests passed");
    return 0;
}
