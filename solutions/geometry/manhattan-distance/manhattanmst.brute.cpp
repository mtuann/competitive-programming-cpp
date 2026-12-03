// Brute force for Library Checker Manhattan MST: Prim's algorithm on the complete graph, O(N^2).
#include <climits>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> x(n), y(n), d(n, LLONG_MAX);
    vector<int> from(n, -1);
    vector<bool> in(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    d[0] = 0;
    long long total = 0;
    vector<pair<int, int>> edges;
    for (int it = 0; it < n; ++it) {
        int v = -1;
        for (int i = 0; i < n; ++i)
            if (!in[i] && (v < 0 || d[i] < d[v])) v = i;
        in[v] = true, total += d[v];
        if (from[v] >= 0) edges.push_back({from[v], v});
        for (int i = 0; i < n; ++i) {
            long long w = llabs(x[v] - x[i]) + llabs(y[v] - y[i]);
            if (!in[i] && w < d[i]) d[i] = w, from[i] = v;
        }
    }
    printf("%lld\n", total);
    for (auto [a, b] : edges) printf("%d %d\n", a, b);
    return 0;
}
