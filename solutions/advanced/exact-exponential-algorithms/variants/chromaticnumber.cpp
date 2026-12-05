// Library Checker "Chromatic Number" (https://judge.yosupo.jp/problem/chromatic_number).
// Input: N M, then M lines "u v" (0 <= u, v < N, u != v, no repeated edge). Limits: 1 <= N <= 20,
// 0 <= M <= N(N-1)/2, 10 s. Output: the chromatic number of the graph.
// Variant: subset DP over independent submasks, O(3^N) (the judge's reference approach).
// indep[S] says whether S is an independent set; dp[S] = fewest colors for the induced subgraph on S
// = 1 + min dp[S \ T] over independent T subset of S that contain the lowest vertex of S (fixing that vertex
// visits every partition once and halves the work: about 3^N / 2 = 1.7 * 10^9 cheap steps at N = 20).
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/exact-exponential-algorithms/chromaticnumber/
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<int> adj(n, 0);
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u] |= 1 << v;
        adj[v] |= 1 << u;
    }
    const int full = (1 << n) - 1;
    vector<char> indep(full + 1, 0);
    indep[0] = 1;
    for (int s = 1; s <= full; ++s) {
        int v = __builtin_ctz(s);
        int rest = s & (s - 1);
        indep[s] = indep[rest] && !(adj[v] & rest);  // S - v independent and v has no neighbor in it
    }
    vector<unsigned char> dp(full + 1, 0);
    for (int s = 1; s <= full; ++s) {
        int low = s & -s;
        int others = s ^ low;
        unsigned char best = 255;
        for (int t = others;; t = (t - 1) & others) {  // every submask of S that contains the lowest vertex
            int sub = t | low;
            if (indep[sub] && dp[s ^ sub] + 1 < best) best = dp[s ^ sub] + 1;
            if (t == 0) break;
        }
        dp[s] = best;
    }
    printf("%d\n", dp[full]);
    return 0;
}
