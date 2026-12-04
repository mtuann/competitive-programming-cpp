// Brute force for Lost In The Woods: no linear algebra. Push the probability distribution of the friend's
// position one minute at a time (the exit keeps the mass that reaches it) and add P(T > t) = mass not yet at
// the exit, since E[T] = sum over t >= 0 of P(T > t). Stops when less than 1e-13 of the mass is left; the
// worst graph with N = 20 (a lollipop) needs about 34 000 steps.
#include <iomanip>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    vector<double> p(n, 0.0);
    p[0] = 1.0;
    double expected = 0;
    for (long long t = 0; t < 100000000; ++t) {
        double alive = 1.0 - p[n - 1];
        if (alive < 1e-13) break;
        expected += alive;
        vector<double> q(n, 0.0);
        q[n - 1] = p[n - 1];
        for (int v = 0; v < n - 1; ++v)
            for (int w : adj[v]) q[w] += p[v] / adj[v].size();
        p = q;
    }
    cout << fixed << setprecision(6) << expected << '\n';
    return 0;
}
