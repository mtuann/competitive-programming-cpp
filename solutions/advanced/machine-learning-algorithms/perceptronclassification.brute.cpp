// Brute force for the Perceptron Classification Benchmark: the same rule written as one cyclic scan. The index
// runs 0, 1, ..., n - 1, 0, 1, ... and training stops after n consecutive examples without a mistake. After the
// last update the next n examples are all correct, so this is the model a pass-based loop ends with, and the
// update counts agree. Also checks the input contract: some integer (u, c) with |u_j|, |c| <= 3 and
// y (u . x + c) >= 1 for all examples (exhaustive search over 7^(d+1) vectors); exits 1 if there is none.
#include <cstdio>
#include <vector>
using namespace std;
using ll = long long;

int main() {
    int n, d, q;
    if (scanf("%d %d %d", &n, &d, &q) != 3) return 0;
    vector<vector<ll>> x(n, vector<ll>(d + 1, 1));  // x[i][d] = 1: the bias as one more coordinate
    vector<ll> y(n);
    for (int i = 0; i < n; ++i) {
        scanf("%lld", &y[i]);
        for (int j = 0; j < d; ++j) scanf("%lld", &x[i][j]);
    }
    bool ok = false;
    vector<int> u(d + 1, -3);
    for (;;) {
        bool sep = true;
        for (int i = 0; i < n && sep; ++i) {
            ll s = 0;
            for (int j = 0; j <= d; ++j) s += u[j] * x[i][j];
            sep = y[i] * s >= 1;
        }
        if (sep) { ok = true; break; }
        int j = 0;
        while (j <= d && u[j] == 3) u[j++] = -3;
        if (j > d) break;
        ++u[j];
    }
    if (!ok) return 1;
    vector<ll> w(d + 1, 0);
    ll updates = 0;
    for (int i = 0, streak = 0; streak < n; i = (i + 1) % n) {
        ll s = 0;
        for (int j = 0; j <= d; ++j) s += w[j] * x[i][j];
        if (y[i] * s > 0) {
            ++streak;
        } else {
            for (int j = 0; j <= d; ++j) w[j] += y[i] * x[i][j];
            ++updates, streak = 0;
        }
    }
    printf("%lld\n", updates);
    while (q--) {
        ll s = w[d];
        for (int j = 0; j < d; ++j) {
            ll v;
            scanf("%lld", &v);
            s += w[j] * v;
        }
        printf("%d\n", s >= 0 ? 1 : -1);
    }
    return 0;
}
