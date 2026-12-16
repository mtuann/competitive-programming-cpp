// Codeforces 1093G - Multidimensional Queries: |dx_1| + ... + |dx_k| is the maximum over sign patterns s
// of sum s_d * dx_d. So the farthest pair in a range is max over s of (max - min of f_s(point)),
// with f_s(p) = sum s_d * p_d. Fix s_1 = +1 (the pattern -s gives the same difference): 2^(k-1) patterns,
// each with a range max and a range min in one iterative segment tree.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/reformulation/
#include <algorithm>
#include <array>
#include <cstdio>
#include <vector>

using namespace std;

const int MAXP = 16;  // 2^(k-1) patterns for k <= 5
const int INF = 1 << 30;
int n, k, patterns;
vector<array<int, MAXP>> mx, mn;  // node v covers leaves; leaves are n..2n-1

// f[mask] for one point: bit d - 1 of mask set means s_{d+1} = -1 (d = 1..k-1); s_1 = +1 always.
void values(const int *p, array<int, MAXP> &f) {
    for (int mask = 0; mask < patterns; ++mask) {
        int s = p[0];
        for (int d = 1; d < k; ++d) s += (mask >> (d - 1) & 1) ? -p[d] : p[d];
        f[mask] = s;
    }
}

void pull(int v) {
    for (int m = 0; m < patterns; ++m) {
        mx[v][m] = max(mx[2 * v][m], mx[2 * v + 1][m]);
        mn[v][m] = min(mn[2 * v][m], mn[2 * v + 1][m]);
    }
}

void set_point(int i, const int *p) {  // i is 0-based
    int v = i + n;
    values(p, mx[v]);
    mn[v] = mx[v];
    for (v >>= 1; v >= 1; v >>= 1) pull(v);
}

int query(int l, int r) {  // 0-based, inclusive
    array<int, MAXP> hi, lo;
    hi.fill(-INF);
    lo.fill(INF);
    for (l += n, r += n + 1; l < r; l >>= 1, r >>= 1) {
        if (l & 1) {
            for (int m = 0; m < patterns; ++m) hi[m] = max(hi[m], mx[l][m]), lo[m] = min(lo[m], mn[l][m]);
            ++l;
        }
        if (r & 1) {
            --r;
            for (int m = 0; m < patterns; ++m) hi[m] = max(hi[m], mx[r][m]), lo[m] = min(lo[m], mn[r][m]);
        }
    }
    int best = 0;
    for (int m = 0; m < patterns; ++m) best = max(best, hi[m] - lo[m]);
    return best;
}

int main() {
    if (scanf("%d %d", &n, &k) != 2) return 0;
    patterns = 1 << (k - 1);
    mx.assign(2 * n, {});
    mn.assign(2 * n, {});
    int p[5];
    for (int i = 0; i < n; ++i) {
        for (int d = 0; d < k; ++d) scanf("%d", &p[d]);
        values(p, mx[i + n]);
        mn[i + n] = mx[i + n];
    }
    for (int v = n - 1; v >= 1; --v) pull(v);

    int q;
    scanf("%d", &q);
    vector<char> out;
    out.reserve(q * 9);
    char buf[16];
    while (q--) {
        int type;
        scanf("%d", &type);
        if (type == 1) {
            int i;
            scanf("%d", &i);
            for (int d = 0; d < k; ++d) scanf("%d", &p[d]);
            set_point(i - 1, p);
        } else {
            int l, r;
            scanf("%d %d", &l, &r);
            int len = snprintf(buf, sizeof buf, "%d\n", query(l - 1, r - 1));
            out.insert(out.end(), buf, buf + len);
        }
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
