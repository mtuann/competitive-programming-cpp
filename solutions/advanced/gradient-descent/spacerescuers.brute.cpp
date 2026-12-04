// Brute force for Codeforces 106E - Space Rescuers (small n): the smallest enclosing ball is the smallest ball,
// among the circumscribed balls of every subset of at most 4 points (center in the subset's affine hull), that
// contains all points. O(n^5) with tiny constants; fine for n <= 12.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

typedef vector<double> V;
int n;
vector<V> p;

double dot(const V& a, const V& b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
double far2(const V& c) {
    double r = 0;
    for (auto& q : p) r = max(r, (q[0] - c[0]) * (q[0] - c[0]) + (q[1] - c[1]) * (q[1] - c[1]) + (q[2] - c[2]) * (q[2] - c[2]));
    return r;
}

int main() {
    scanf("%d", &n);
    p.assign(n, V(3));
    for (auto& q : p) scanf("%lf %lf %lf", &q[0], &q[1], &q[2]);
    V best = p[0];
    double bestr = far2(best);
    for (int mask = 1; mask < (1 << n); ++mask) {
        int m = __builtin_popcount(mask);
        if (m > 4) continue;
        vector<int> id;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) id.push_back(i);
        int k = m - 1;
        vector<V> u(k, V(3)), M(k, V(k + 1));
        for (int i = 0; i < k; ++i)
            for (int j = 0; j < 3; ++j) u[i][j] = p[id[i + 1]][j] - p[id[0]][j];
        for (int i = 0; i < k; ++i) {
            for (int j = 0; j < k; ++j) M[i][j] = dot(u[i], u[j]);
            M[i][k] = dot(u[i], u[i]) / 2;
        }
        bool ok = true;
        for (int c = 0; c < k && ok; ++c) {
            int piv = c;
            for (int r = c; r < k; ++r)
                if (fabs(M[r][c]) > fabs(M[piv][c])) piv = r;
            if (fabs(M[piv][c]) < 1e-9) { ok = false; break; }
            swap(M[piv], M[c]);
            for (int r = 0; r < k; ++r)
                if (r != c) {
                    double t = M[r][c] / M[c][c];
                    for (int j = c; j <= k; ++j) M[r][j] -= t * M[c][j];
                }
        }
        if (!ok) continue;
        V c = p[id[0]];
        for (int i = 0; i < k; ++i)
            for (int j = 0; j < 3; ++j) c[j] += M[i][k] / M[i][i] * u[i][j];
        double r = far2(c);
        if (r < bestr) bestr = r, best = c;
    }
    printf("%.10f %.10f %.10f\n", best[0], best[1], best[2]);
    return 0;
}
