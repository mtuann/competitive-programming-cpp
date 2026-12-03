// Brute force for Luogu P1552 Dispatching: for every manager u, collect the salaries of u's subtree, sort
// them and take the cheapest ones while they fit the budget. B_v < v, so v is in u's subtree iff v == u or
// B_v is (one pass over v = u..N). O(N^2 log N).
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    long long m;
    if (scanf("%d %lld", &n, &m) != 2) return 0;
    vector<int> b(n + 1);
    vector<long long> c(n + 1), l(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%d %lld %lld", &b[i], &c[i], &l[i]);
    long long best = 0;
    for (int u = 1; u <= n; ++u) {
        vector<long long> s;
        vector<char> in(n + 1, 0);
        for (int v = u; v <= n; ++v) {
            in[v] = v == u || in[b[v]];
            if (in[v]) s.push_back(c[v]);
        }
        sort(s.begin(), s.end());
        long long total = 0, k = 0;
        for (long long x : s) {
            if (total + x > m) break;
            total += x, ++k;
        }
        best = max(best, k * l[u]);
    }
    printf("%lld\n", best);
    return 0;
}
