// Brute force for Luogu P3765: count the votes of [l, r] directly in each round. O(n) per round.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<int> a(n + 1), cnt(n + 1, 0);
    for (int i = 1; i <= n; ++i) scanf("%d", &a[i]);
    while (m--) {
        int l, r, s, k;
        scanf("%d %d %d %d", &l, &r, &s, &k);
        int winner = s;
        for (int i = l; i <= r; ++i)
            if (2 * ++cnt[a[i]] > r - l + 1) winner = a[i];
        for (int i = l; i <= r; ++i) cnt[a[i]] = 0;
        printf("%d\n", winner);
        while (k--) {
            int v;
            scanf("%d", &v);
            a[v] = winner;
        }
    }
    int winner = -1;
    for (int i = 1; i <= n; ++i)
        if (2 * ++cnt[a[i]] > n) winner = a[i];
    printf("%d\n", winner);
    return 0;
}
