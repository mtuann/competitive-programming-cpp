// Brute force for acm.sgu.ru 194 Reactor Cooling: try every assignment l_k <= f_k <= c_k (small
// bounds only) and print the first one where every node is balanced, else NO.
#include <cstdio>
#include <vector>
using namespace std;

int n, m;
vector<int> fr, to, lo, hi, f;
bool rec(int k) {
    if (k == m) {
        vector<long long> bal(n + 1, 0);
        for (int i = 0; i < m; ++i) bal[fr[i]] -= f[i], bal[to[i]] += f[i];
        for (int v = 1; v <= n; ++v)
            if (bal[v]) return false;
        return true;
    }
    for (f[k] = lo[k]; f[k] <= hi[k]; ++f[k])
        if (rec(k + 1)) return true;
    return false;
}

int main() {
    scanf("%d %d", &n, &m);
    fr.resize(m), to.resize(m), lo.resize(m), hi.resize(m), f.resize(m);
    for (int i = 0; i < m; ++i) scanf("%d %d %d %d", &fr[i], &to[i], &lo[i], &hi[i]);
    if (!rec(0)) {
        puts("NO");
        return 0;
    }
    puts("YES");
    for (int i = 0; i < m; ++i) printf("%d\n", f[i]);
    return 0;
}
