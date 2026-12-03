// Brute force for CSES 1741 Area of Rectangles: compress x and y, then test every cell against every
// rectangle, O(n^3).
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> a(n), b(n), c(n), d(n), xs, ys;
    for (int i = 0; i < n; ++i) {
        scanf("%lld %lld %lld %lld", &a[i], &b[i], &c[i], &d[i]);
        xs.push_back(a[i]), xs.push_back(c[i]), ys.push_back(b[i]), ys.push_back(d[i]);
    }
    sort(xs.begin(), xs.end()), xs.erase(unique(xs.begin(), xs.end()), xs.end());
    sort(ys.begin(), ys.end()), ys.erase(unique(ys.begin(), ys.end()), ys.end());
    long long area = 0;
    for (size_t i = 0; i + 1 < xs.size(); ++i)
        for (size_t j = 0; j + 1 < ys.size(); ++j) {
            bool in = false;
            for (int k = 0; k < n && !in; ++k)
                if (a[k] <= xs[i] && xs[i + 1] <= c[k] && b[k] <= ys[j] && ys[j + 1] <= d[k]) in = true;
            if (in) area += (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
        }
    printf("%lld\n", area);
    return 0;
}
