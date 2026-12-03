// Stress test: Gale-Shapley vs a brute force over all perfect matchings, proposers 1..n, accepters 1..n.
// Claims checked: (1) the result is a perfect matching with no blocking pair; (2) it gives every proposer its best
// partner among ALL stable matchings and every accepter its worst (proposer-optimal, accepter-pessimal);
// (3) the result does not depend on the order in which free proposers act (a queue order gives the same matching);
// (4) at most n^2 - n + 1 proposals, and a cyclic instance reaches exactly that many; (5) the page's example (UVa 1175 sample, girls
// propose) gives 1 2 5 3 4; (6) n = 1000 runs fast.
#define main template_demo_main
#include "gale-shapley-stable-marriage.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <queue>
#include <random>

static mt19937_64 rng(1175);

using Lists = vector<vector<int>>;  // 1-based: lists[x] = permutation of 1..n, best first

static Lists random_lists(int n) {
    Lists l(n + 1);
    for (int x = 1; x <= n; ++x) {
        l[x].resize(n);
        iota(l[x].begin(), l[x].end(), 1);
        shuffle(l[x].begin(), l[x].end(), rng);
    }
    return l;
}

static vector<vector<int>> ranks(int n, const Lists &l) {
    vector<vector<int>> r(n + 1, vector<int>(n + 1));
    for (int x = 1; x <= n; ++x)
        for (int k = 0; k < n; ++k) r[x][l[x][k]] = k;
    return r;
}

static bool stable(int n, const vector<int> &mp, const vector<vector<int>> &rp, const vector<vector<int>> &ra) {
    vector<int> ma(n + 1, 0);
    for (int p = 1; p <= n; ++p) ma[mp[p]] = p;
    for (int p = 1; p <= n; ++p)
        for (int a = 1; a <= n; ++a)
            if (rp[p][a] < rp[p][mp[p]] && ra[a][p] < ra[a][ma[a]]) return false;
    return true;
}

static vector<int> run(int n, const Lists &P, const Lists &A, long long *props = nullptr) {
    GaleShapley gs(n);
    for (int p = 1; p <= n; ++p) gs.pref[p] = P[p];
    for (int a = 1; a <= n; ++a) gs.set_accepter(a, A[a]);
    long long k = gs.solve();
    if (props) *props = k;
    for (int p = 1; p <= n; ++p) assert(gs.match_a[gs.match_p[p]] == p);
    return gs.match_p;
}

static vector<int> run_queue(int n, const Lists &P, const vector<vector<int>> &ra) {  // independent order
    vector<int> nxt(n + 1, 0), mp(n + 1, 0), ma(n + 1, 0);
    queue<int> q;
    for (int p = n; p >= 1; --p) q.push(p);
    while (!q.empty()) {
        int p = q.front();
        q.pop();
        int a = P[p][nxt[p]++];
        if (ma[a] == 0) ma[a] = p, mp[p] = a;
        else if (ra[a][p] < ra[a][ma[a]]) mp[ma[a]] = 0, q.push(ma[a]), ma[a] = p, mp[p] = a;
        else q.push(p);
    }
    return mp;
}

static void check(int n, const Lists &P, const Lists &A) {
    auto rp = ranks(n, P), ra = ranks(n, A);
    long long props;
    vector<int> mp = run(n, P, A, &props);
    assert(props <= 1LL * n * n - n + 1);
    assert(stable(n, mp, rp, ra));
    assert(run_queue(n, P, ra) == mp);
    if (n > 7) return;
    vector<int> perm(n);
    iota(perm.begin(), perm.end(), 1);
    do {  // every stable matching: no proposer better off, no accepter worse off than in mp
        vector<int> m(n + 1);
        for (int p = 1; p <= n; ++p) m[p] = perm[p - 1];
        if (!stable(n, m, rp, ra)) continue;
        for (int p = 1; p <= n; ++p) {
            assert(rp[p][mp[p]] <= rp[p][m[p]]);
            int a = m[p];
            int q = 0;
            for (int x = 1; x <= n; ++x)
                if (mp[x] == a) q = x;
            assert(ra[a][q] >= ra[a][p]);  // a's partner in mp is not better than in m
        }
    } while (next_permutation(perm.begin(), perm.end()));
}

int main() {
    {  // the page's example: UVa 1175 sample, girls (lists first) propose
        Lists G = {{}, {1, 2, 3, 5, 4}, {5, 2, 4, 3, 1}, {3, 5, 1, 2, 4}, {3, 4, 2, 1, 5}, {4, 5, 1, 2, 3}};
        Lists B = {{}, {2, 5, 4, 1, 3}, {3, 2, 4, 1, 5}, {1, 2, 4, 3, 5}, {4, 1, 2, 5, 3}, {5, 3, 2, 4, 1}};
        assert(run(5, G, B) == vector<int>({0, 1, 2, 5, 3, 4}));
        check(5, G, B);
    }
    for (int it = 0; it < 3000; ++it) {
        int n = static_cast<int>(rng() % 7) + 1;
        check(n, random_lists(n), random_lists(n));
    }
    {  // worst case: proposer p ranks 1..n-1 cyclically from p, then n; accepter a ranks a+1, a+2, ... cyclically.
       // Exactly n^2 - n + 1 proposals.
        for (int n : {2, 3, 4, 5, 6, 7, 50}) {
            Lists P(n + 1), A(n + 1);
            for (int p = 1; p <= n; ++p) {
                for (int k = 0; k < n - 1; ++k) P[p].push_back((p - 1 + k) % (n - 1) + 1);
                P[p].push_back(n);
            }
            for (int a = 1; a <= n; ++a)
                for (int k = 0; k < n; ++k) A[a].push_back((a + k) % n + 1);
            long long props;
            run(n, P, A, &props);
            assert(props == 1LL * n * n - n + 1);
            check(n, P, A);
        }
    }
    {
        int n = 1000;
        Lists P = random_lists(n), A = random_lists(n);
        check(n, P, A);
        Lists same(n + 1);  // everyone ranks the other side 1..n: n (n + 1) / 2 proposals
        for (int x = 1; x <= n; ++x)
            for (int k = 1; k <= n; ++k) same[x].push_back(k);
        long long props;
        vector<int> mp = run(n, same, same, &props);
        assert(props == 1LL * n * (n + 1) / 2);
        for (int p = 1; p <= n; ++p) assert(mp[p] == p);
    }
    return 0;
}
