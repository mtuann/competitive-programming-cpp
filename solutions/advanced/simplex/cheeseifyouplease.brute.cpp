// Brute force for Cheese, If You Please: exact vertex enumeration in rational arithmetic (m <= 4 blends).
// Percentages are read as integers in tenths and profits in cents, so every coefficient is an integer:
// row i is sum_j p_ij x_j <= 1000 w_i (p in tenths of a percent); the profit is sum_j t_j x_j / 100 (t in cents).
// Every vertex of {Ax <= b, x >= 0} is m tight rows among the n + m; the region is bounded because each
// blend's percentages sum to 100. Prints the exact optimum with 6 decimals (the checker allows half a penny).
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;
using i128 = __int128;

i128 gcd128(i128 a, i128 b) {
    if (a < 0) a = -a;
    if (b < 0) b = -b;
    while (b) { i128 t = a % b; a = b; b = t; }
    return a;
}
struct Q {
    i128 p = 0, q = 1;
    Q(long long v = 0) : p(v), q(1) {}
    Q(i128 a, i128 b) : p(a), q(b) {
        if (q < 0) p = -p, q = -q;
        i128 g = gcd128(p, q);
        if (g > 1) p /= g, q /= g;
    }
    Q operator+(const Q& o) const { return Q(p * o.q + o.p * q, q * o.q); }
    Q operator-(const Q& o) const { return Q(p * o.q - o.p * q, q * o.q); }
    Q operator*(const Q& o) const { return Q(p * o.p, q * o.q); }
    Q operator/(const Q& o) const { return Q(p * o.q, q * o.p); }
    bool operator<(const Q& o) const { return p * o.q < o.p * q; }
    bool zero() const { return p == 0; }
};

long long read_fixed(int decimals) {          // "12.5" -> 125 with decimals = 1 (inputs are non-negative)
    char buf[64];
    if (scanf("%63s", buf) != 1) exit(1);
    string s = buf;
    size_t dot = s.find('.');
    string ip = dot == string::npos ? s : s.substr(0, dot), fp = dot == string::npos ? "" : s.substr(dot + 1);
    while ((int)fp.size() < decimals) fp += '0';
    long long v = ip.empty() ? 0 : atoll(ip.c_str());
    for (int k = 0; k < decimals; ++k) v = v * 10 + (fp[k] - '0');
    return v;
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 1;
    vector<long long> w(n);
    for (auto& v : w) v = read_fixed(0);
    vector<vector<long long>> p(n, vector<long long>(m));
    vector<long long> t(m);
    for (int j = 0; j < m; ++j) {
        for (int i = 0; i < n; ++i) p[i][j] = read_fixed(1);
        t[j] = read_fixed(2);
    }
    // rows: n cheese rows, then -x_j <= 0
    vector<vector<Q>> R;
    vector<Q> rhs;
    for (int i = 0; i < n; ++i) { vector<Q> row; for (int j = 0; j < m; ++j) row.push_back(Q(p[i][j])); R.push_back(row); rhs.push_back(Q(1000 * w[i])); }
    for (int j = 0; j < m; ++j) { vector<Q> row(m, Q(0)); row[j] = Q(-1); R.push_back(row); rhs.push_back(Q(0)); }
    int rows = (int)R.size();
    Q best(0);
    vector<int> pick(rows, 0);
    fill(pick.end() - m, pick.end(), 1);
    do {
        vector<vector<Q>> M;
        for (int i = 0; i < rows; ++i) if (pick[i]) { vector<Q> row = R[i]; row.push_back(rhs[i]); M.push_back(row); }
        bool singular = false;
        for (int col = 0; col < m && !singular; ++col) {
            int piv = -1;
            for (int i = col; i < m; ++i) if (!M[i][col].zero()) { piv = i; break; }
            if (piv == -1) { singular = true; break; }
            swap(M[col], M[piv]);
            for (int i = 0; i < m; ++i)
                if (i != col && !M[i][col].zero()) {
                    Q f = M[i][col] / M[col][col];
                    for (int k = col; k <= m; ++k) M[i][k] = M[i][k] - f * M[col][k];
                }
        }
        if (singular) continue;
        vector<Q> x(m);
        for (int j = 0; j < m; ++j) x[j] = M[j][m] / M[j][j];
        bool ok = true;
        for (int i = 0; i < rows && ok; ++i) {
            Q s(0);
            for (int j = 0; j < m; ++j) s = s + R[i][j] * x[j];
            if (rhs[i] < s) ok = false;
        }
        if (!ok) continue;
        Q v(0);
        for (int j = 0; j < m; ++j) v = v + Q(t[j]) * x[j];
        if (best < v) best = v;
    } while (next_permutation(pick.begin(), pick.end()));
    printf("%.6Lf\n", (long double)best.p / (long double)best.q / 100);
}
