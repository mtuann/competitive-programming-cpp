// Codeforces 1310D Tourism: a closed walk of exactly k routes from city 1 (k even, k <= 10, n <= 80, directed
// costs 0..1e8) whose used routes form no odd cycle; minimize the total cost.
// Idea (color coding with 2 colors): a journey has no odd cycle iff its cities can be 2-colored so that every
// route joins two colors, i.e. the walk alternates colors. Color city 1 with 0 and every other city at random;
// the best walk that alternates colors is computed by a DP in O(k n^2). A fixed optimal journey visits at most
// k - 1 cities besides city 1, so one random coloring is consistent with it with probability >= 2^-(k-1) = 1/512;
// 6000 colorings miss it with probability <= (1 - 1/512)^6000 < 1e-5. Every walk the DP finds is valid, so the
// answer never goes below the optimum.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parameterized-algorithms/
#include <algorithm>
#include <climits>
#include <cstdio>
#include <random>
#include <vector>
using namespace std;

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    vector<vector<long long>> c(n + 1, vector<long long>(n + 1));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) scanf("%lld", &c[i][j]);
    const long long INF = LLONG_MAX / 4;
    mt19937_64 rng(1310);  // fixed seed: reproducible tests (the contest is over, hacks are closed)
    vector<int> col(n + 1);
    vector<long long> cur(n + 1), nxt(n + 1);
    long long best = INF;
    for (int trial = 0; trial < 6000; ++trial) {
        col[1] = 0;
        for (int v = 2; v <= n; ++v) col[v] = (int)(rng() & 1);
        fill(cur.begin(), cur.end(), INF);
        cur[1] = 0;
        for (int step = 1; step <= k; ++step) {  // after `step` routes we stand on a city of color step % 2
            fill(nxt.begin(), nxt.end(), INF);
            for (int v = 1; v <= n; ++v) {
                if (cur[v] >= INF) continue;
                for (int w = 1; w <= n; ++w)
                    if (w != v && col[w] != col[v]) nxt[w] = min(nxt[w], cur[v] + c[v][w]);
            }
            swap(cur, nxt);
        }
        best = min(best, cur[1]);
    }
    printf("%lld\n", best);
    return 0;
}
