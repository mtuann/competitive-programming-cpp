// Brute force for the Grover Iteration Planner: keeps all 2^n amplitudes and applies the oracle and the
// diffusion literally, O(k 2^n), as grover_state of templates/advanced/grover-simulator.cpp. For k = -1 it finds
// k_opt = floor(pi / (4 theta)) without floor: the largest k with 4 k theta <= pi, by counting up in long double
// (M = N/2, where theta = pi/4 and 4 theta = pi exactly, is taken as 1). Exits 1 if the norm drifts.
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    long long n, M, k;
    if (scanf("%lld %lld %lld", &n, &M, &k) != 3) return 0;
    const size_t N = size_t(1) << n;
    vector<char> marked(N, 0);
    for (long long i = 0; i < M; ++i) {
        long long x;
        if (scanf("%lld", &x) != 1 || x < 0 || x >= (long long)N || marked[x]) return 1;
        marked[x] = 1;
    }
    if (k == -1) {
        k = 0;
        if (M > 0) {
            const long double PI = acosl(-1.0L), th = asinl(sqrtl((long double)M / (long double)N));
            if (2 * (size_t)M == N) k = 1;
            else
                while ((long double)(k + 1) * th * 4 <= PI) ++k;
        }
    }
    vector<double> amp(N, 1.0 / sqrt((double)N));
    for (long long it = 0; it < k; ++it) {
        double sum = 0;
        for (size_t x = 0; x < N; ++x) {
            if (marked[x]) amp[x] = -amp[x];
            sum += amp[x];
        }
        const double mean = sum / (double)N;
        for (size_t x = 0; x < N; ++x) amp[x] = 2 * mean - amp[x];
    }
    double p = 0, norm = 0;
    for (size_t x = 0; x < N; ++x) {
        norm += amp[x] * amp[x];
        if (marked[x]) p += amp[x] * amp[x];
    }
    if (fabs(norm - 1.0) > 1e-6) return 1;
    printf("%lld %.9f\n", k, p);
    return 0;
}
