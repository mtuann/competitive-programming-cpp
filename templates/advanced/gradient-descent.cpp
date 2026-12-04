// Template: gradient descent with a fixed step, and the Badoiu-Clarkson iteration (a subgradient method) for the
//           minimax point, the center of the smallest ball enclosing a point set.
// Signal: minimize a function of real variables with no closed form; the function is convex (a sum or a maximum
//         of convex pieces), and you can compute a gradient (smooth) or a direction of increase (the farthest
//         point, for a maximum of distances).
// Assumes: vectors are vector<double> of any dimension d >= 1, 0-based; gradient_descent needs a gradient oracle
//          grad(x) and a step eta > 0 (eta = 1/L for an L-smooth function); minimax_center needs n >= 1 points.
// Exposes: gradient_descent(grad, x0, eta, iters) -> x_iters;
//          minimax_center(pts, k) -> c_k (c_1 = pts[0], then c_{i+1} = c_i + (farthest - c_i) / (i + 1));
//          max_dist(pts, c) = the largest distance from c to a point.
// Guarantees (proved on the page, with their hypotheses): f convex and L-smooth, eta = 1/L:
//          f(x_k) - f* <= L |x_0 - x*|^2 / (2k); also mu-strongly convex: |x_k - x*|^2 <= (1 - mu/L)^k |x_0 - x*|^2;
//          minimax_center: |c_k - c*| <= r* / sqrt(k), so max_dist(pts, c_k) <= (1 + 1/sqrt(k)) r*.
// Complexity: gradient_descent O(iters * (cost of grad + d)) time, O(d) memory;
//             minimax_center O(k * n * d) time, O(d) memory.
// Main trap: a step eta > 2/L diverges even on a quadratic; minimax_center's error falls only like 1/sqrt(k)
//            (10^6 rounds for 10^-3 relative error), so it is a fast rough answer, not a 1e-6 one.
// Demo input: n d, then n points of d coordinates. Demo output: the center after 10^4 rounds and its radius.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/gradient-descent/

#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

using Vec = vector<double>;

// x_{k+1} = x_k - eta * grad(x_k), iters times. grad is any callable Vec -> Vec of the same size.
template <class Grad> Vec gradient_descent(Grad grad, Vec x, double eta, int iters) {
    for (int k = 0; k < iters; ++k) {
        Vec g = grad(x);
        for (size_t j = 0; j < x.size(); ++j) x[j] -= eta * g[j];
    }
    return x;
}

double dist(const Vec& a, const Vec& b) {
    double s = 0;
    for (size_t j = 0; j < a.size(); ++j) s += (a[j] - b[j]) * (a[j] - b[j]);
    return sqrt(s);
}

double max_dist(const vector<Vec>& pts, const Vec& c) {
    double r = 0;
    for (const Vec& p : pts) r = fmax(r, dist(p, c));
    return r;
}

// Badoiu-Clarkson: step 1/(i+1) toward the farthest point. The direction to the farthest point is (minus) a
// subgradient of f(c) = max_i |c - p_i|. Returns c_k, after k - 1 moves (k >= 1).
Vec minimax_center(const vector<Vec>& pts, int k) {
    Vec c = pts[0];
    for (int i = 1; i < k; ++i) {
        size_t far = 0;
        double best = -1;
        for (size_t q = 0; q < pts.size(); ++q) {
            double dq = dist(pts[q], c);
            if (dq > best) best = dq, far = q;
        }
        double t = 1.0 / (i + 1);
        for (size_t j = 0; j < c.size(); ++j) c[j] += t * (pts[far][j] - c[j]);
    }
    return c;
}

int main() {
    int n, d;
    if (scanf("%d %d", &n, &d) != 2 || n < 1 || d < 1) return 0;
    vector<Vec> pts(n, Vec(d));
    for (auto& p : pts)
        for (double& v : p) scanf("%lf", &v);
    Vec c = minimax_center(pts, 10000);
    for (double v : c) printf("%.6f ", v);
    printf("\n%.6f\n", max_dist(pts, c));
    return 0;
}
