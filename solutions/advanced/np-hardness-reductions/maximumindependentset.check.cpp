// Checker for Maximum Independent Set: ./check <in> <sol_out> <brute_out>
// Accepts when the solution prints X followed by X distinct vertices in 0..n-1, no two adjacent, and X equals
// the brute force's size. On max tests <brute_out> is empty: then only validity is checked.
#include <cstdio>
#include <fstream>
#include <vector>
using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    in >> n >> m;
    vector<vector<char>> adj(n, vector<char>(n, 0));
    for (int i = 0; i < m; ++i) {
        int u, v;
        in >> u >> v;
        adj[u][v] = adj[v][u] = 1;
    }
    int x;
    if (!(sol >> x) || x < 0 || x > n) return fprintf(stderr, "bad size\n"), 1;
    vector<int> p(x);
    vector<char> used(n, 0);
    for (int &v : p) {
        if (!(sol >> v) || v < 0 || v >= n) return fprintf(stderr, "bad vertex\n"), 1;
        if (used[v]) return fprintf(stderr, "vertex %d repeated\n", v), 1;
        used[v] = 1;
    }
    for (int a = 0; a < x; ++a)
        for (int b = a + 1; b < x; ++b)
            if (adj[p[a]][p[b]]) return fprintf(stderr, "%d and %d are adjacent\n", p[a], p[b]), 1;
    int want;
    if (bru >> want) {
        if (x != want) return fprintf(stderr, "size %d, optimum %d\n", x, want), 1;
    }
    return 0;
}
