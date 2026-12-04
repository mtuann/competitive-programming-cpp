// Template: the perceptron (Rosenblatt) for binary classification with a linear separator w . x + b.
// Signal: labeled points y = +1 / -1 that some hyperplane separates; "train until a pass makes no mistake";
//         a benchmark that fixes the example order and asks for the model or the number of updates.
// Assumes: integer features (long long), 0-based examples and coordinates, labels exactly +1 or -1; the examples
//          are visited in input order, pass after pass. A mistake is y * (w . x + b) <= 0 (a point ON the line
//          counts as a mistake), and the update is w += y x, b += y.
// Exposes: Perceptron{w, b, updates, passes}; score(x) = w . x + b; predict(x) = +1 if score >= 0 else -1;
//          train_perceptron(xs, ys, model, max_updates) -> true when a full pass made no mistake.
// Guarantees (Novikoff 1962, proved on the page): if some (u, c) with |(u, c)| = 1 has y (u . x + c) >= gamma > 0
//          for every example and every |(x, 1)| <= R, then updates <= (R / gamma)^2, whatever the order.
//          With integers: if y (u . x + c) >= 1 for an integer (u, c), then updates <= |(u, c)|^2 * R^2.
// Complexity: O((updates + 1) * n * d) time (each pass with a mistake has at least one update), O(d) memory.
// Main trap: on data that is NOT separable it never stops (cap max_updates); forgetting b (or the "+1"
//            coordinate in R) breaks the bound; "<" instead of "<=" never moves away from w = 0, b = 0.
// Demo input: n d q, n lines "y x_1 .. x_d", q lines "x_1 .. x_d". Demo output: the number of updates, then
//             one prediction per query (+1 / -1); "NOT SEPARATED" if max_updates is reached.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/machine-learning-algorithms/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/machine-learning-algorithms/perceptronclassification/

#include <cstdio>
#include <vector>

using namespace std;

using ll = long long;

struct Perceptron {
    vector<ll> w;
    ll b = 0;
    ll updates = 0;
    int passes = 0;
    explicit Perceptron(int d) : w(d, 0) {}
    ll score(const vector<ll>& x) const {
        ll s = b;
        for (size_t j = 0; j < w.size(); ++j) s += w[j] * x[j];
        return s;
    }
    int predict(const vector<ll>& x) const { return score(x) >= 0 ? 1 : -1; }
};

// Passes over the examples in order; stops after the first pass without a mistake (returns true), or when
// max_updates updates were made and another mistake is found (returns false).
bool train_perceptron(const vector<vector<ll>>& xs, const vector<int>& ys, Perceptron& m, ll max_updates) {
    for (;;) {
        bool clean = true;
        ++m.passes;
        for (size_t i = 0; i < xs.size(); ++i) {
            if (ys[i] * m.score(xs[i]) > 0) continue;
            if (m.updates == max_updates) return false;
            for (size_t j = 0; j < m.w.size(); ++j) m.w[j] += ys[i] * xs[i][j];
            m.b += ys[i];
            ++m.updates;
            clean = false;
        }
        if (clean) return true;
    }
}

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
    if (!train_perceptron(xs, ys, m, 10000000)) {
        puts("NOT SEPARATED");
        return 0;
    }
    printf("%lld\n", m.updates);
    vector<ll> x(d);
    while (q--) {
        for (ll& v : x) scanf("%lld", &v);
        printf("%d\n", m.predict(x));
    }
    return 0;
}
