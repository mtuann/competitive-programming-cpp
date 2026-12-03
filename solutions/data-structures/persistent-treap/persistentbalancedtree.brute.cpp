// Brute force for Luogu P3835: one sorted vector per version, every operation copies the whole version.
#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<vector<int>> ver(n + 1);
    for (int i = 1; i <= n; ++i) {
        int v, opt, x;
        if (scanf("%d %d %d", &v, &opt, &x) != 3) return 0;
        vector<int> a = ver[v];
        if (opt == 1) {
            a.insert(lower_bound(a.begin(), a.end(), x), x);
        } else if (opt == 2) {
            auto it = lower_bound(a.begin(), a.end(), x);
            if (it != a.end() && *it == x) a.erase(it);
        } else if (opt == 3) {
            printf("%d\n", int(lower_bound(a.begin(), a.end(), x) - a.begin()) + 1);
        } else if (opt == 4) {
            printf("%d\n", a[x - 1]);
        } else if (opt == 5) {
            auto it = lower_bound(a.begin(), a.end(), x);
            printf("%lld\n", it == a.begin() ? -2147483647LL : (long long)*prev(it));
        } else {
            auto it = upper_bound(a.begin(), a.end(), x);
            printf("%lld\n", it == a.end() ? 2147483647LL : (long long)*it);
        }
        ver[i] = a;
    }
    return 0;
}
