// Problem: Min Plus Convolution (Convex and Arbitrary)
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/min_plus_convolution_convex_arbitrary
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/monge-smawk/minplusconvolutionconvexarbitrary/
// Topic: Monge arrays and SMAWK (row minima of a totally monotone matrix)
// Idea: c[k] = min_j b[j] + a[k - j] is the row minimum of row k of the matrix M[k][j] = b[j] + a[k - j]
// (infinite outside the band 0 <= k - j < n). a is convex, so the band is Monge and the minimum column moves
// right as k grows; SMAWK finds all n + m - 1 row minima in O(n + m). Indices are 0-based, as in the judge.
// Complexity: O(n + m) time and memory, n, m <= 524288. Sums reach 2 * 10^9, just below the int limit
// 2147483647; long long keeps a margin (and is needed as soon as the limits grow).

#include <cstdio>
#include <vector>

using namespace std;

template <class Select>
vector<int> smawk(int H, int W, Select select) {
    auto rec = [&](auto&& self, const vector<int>& rows, const vector<int>& cols) -> vector<int> {
        int n = rows.size();
        if (n == 0) return {};
        vector<int> st;
        for (int c : cols) {
            while (!st.empty() && select(rows[st.size() - 1], st.back(), c)) st.pop_back();
            if ((int)st.size() < n) st.push_back(c);
        }
        vector<int> odd;
        for (int i = 1; i < n; i += 2) odd.push_back(rows[i]);
        vector<int> sub = self(self, odd, st);
        vector<int> ans(n);
        for (int i = 0; i < (int)sub.size(); ++i) ans[2 * i + 1] = sub[i];
        for (int i = 0, j = 0; i < n; i += 2) {
            int last = i + 1 < n ? ans[i + 1] : st.back();
            ans[i] = st[j];
            while (st[j] != last) {
                ++j;
                if (select(rows[i], ans[i], st[j])) ans[i] = st[j];
            }
        }
        return ans;
    };
    vector<int> rows(H), cols(W);
    for (int i = 0; i < H; ++i) rows[i] = i;
    for (int j = 0; j < W; ++j) cols[j] = j;
    return rec(rec, rows, cols);
}

vector<long long> min_plus_convex_arbitrary(const vector<long long>& a, const vector<long long>& b) {
    int n = a.size(), m = b.size();
    auto select = [&](int k, int j, int l) {
        if (l > k) return false;
        if (k - j >= n) return true;
        return b[j] + a[k - j] > b[l] + a[k - l];
    };
    vector<int> arg = smawk(n + m - 1, m, select);
    vector<long long> c(n + m - 1);
    for (int k = 0; k < n + m - 1; ++k) c[k] = b[arg[k]] + a[k - arg[k]];
    return c;
}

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

int main() {
    int n = read_int(), m = read_int();
    vector<long long> a(n), b(m);
    for (auto& x : a) x = read_int();
    for (auto& x : b) x = read_int();
    vector<long long> c = min_plus_convex_arbitrary(a, b);
    vector<char> out;
    out.reserve(c.size() * 12);
    char tmp[24];
    for (size_t k = 0; k < c.size(); ++k) {
        int t = snprintf(tmp, sizeof tmp, "%lld", c[k]);
        out.insert(out.end(), tmp, tmp + t);
        out.push_back(k + 1 == c.size() ? '\n' : ' ');
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
