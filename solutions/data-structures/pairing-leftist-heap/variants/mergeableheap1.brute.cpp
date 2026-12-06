// Brute force for Luogu P3377: a heap id per item; meld relabels one heap (O(n)), pop scans all items (O(n)).
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> a(n + 1);
    vector<int> grp(n + 1);
    vector<char> dead(n + 1, 0);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]), grp[i] = i;
    while (m--) {
        int t, x, y;
        scanf("%d %d", &t, &x);
        if (t == 1) {
            scanf("%d", &y);
            if (dead[x] || dead[y] || grp[x] == grp[y]) continue;
            int g = grp[y];
            for (int i = 1; i <= n; ++i)
                if (grp[i] == g) grp[i] = grp[x];
        } else {
            if (dead[x]) {
                printf("-1\n");
                continue;
            }
            int best = 0;
            for (int i = 1; i <= n; ++i)
                if (!dead[i] && grp[i] == grp[x] && (!best || a[i] < a[best])) best = i;  // first index wins ties
            dead[best] = 1;
            printf("%lld\n", a[best]);
        }
    }
    return 0;
}
