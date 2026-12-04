// Stress test for deutsch-jozsa-simulator.cpp:
//  1. hadamard_all equals the definition H^n|x> = 2^(-n/2) sum_z (-1)^(x . z) |z> (random vectors, n <= 8), keeps
//     the norm, and applied twice is the identity;
//  2. Deutsch-Jozsa: probability of |0..0> is 1 for both constant functions and 0 for random balanced functions
//     (n = 1..12), and equals ((1 / 2^n) sum (-1)^f(x))^2 for arbitrary functions (the promise matters);
//  3. Bernstein-Vazirani returns s for every s, n = 1..10, and the final state is exactly |s>.
#define main template_demo_main
#include "deutsch-jozsa-simulator.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

mt19937_64 trng(20261203);

bool near(double a, double b, double eps = 1e-9) { return fabs(a - b) <= eps; }

int main() {
    for (int n = 1; n <= 8; ++n)
        for (int rep = 0; rep < 20; ++rep) {
            const size_t N = size_t(1) << n;
            vector<double> v(N);
            for (auto& x : v) x = (double)(trng() % 2001) / 1000.0 - 1.0;
            vector<double> h = v;
            hadamard_all(h);
            for (size_t z = 0; z < N; ++z) {
                double s = 0;
                for (size_t x = 0; x < N; ++x) s += (__builtin_popcountll(x & z) % 2 ? -1 : 1) * v[x];
                assert(near(h[z], s / sqrt((double)N)));
            }
            double n1 = 0, n2 = 0;
            for (size_t i = 0; i < N; ++i) n1 += v[i] * v[i], n2 += h[i] * h[i];
            assert(near(n1, n2, 1e-9));
            hadamard_all(h);
            for (size_t i = 0; i < N; ++i) assert(near(h[i], v[i]));
        }

    for (int n = 1; n <= 12; ++n) {
        const size_t N = size_t(1) << n;
        for (int c = 0; c <= 1; ++c) {
            assert(near(deutsch_jozsa_prob_zero(vector<int>(N, c)), 1.0));
            assert(classify_deutsch_jozsa(vector<int>(N, c)) == "CONSTANT");
        }
        for (int rep = 0; rep < 10; ++rep) {
            vector<int> f(N, 0);
            fill(f.begin(), f.begin() + N / 2, 1);
            shuffle(f.begin(), f.end(), trng);
            assert(near(deutsch_jozsa_prob_zero(f), 0.0));
            assert(classify_deutsch_jozsa(f) == "BALANCED");
            // an arbitrary function: the formula, strictly between 0 and 1 for most f
            vector<int> g(N);
            long long sum = 0;
            for (auto& x : g) x = (int)(trng() % 2), sum += x ? -1 : 1;
            double amp0 = (double)sum / (double)N;
            assert(near(deutsch_jozsa_prob_zero(g), amp0 * amp0));
        }
    }

    for (int n = 1; n <= 10; ++n) {
        const size_t N = size_t(1) << n;
        for (size_t s = 0; s < N; ++s) {
            vector<int> f(N);
            for (size_t x = 0; x < N; ++x) f[x] = __builtin_popcountll(x & s) % 2;
            assert(bernstein_vazirani(f) == s);
            vector<double> st = deutsch_jozsa_state(f);
            for (size_t x = 0; x < N; ++x) assert(near(fabs(st[x]), x == s ? 1.0 : 0.0));
        }
    }
    puts("deutsch-jozsa-simulator: all tests passed");
    return 0;
}
