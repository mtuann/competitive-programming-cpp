// Brute force for Kth term of Linearly Recurrent Sequence: the plain DP a_i = sum c_j a_{i-j} when
// d * k is small, otherwise the d x d companion matrix to the power k - d + 1 (only used for d <= 40).
#include <iostream>
#include <vector>
using namespace std;

static constexpr long long MOD = 998244353;
using Mat = vector<vector<long long>>;

static Mat mul(const Mat& X, const Mat& Y) {
    int d = static_cast<int>(X.size());
    Mat Z(d, vector<long long>(d, 0));
    for (int i = 0; i < d; ++i)
        for (int t = 0; t < d; ++t)
            if (X[i][t])
                for (int j = 0; j < d; ++j) Z[i][j] = (Z[i][j] + X[i][t] * Y[t][j]) % MOD;
    return Z;
}

int main() {
    long long d, k;
    cin >> d >> k;
    vector<long long> a(d), c(d + 1, 0);
    for (long long& x : a) cin >> x;
    for (int j = 1; j <= d; ++j) cin >> c[j];
    if (k < d) { cout << a[k] << '\n'; return 0; }
    if (d * k <= 50000000LL) {
        for (long long i = d; i <= k; ++i) {
            long long s = 0;
            for (int j = 1; j <= d; ++j) s = (s + c[j] * a[i - j]) % MOD;
            a.push_back(s);
        }
        cout << a[k] << '\n';
        return 0;
    }
    Mat T(d, vector<long long>(d, 0)), R(d, vector<long long>(d, 0));
    for (int j = 0; j < d; ++j) T[0][j] = c[j + 1];
    for (int i = 1; i < d; ++i) T[i][i - 1] = 1;
    for (int i = 0; i < d; ++i) R[i][i] = 1;
    for (long long e = k - d + 1; e > 0; e >>= 1, T = mul(T, T))
        if (e & 1) R = mul(R, T);
    long long s = 0;  // row 0 of T^(k-d+1) times (a_{d-1}, ..., a_0)
    for (int j = 0; j < d; ++j) s = (s + R[0][j] * a[d - 1 - j]) % MOD;
    cout << s << '\n';
    return 0;
}
