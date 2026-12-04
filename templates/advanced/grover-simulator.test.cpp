// Stress test for grover-simulator.cpp:
//  1. grover_state equals a dense simulation (the oracle and D = 2|s><s| - I as N x N matrices) for n <= 6,
//     random marked sets, k <= 6; the norm stays 1;
//  2. the simulated success probability equals the closed form sin^2((2k + 1) theta) for n <= 12, every M
//     (including M = 0 and M = N), k up to 3 k_opt + 3;
//  3. at k_opt = floor(pi / (4 theta)) the success probability is at least 1 - M/N (the page's Theorem), and
//     k_opt is within 1 of (pi / 4) sqrt(N / M) - 1/2;
//  4. the numbers printed on the page: N = 8, M = 1 gives 1/8, 25/32, 121/128, 169/512; N = 4, M = 1 succeeds with
//     certainty after one iteration; N = 2^20, M = 1 gives k_opt = 804.
#define main template_demo_main
#include "grover-simulator.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

mt19937_64 trng(20261203);
bool near(double a, double b, double eps = 1e-9) { return fabs(a - b) <= eps; }

vector<double> dense(const vector<char>& marked, int k) {
    const int N = (int)marked.size();
    vector<vector<double>> D(N, vector<double>(N, 2.0 / N));
    for (int i = 0; i < N; ++i) D[i][i] -= 1.0;
    vector<double> v(N, 1.0 / sqrt((double)N));
    for (int it = 0; it < k; ++it) {
        for (int x = 0; x < N; ++x)
            if (marked[x]) v[x] = -v[x];
        vector<double> w(N, 0.0);
        for (int i = 0; i < N; ++i)
            for (int j = 0; j < N; ++j) w[i] += D[i][j] * v[j];
        v = w;
    }
    return v;
}

vector<char> random_marked(int N, int M) {
    vector<char> m(N, 0);
    fill(m.begin(), m.begin() + M, 1);
    shuffle(m.begin(), m.end(), trng);
    return m;
}

int main() {
    for (int n = 1; n <= 6; ++n)
        for (int rep = 0; rep < 20; ++rep) {
            const int N = 1 << n, M = (int)(trng() % (N + 1));
            vector<char> mk = random_marked(N, M);
            for (int k = 0; k <= 6; ++k) {
                vector<double> a = grover_state(mk, k), b = dense(mk, k);
                double norm = 0;
                for (int x = 0; x < N; ++x) assert(near(a[x], b[x], 1e-9)), norm += a[x] * a[x];
                assert(near(norm, 1.0, 1e-9));
            }
        }
    for (int n = 1; n <= 12; ++n) {
        const long long N = 1LL << n;
        vector<long long> Ms = {0, 1, 2, N / 4, N / 2, N - 1, N};
        for (int rep = 0; rep < 4; ++rep) Ms.push_back((long long)(trng() % (N + 1)));
        for (long long M : Ms) {
            vector<char> mk = random_marked((int)N, (int)M);
            const long long ko = grover_optimal_iterations(N, M);
            for (long long k = 0; k <= 3 * ko + 3; ++k)
                assert(near(success_probability(grover_state(mk, k), mk), grover_closed_form(N, M, k), 1e-9));
            if (M > 0) {
                assert(success_probability(grover_state(mk, ko), mk) >= 1.0 - (double)M / N - 1e-9);
                assert(fabs((double)ko - (PI / 4 * sqrt((double)N / M) - 0.5)) <= 1.0);
            } else {
                assert(ko == 0);
            }
        }
    }
    vector<char> m8(8, 0);
    m8[5] = 1;
    const double want[] = {1.0 / 8, 25.0 / 32, 121.0 / 128, 169.0 / 512};
    for (int k = 0; k < 4; ++k) assert(near(success_probability(grover_state(m8, k), m8), want[k]));
    assert(grover_optimal_iterations(8, 1) == 2);
    vector<char> m4(4, 0);
    m4[2] = 1;
    assert(grover_optimal_iterations(4, 1) == 1 && near(success_probability(grover_state(m4, 1), m4), 1.0));
    assert(grover_optimal_iterations(1LL << 20, 1) == 804);
    for (int n = 1; n <= 20; ++n) assert(grover_optimal_iterations(1LL << n, 1LL << (n - 1)) == 1);  // M = N/2
    assert(grover_closed_form(1LL << 20, 1, 804) > 0.999999);
    puts("grover-simulator: all tests passed");
    return 0;
}
