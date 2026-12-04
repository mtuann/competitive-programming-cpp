// Checker for Vertex Cover Of Size At Most k: ./check <in> <sol-out> <brute-out>; exit 0 = accepted.
// "-1" is accepted only when the reference also says -1. Otherwise the output must be s <= k, then s distinct
// vertices in 1..n that touch every edge; it is wrong if the reference says -1 (a smaller cover cannot exist).
// When the reference output is empty (max tests) a cover is checked for validity, and "-1" is accepted.
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

int fail(const char* why) { fprintf(stderr, "WA: %s\n", why); return 1; }

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE* in = fopen(argv[1], "r");
    FILE* so = fopen(argv[2], "r");
    FILE* br = fopen(argv[3], "r");
    int n, m, k;
    if (!in || fscanf(in, "%d %d %d", &n, &m, &k) != 3) return fail("bad input");
    vector<pair<int, int>> e(m);
    for (auto& [u, v] : e) fscanf(in, "%d %d", &u, &v);
    int ref = -2;                                   // -2: no reference
    if (br && fscanf(br, "%d", &ref) != 1) ref = -2;
    int s;
    if (!so || fscanf(so, "%d", &s) != 1) return fail("no output");
    if (s == -1) {
        if (ref >= 0) return fail("answered -1 but a cover of size <= k exists");
        int extra;
        return fscanf(so, "%d", &extra) == 1 ? fail("tokens after -1") : 0;
    }
    if (s < 0 || s > k) return fail("cover size out of [0, k]");
    if (ref == -1) return fail("printed a cover but the reference says none of size <= k exists");
    vector<char> in_c(n + 1, 0);
    for (int i = 0; i < s; ++i) {
        int v;
        if (fscanf(so, "%d", &v) != 1) return fail("fewer vertices than announced");
        if (v < 1 || v > n || in_c[v]) return fail("vertex out of range or repeated");
        in_c[v] = 1;
    }
    int extra;
    if (fscanf(so, "%d", &extra) == 1) return fail("more vertices than announced");
    for (auto [u, v] : e)
        if (!in_c[u] && !in_c[v]) return fail("an edge is not covered");
    return 0;
}
