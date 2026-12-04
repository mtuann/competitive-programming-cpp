// Brute force for HDU 5306 Gorgeous Sequence: a plain array, O(n) per operation.
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int T;
    if (scanf("%d", &T) != 1) return 0;
    while (T--) {
        int n, m;
        scanf("%d %d", &n, &m);
        vector<long long> a(n + 1);
        for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]);
        while (m--) {
            int type, x, y;
            scanf("%d %d %d", &type, &x, &y);
            if (type == 0) {
                long long t;
                scanf("%lld", &t);
                for (int i = x; i <= y; ++i) a[i] = min(a[i], t);
            } else {
                long long mx = 0, s = 0;
                for (int i = x; i <= y; ++i) mx = max(mx, a[i]), s += a[i];
                printf("%lld\n", type == 1 ? mx : s);
            }
        }
    }
    return 0;
}
