// Brute force for Vertex Cover Of Size At Most k: try every subset of the n <= 20 vertices, keep a smallest cover.
// Prints -1 if the smallest cover has more than k vertices, else the smallest cover (size, then vertices).
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    vector<pair<int, int>> e(m);
    for (auto& [u, v] : e) scanf("%d %d", &u, &v), --u, --v;
    int best = -1;
    for (int mask = 0; mask < (1 << n); ++mask) {
        if (best >= 0 && __builtin_popcount(mask) >= __builtin_popcount(best)) continue;
        bool ok = true;
        for (auto [u, v] : e)
            if (!(mask >> u & 1) && !(mask >> v & 1)) { ok = false; break; }
        if (ok) best = mask;
    }
    if (__builtin_popcount(best) > k) { puts("-1"); return 0; }
    printf("%d\n", __builtin_popcount(best));
    bool first = true;
    for (int v = 0; v < n; ++v)
        if (best >> v & 1) printf(first ? "%d" : " %d", v + 1), first = false;
    puts("");
    return 0;
}
