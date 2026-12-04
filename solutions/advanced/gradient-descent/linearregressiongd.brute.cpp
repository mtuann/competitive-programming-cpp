// Brute force for the Linear Regression Gradient Descent Benchmark: the batch update is the affine map
// theta -> (I - alpha A) theta + alpha c with A = (1/n) [[sum x^2, sum x], [sum x, n]] and c = (1/n) [sum xy, sum y],
// so theta_T is the T-th power of a 3 x 3 matrix (homogeneous coordinates) applied to (0, 0, 1). Computed by
// repeated squaring in long double: a different computation of the same numbers.
#include <cstdio>
#include <vector>
using namespace std;
typedef long double LD;
typedef vector<vector<LD>> M;

M mul(const M& a, const M& b) {
    M c(3, vector<LD>(3, 0));
    for (int i = 0; i < 3; ++i)
        for (int k = 0; k < 3; ++k)
            for (int j = 0; j < 3; ++j) c[i][j] += a[i][k] * b[k][j];
    return c;
}

int main() {
    int n, T;
    LD alpha;
    if (scanf("%d %Lf %d", &n, &alpha, &T) != 3) return 0;
    LD sx = 0, sxx = 0, sy = 0, sxy = 0;
    for (int i = 0; i < n; ++i) {
        LD x, y;
        scanf("%Lf %Lf", &x, &y);
        sx += x, sxx += x * x, sy += y, sxy += x * y;
    }
    LD a11 = sxx / n, a12 = sx / n, a22 = 1, c1 = sxy / n, c2 = sy / n;
    M step = {{1 - alpha * a11, -alpha * a12, alpha * c1}, {-alpha * a12, 1 - alpha * a22, alpha * c2}, {0, 0, 1}};
    M r = {{1, 0, 0}, {0, 1, 0}, {0, 0, 1}};
    for (int e = T; e > 0; e >>= 1, step = mul(step, step))
        if (e & 1) r = mul(r, step);
    printf("%.10Lf %.10Lf\n", r[0][2], r[1][2]);
    return 0;
}
