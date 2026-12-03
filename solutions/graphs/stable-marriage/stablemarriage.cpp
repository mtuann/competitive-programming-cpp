// Problem: Ladies' Choice
// Judge: UVa 1175
// Source URL: https://onlinejudge.org/external/11/1175.pdf
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/stable-marriage/stablemarriage/
// Idea: "the best possible choice for the girls" = the girl-optimal stable matching, so the girls propose
//       (templates/graphs/gale-shapley-stable-marriage.cpp). Girls' lists come first. O(n^2) per test, n <= 1000.
//       Input has 2 n^2 numbers per test (2 * 10^6), so it is read with a buffered reader.

#include <cstdio>
#include <iostream>
#include <string>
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

// Reads the next non-negative integer (blank lines between datasets are skipped like any whitespace).
static int read_int() {
    static char buf[1 << 16];
    static size_t len = 0, pos = 0;
    auto get = [&]() -> int {
        if (pos == len) {
            len = fread(buf, 1, sizeof buf, stdin);
            pos = 0;
            if (len == 0) return -1;
        }
        return buf[pos++];
    };
    int c = get();
    while (c != -1 && (c < '0' || c > '9')) c = get();
    int x = 0;
    while (c >= '0' && c <= '9') x = x * 10 + (c - '0'), c = get();
    return x;
}

int main() {
    int t = read_int();
    string out;
    for (int tc = 0; tc < t; ++tc) {
        int n = read_int();
        GaleShapley gs(n);  // proposers = girls 1..n, accepters = boys 1..n
        for (int g = 1; g <= n; ++g) {
            gs.pref[g].resize(n);
            for (int &b : gs.pref[g]) b = read_int();
        }
        vector<int> list(n);
        for (int b = 1; b <= n; ++b) {
            for (int &g : list) g = read_int();
            gs.set_accepter(b, list);
        }
        gs.solve();
        if (tc) out += '\n';  // a blank line BETWEEN datasets
        for (int g = 1; g <= n; ++g) out += to_string(gs.match_p[g]) + '\n';
    }
    fputs(out.c_str(), stdout);
    return 0;
}
