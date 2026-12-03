// Checker for Library Checker Manhattan MST: ./check <in> <sol-out> <brute-out>; exit 0 = accepted.
// The solution must print X and then exactly N - 1 pairs u v with 0 <= u, v < N that form a spanning tree whose
// Manhattan weight is X. When the brute force's output is given (small and edge tests), X must equal its total;
// on max tests (empty brute output) only the tree and the stated weight are checked.
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

vector<int> par;
int find(int v) { return par[v] == v ? v : par[v] = find(par[v]); }
int fail(const char* why) { fprintf(stderr, "WA: %s\n", why); return 1; }

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE* in = fopen(argv[1], "r");
    FILE* so = fopen(argv[2], "r");
    FILE* br = fopen(argv[3], "r");
    int n;
    if (!in || fscanf(in, "%d", &n) != 1) return fail("cannot read input");
    vector<long long> x(n), y(n);
    for (int i = 0; i < n; ++i) fscanf(in, "%lld %lld", &x[i], &y[i]);
    long long X;
    if (!so || fscanf(so, "%lld", &X) != 1) return fail("missing total");
    par.resize(n);
    iota(par.begin(), par.end(), 0);
    long long w = 0;
    for (int e = 0; e < n - 1; ++e) {
        long long u, v;
        if (fscanf(so, "%lld %lld", &u, &v) != 2) return fail("fewer than N - 1 edges");
        if (u < 0 || u >= n || v < 0 || v >= n) return fail("vertex out of range");
        if (find(u) == find(v)) return fail("edge closes a cycle");
        par[find(u)] = find(v);
        w += llabs(x[u] - x[v]) + llabs(y[u] - y[v]);
    }
    long long extra;
    if (fscanf(so, "%lld", &extra) == 1) return fail("more than N - 1 edges");
    if (w != X) return fail("stated total differs from the weight of the printed edges");
    long long B;
    if (br && fscanf(br, "%lld", &B) == 1 && B != X) return fail("total is not minimum");
    return 0;
}
