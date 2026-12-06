// Brute force for Going in Cycle!! (UVa 11090, small n): enumerate every simple cycle once (from its smallest
// vertex, parallel edges giving different cycles), keep the smallest mean as an exact fraction sum / length.
// A minimum mean is always reached by a simple cycle: a closed walk splits into simple cycles, and its mean is a
// weighted average of theirs.
#include <cstdio>
#include <functional>
#include <vector>
using namespace std;

struct Edge {
    int from, to;
    long long weight;
};

int main() {
    int cases;
    if (scanf("%d", &cases) != 1) return 0;
    for (int tc = 1; tc <= cases; ++tc) {
        int n, m;
        scanf("%d %d", &n, &m);
        vector<Edge> e(m);
        for (Edge &x : e) scanf("%d %d %lld", &x.from, &x.to, &x.weight);
        bool any = false;
        long long bs = 0, bl = 1;
        vector<bool> on(n + 1, false);
        function<void(int, int, long long, long long)> dfs = [&](int s, int u, long long sum, long long len) {
            for (const Edge &x : e) {
                if (x.from != u || x.to < s) continue;
                if (x.to == s) {
                    long long cs = sum + x.weight, cl = len + 1;
                    if (!any || cs * bl < bs * cl) any = true, bs = cs, bl = cl;
                } else if (!on[x.to]) {
                    on[x.to] = true;
                    dfs(s, x.to, sum + x.weight, len + 1);
                    on[x.to] = false;
                }
            }
        };
        for (int s = 1; s <= n; ++s) {
            on[s] = true;
            dfs(s, s, 0, 0);
            on[s] = false;
        }
        if (!any) printf("Case #%d: No cycle found.\n", tc);
        else printf("Case #%d: %.2f\n", tc, (double)bs / bl);
    }
    return 0;
}
