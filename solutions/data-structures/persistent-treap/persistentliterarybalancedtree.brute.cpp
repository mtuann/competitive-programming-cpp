// Brute force for Luogu P5055: one vector per version, every operation copies the whole version.
#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<vector<long long>> ver(n + 1);
    long long last = 0;
    for (int i = 1; i <= n; ++i) {
        int v, opt;
        scanf("%d %d", &v, &opt);
        vector<long long> a = ver[v];
        if (opt == 1) {
            long long p, x;
            scanf("%lld %lld", &p, &x);
            p ^= last, x ^= last;
            a.insert(a.begin() + p, x);
        } else if (opt == 2) {
            long long p;
            scanf("%lld", &p);
            p ^= last;
            a.erase(a.begin() + (p - 1));
        } else {
            long long l, r;
            scanf("%lld %lld", &l, &r);
            l ^= last, r ^= last;
            if (opt == 3) {
                reverse(a.begin() + (l - 1), a.begin() + r);
            } else {
                long long s = 0;
                for (long long k = l - 1; k < r; ++k) s += a[k];
                printf("%lld\n", s);
                last = s;
            }
        }
        ver[i] = a;
    }
    return 0;
}
