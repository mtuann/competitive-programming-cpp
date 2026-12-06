// Problem: Min Plus Convolution (Convex and Arbitrary), second route: divide-and-conquer monotone minima
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/min_plus_convolution_convex_arbitrary
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/monge-smawk/minplusconvolutionconvexarbitrary/
// Idea: the same matrix M[k][j] = b[j] + a[k - j] (band 0 <= k - j < n) and the same column order `select`
// as the SMAWK solution: a column right of the band never beats one to its left, a column left of the band
// always loses to one to its right. The leftmost row minimum opt(k) is non-decreasing in k, so compute the
// middle row by a scan over [opt_lo, opt_hi], then recurse on the upper rows with columns <= opt(mid) and on
// the lower rows with columns >= opt(mid). Every recursion level scans O(n + m) columns in total:
// O((n + m) log(n + m)) time, O(n + m) memory. Simpler than SMAWK, one log factor slower.

#include <cstdio>
#include <vector>

using namespace std;

static char buf[1 << 16];
static size_t len = 0, pos = 0;
int gc() {
    if (pos == len) len = fread(buf, 1, sizeof buf, stdin), pos = 0;
    return pos < len ? buf[pos++] : -1;
}
long long read_int() {
    int c = gc();
    while (c != '-' && (c < '0' || c > '9')) c = gc();
    bool neg = c == '-';
    if (neg) c = gc();
    long long x = 0;
    for (; c >= '0' && c <= '9'; c = gc()) x = x * 10 + (c - '0');
    return neg ? -x : x;
}

int n, m;
vector<long long> a, b;
vector<int> arg;

// true when column l (l > j) is strictly better than column j in row k
bool select(int k, int j, int l) {
    if (l > k) return false;      // l is right of the band: never better than a column to its left
    if (k - j >= n) return true;  // j is left of the band: always loses to a column to its right
    return b[j] + a[k - j] > b[l] + a[k - l];
}

void solve(int rlo, int rhi, int clo, int chi) {  // rows [rlo, rhi], their minima lie in columns [clo, chi]
    if (rlo > rhi) return;
    int k = (rlo + rhi) / 2;
    int best = clo;
    for (int j = clo + 1; j <= chi; ++j)
        if (select(k, best, j)) best = j;
    arg[k] = best;
    solve(rlo, k - 1, clo, best);
    solve(k + 1, rhi, best, chi);
}

int main() {
    n = read_int(), m = read_int();
    a.resize(n), b.resize(m);
    for (auto &x : a) x = read_int();
    for (auto &x : b) x = read_int();
    int H = n + m - 1;
    arg.assign(H, 0);
    solve(0, H - 1, 0, m - 1);
    vector<char> out;
    out.reserve((size_t)H * 12);
    char tmp[24];
    for (int k = 0; k < H; ++k) {
        long long c = b[arg[k]] + a[k - arg[k]];
        int t = snprintf(tmp, sizeof tmp, "%lld", c);
        out.insert(out.end(), tmp, tmp + t);
        out.push_back(k + 1 == H ? '\n' : ' ');
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
