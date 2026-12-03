// Template: Gale-Shapley stable marriage (deferred acceptance), proposer-optimal stable matching
// Signal: two sides of equal size n, every person ranks everyone on the other side (strict, complete lists), and the
//         matching must have no blocking pair ("no two people would both rather be with each other"); the side that
//         "chooses" or "is favoured" proposes.
// Assumes: proposers 1..n and accepters 1..n (two separate numberings); pref[p] = accepters best first (a permutation of
//          1..n), set_accepter(a, list) takes a's list of proposers best first; 0 = unmatched.
// Exposes: GaleShapley gs(n); gs.pref[p] = {...}; gs.set_accepter(a, {...}); gs.solve() -> number of proposals;
//          match_p[p] = accepter of p, match_a[a] = proposer of a. The result is stable, the best stable partner of
//          every proposer and the worst stable partner of every accepter.
// Complexity: O(n^2) time (at most n^2 - n + 1 proposals, each O(1) with the rank table); O(n^2) memory.
// Main trap: comparing positions in the accepter's list by searching it (O(n) per proposal); letting the wrong side
//            propose (the answer is optimal only for the proposing side).
// Demo input: n, then n proposer lists, then n accepter lists (each a permutation of 1..n, best first).
// Demo output: for each proposer p, "p match_p[p]".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/stable-marriage/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/stable-marriage/stablemarriage/

#include <iostream>
#include <vector>

using namespace std;

struct GaleShapley {
    int n;
    vector<vector<int>> pref;  // pref[p][k] = k-th choice of proposer p (k = 0 is the best)
    vector<vector<int>> rank;  // rank[a][p] = position of p in accepter a's list (smaller = better)
    vector<int> next, match_p, match_a;

    GaleShapley(int n) : n(n), pref(n + 1), rank(n + 1, vector<int>(n + 1, 0)), next(n + 1, 0), match_p(n + 1, 0), match_a(n + 1, 0) {}

    void set_accepter(int a, const vector<int> &list) {
        for (int k = 0; k < n; ++k) rank[a][list[k]] = k;
    }

    long long solve() {
        long long proposals = 0;
        for (int s = 1; s <= n; ++s) {
            int p = s;  // the free proposer who acts now
            while (p != 0) {
                int a = pref[p][next[p]++];  // best accepter p has not asked yet
                ++proposals;
                int q = match_a[a];
                if (q == 0 || rank[a][p] < rank[a][q]) {  // a holds p and drops q (if any)
                    match_a[a] = p;
                    match_p[p] = a;
                    if (q) match_p[q] = 0;
                    p = q;  // q is free again and proposes next (0: nobody)
                }  // otherwise a rejects p, who proposes again
            }
        }
        return proposals;
    }
};

int main() {
    int n;
    if (!(cin >> n)) return 0;
    GaleShapley gs(n);
    for (int p = 1; p <= n; ++p) {
        gs.pref[p].resize(n);
        for (int &a : gs.pref[p]) cin >> a;
    }
    for (int a = 1; a <= n; ++a) {
        vector<int> list(n);
        for (int &p : list) cin >> p;
        gs.set_accepter(a, list);
    }
    gs.solve();
    for (int p = 1; p <= n; ++p) cout << p << ' ' << gs.match_p[p] << '\n';
    return 0;
}
