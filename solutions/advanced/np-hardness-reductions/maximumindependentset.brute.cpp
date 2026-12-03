// Brute force for Maximum Independent Set: try every subset (n <= 20), keep the largest independent one.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<int> eu(m), ev(m);
    for (int i = 0; i < m; ++i) scanf("%d %d", &eu[i], &ev[i]);
    long long best = 0;
    int bestSize = 0;
    for (long long s = 0; s < (1LL << n); ++s) {
        int k = __builtin_popcountll(s);
        if (k <= bestSize) continue;
        bool ok = true;
        for (int i = 0; i < m && ok; ++i) ok = !((s >> eu[i] & 1) && (s >> ev[i] & 1));
        if (ok) best = s, bestSize = k;
    }
    printf("%d\n", bestSize);
    bool first = true;
    for (int v = 0; v < n; ++v)
        if (best >> v & 1) printf(first ? "%d" : " %d", v), first = false;
    printf("\n");
    return 0;
}
