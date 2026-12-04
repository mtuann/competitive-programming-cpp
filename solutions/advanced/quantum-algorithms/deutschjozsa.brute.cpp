// Brute force for the Deutsch-Jozsa Oracle Benchmark: simulates the whole circuit on the 2^n amplitudes
// (H on every qubit, phase oracle, H on every qubit), the functions of templates/advanced/deutsch-jozsa-simulator.cpp,
// and answers CONSTANT when |0...0> is measured with probability > 1/2 (it is 1 or 0 under the promise).
// Also checks the promise and the norm, and exits 1 if either fails.
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

void hadamard_all(vector<double>& amp) {
    const size_t N = amp.size();
    const double r = 1.0 / sqrt(2.0);
    for (size_t len = 1; len < N; len <<= 1)
        for (size_t i = 0; i < N; i += 2 * len)
            for (size_t j = i; j < i + len; ++j) {
                double a = amp[j], b = amp[j + len];
                amp[j] = (a + b) * r;
                amp[j + len] = (a - b) * r;
            }
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    const size_t N = size_t(1) << n;
    vector<int> f(N);
    size_t ones = 0;
    for (auto& v : f) {
        if (scanf("%d", &v) != 1 || (v != 0 && v != 1)) return 1;
        ones += v;
    }
    if (ones != 0 && ones != N && 2 * ones != N) return 1;  // promise broken
    vector<double> amp(N, 0.0);
    amp[0] = 1.0;
    hadamard_all(amp);
    for (size_t x = 0; x < N; ++x)
        if (f[x]) amp[x] = -amp[x];
    hadamard_all(amp);
    double norm = 0;
    for (double a : amp) norm += a * a;
    if (fabs(norm - 1.0) > 1e-9) return 1;
    puts(amp[0] * amp[0] > 0.5 ? "CONSTANT" : "BALANCED");
    return 0;
}
