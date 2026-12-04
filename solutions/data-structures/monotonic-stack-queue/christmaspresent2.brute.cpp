// Brute force for ABC334 F: try every split of 1..N into consecutive trips of at most K children (2^(N-1) splits,
// N <= 16), each trip measured by walking home -> its children in order -> home. No prefix sums, no DP.
#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

int n, k;
long long sx, sy;
vector<long long> x, y;

long double dist(long long ax, long long ay, long long bx, long long by) {
    long double dx = (long double)(ax - bx), dy = (long double)(ay - by);
    return sqrtl(dx * dx + dy * dy);
}

int main() {
    if (scanf("%d %d", &n, &k) != 2) return 0;
    scanf("%lld %lld", &sx, &sy);
    x.resize(n);
    y.resize(n);
    for (int i = 0; i < n; ++i) scanf("%lld %lld", &x[i], &y[i]);
    long double best = -1;
    for (int mask = 0; mask < (1 << (n - 1)); ++mask) {  // bit i set: a trip ends after child i
        long double total = 0;
        long long cx = sx, cy = sy;
        int carried = 0;
        bool ok = true;
        for (int i = 0; i < n; ++i) {
            total += dist(cx, cy, x[i], y[i]);
            cx = x[i];
            cy = y[i];
            if (++carried > k) ok = false;
            if (i == n - 1 || (mask >> i & 1)) {
                total += dist(cx, cy, sx, sy);
                cx = sx;
                cy = sy;
                carried = 0;
            }
        }
        if (ok && (best < 0 || total < best)) best = total;
    }
    printf("%.10Lf\n", best);
    return 0;
}
