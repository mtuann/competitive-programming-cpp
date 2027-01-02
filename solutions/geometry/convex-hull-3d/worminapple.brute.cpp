// Brute force for Kattis worminapple, O(n^4 + q n^3): every plane through three points with all points on one side is a face
// plane; the answer to a query is the smallest distance to such a plane. Exact signs, no incremental hull.
#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

using ll = long long;
struct P {
    ll x, y, z;
};
P operator-(P a, P b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
P cross(P a, P b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
ll dot(P a, P b) { return a.x * b.x + a.y * b.y + a.z * b.z; }

int main() {
    int n, q;
    if (scanf("%d", &n) != 1) return 0;
    vector<P> p(n);
    for (auto& a : p) scanf("%lld %lld %lld", &a.x, &a.y, &a.z);
    vector<pair<P, P>> planes;                             // (normal, point)
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                P w = cross(p[b] - p[a], p[c] - p[a]);
                bool pos = false, neg = false;
                for (auto& d : p) {
                    ll v = dot(w, d - p[a]);               // at most 3 * (8e8 * 2e4) = 4.8e13
                    pos |= v > 0, neg |= v < 0;
                }
                if (!(pos && neg)) planes.push_back({w, p[a]});
            }
    scanf("%d", &q);
    while (q--) {
        P x;
        scanf("%lld %lld %lld", &x.x, &x.y, &x.z);
        double best = 1e18;
        for (auto& [w, o] : planes) best = min(best, llabs(dot(w, x - o)) / sqrt(double(w.x) * w.x + double(w.y) * w.y + double(w.z) * w.z));
        printf("%.9f\n", best);
    }
    return 0;
}
