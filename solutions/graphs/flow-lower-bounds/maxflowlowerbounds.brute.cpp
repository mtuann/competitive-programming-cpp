// Brute force for LOJ 116: try every integral assignment lower <= f <= upper (small bounds only), keep those that
// conserve flow at every vertex except s and t, and print the largest net outflow of s.
#include <cstdio>
#include <vector>
using namespace std;

int n, m, s, t;
vector<int> fr, to, lo, hi, f;
long long best = -1;
bool found = false;

void rec(int k) {
    if (k == m) {
        vector<long long> net(n + 1, 0);
        for (int i = 0; i < m; ++i) net[fr[i]] += f[i], net[to[i]] -= f[i];
        for (int v = 1; v <= n; ++v)
            if (v != s && v != t && net[v] != 0) return;
        if (!found || net[s] > best) best = net[s], found = true;
        return;
    }
    for (f[k] = lo[k]; f[k] <= hi[k]; ++f[k]) rec(k + 1);
}

int main() {
    scanf("%d %d %d %d", &n, &m, &s, &t);
    fr.resize(m), to.resize(m), lo.resize(m), hi.resize(m), f.resize(m);
    for (int i = 0; i < m; ++i) scanf("%d %d %d %d", &fr[i], &to[i], &lo[i], &hi[i]);
    rec(0);
    if (found) printf("%lld\n", best);
    else puts("please go home to sleep");
    return 0;
}
