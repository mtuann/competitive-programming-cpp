// Brute force for Luogu P1456 Monkey King: a group id per monkey; every conflict scans all monkeys (O(N)).
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    while (scanf("%d", &n) == 1) {
        vector<int> s(n + 1), g(n + 1);
        for (int i = 1; i <= n; ++i) scanf("%d", &s[i]), g[i] = i;
        int m;
        if (scanf("%d", &m) != 1) break;
        while (m--) {
            int x, y;
            scanf("%d %d", &x, &y);
            int gx = g[x], gy = g[y];
            if (gx == gy) {
                printf("-1\n");
                continue;
            }
            int bx = 0, by = 0;
            for (int i = 1; i <= n; ++i) {
                if (g[i] == gx && (!bx || s[i] > s[bx])) bx = i;
                if (g[i] == gy && (!by || s[i] > s[by])) by = i;
            }
            s[bx] /= 2, s[by] /= 2;
            int best = 0;
            for (int i = 1; i <= n; ++i) {
                if (g[i] == gy) g[i] = gx;
                if (g[i] == gx && s[i] > best) best = s[i];
            }
            printf("%d\n", best);
        }
    }
    return 0;
}
