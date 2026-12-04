// Problem: Perceptron Classification Benchmark
// Judge: Repo benchmark
// Source URL: https://cs229.stanford.edu/notes2021fall/cs229-notes6.pdf
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/machine-learning-algorithms/perceptronclassification/
// Limits (fixed by the note): 1 <= n <= 500, 1 <= d <= 4, 1 <= q <= 1000, integer coordinates |x| <= 20, labels
// +1 / -1, and some integer (u, c) with |u_j|, |c| <= 3 has y (u . x + c) >= 1 for every training example.
// By Novikoff's theorem the number of updates is at most |(u, c)|^2 * max |(x, 1)|^2 <= 45 * 1601 = 72045.
// Output: the number of updates, then the prediction (+1 / -1, +1 when w . x + b = 0) for each query.

#include <cstdio>
#include <vector>

using namespace std;

using ll = long long;

struct Perceptron {
    vector<ll> w;
    ll b = 0;
    ll updates = 0;
    explicit Perceptron(int d) : w(d, 0) {}
    ll score(const vector<ll>& x) const {
        ll s = b;
        for (size_t j = 0; j < w.size(); ++j) s += w[j] * x[j];
        return s;
    }
};

int main() {
    int n, d, q;
    if (scanf("%d %d %d", &n, &d, &q) != 3) return 0;
    vector<vector<ll>> xs(n, vector<ll>(d));
    vector<int> ys(n);
    for (int i = 0; i < n; ++i) {
        scanf("%d", &ys[i]);
        for (ll& v : xs[i]) scanf("%lld", &v);
    }
    Perceptron m(d);
    for (bool clean = false; !clean;) {
        clean = true;
        for (int i = 0; i < n; ++i) {
            if (ys[i] * m.score(xs[i]) > 0) continue;
            for (int j = 0; j < d; ++j) m.w[j] += ys[i] * xs[i][j];
            m.b += ys[i];
            ++m.updates;
            clean = false;
        }
    }
    printf("%lld\n", m.updates);
    vector<ll> x(d);
    while (q--) {
        for (ll& v : x) scanf("%lld", &v);
        printf("%d\n", m.score(x) >= 0 ? 1 : -1);
    }
    return 0;
}
