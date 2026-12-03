// Brute force for Luogu P3261 City Attack: walk every knight up the tree one city at a time.
// O(m * depth). Strengths stay within 1e18 by the statement's promise, so long long is enough.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> h(n + 1), v(n + 1);
    vector<int> f(n + 1, 0), a(n + 1, 0);
    for (int i = 1; i <= n; ++i) scanf("%lld", &h[i]);
    for (int i = 2; i <= n; ++i) scanf("%d %d %lld", &f[i], &a[i], &v[i]);
    vector<int> died(n + 1, 0);
    vector<int> cap(m + 1, 0);
    for (int k = 1; k <= m; ++k) {
        long long s;
        int c;
        scanf("%lld %d", &s, &c);
        while (c) {
            if (s < h[c]) {
                ++died[c];
                break;
            }
            ++cap[k];
            if (c == 1) break;
            s = a[c] ? s * v[c] : s + v[c];
            c = f[c];
        }
    }
    for (int i = 1; i <= n; ++i) printf("%d\n", died[i]);
    for (int k = 1; k <= m; ++k) printf("%d\n", cap[k]);
    return 0;
}
