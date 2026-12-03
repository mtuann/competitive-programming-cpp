// Brute force for Luogu P2713 Roman Game: a group id per soldier, O(n) per command.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> a(n + 1);
    vector<int> g(n + 1);
    vector<char> dead(n + 1, 0);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]), g[i] = i;
    int m;
    scanf("%d", &m);
    char op[4];
    while (m--) {
        int i, j;
        scanf("%s %d", op, &i);
        if (op[0] == 'M') {
            scanf("%d", &j);
            if (dead[i] || dead[j] || g[i] == g[j]) continue;
            int old = g[j];
            for (int k = 1; k <= n; ++k)
                if (g[k] == old) g[k] = g[i];
        } else {
            if (dead[i]) {
                printf("0\n");
                continue;
            }
            int best = 0;
            for (int k = 1; k <= n; ++k)
                if (!dead[k] && g[k] == g[i] && (!best || a[k] < a[best])) best = k;
            dead[best] = 1;
            printf("%lld\n", a[best]);
        }
    }
    return 0;
}
