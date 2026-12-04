// Brute force for Codeforces 840D Destiny: count every value of a[l..r] directly. O(n) per query.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, q;
    scanf("%d %d", &n, &q);
    vector<int> a(n + 1), cnt(n + 1, 0);
    for (int i = 1; i <= n; ++i) scanf("%d", &a[i]);
    while (q--) {
        int l, r, k;
        scanf("%d %d %d", &l, &r, &k);
        for (int i = l; i <= r; ++i) ++cnt[a[i]];
        int best = -1;
        for (int i = l; i <= r; ++i)
            if ((long long)cnt[a[i]] * k > r - l + 1 && (best == -1 || a[i] < best)) best = a[i];
        for (int i = l; i <= r; ++i) cnt[a[i]] = 0;
        printf("%d\n", best);
    }
    return 0;
}
