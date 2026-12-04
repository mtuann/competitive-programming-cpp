// Template: classical state-vector simulation of Grover's search, with the exact closed form to check it.
// Signal: "Grover", "amplitude amplification", "unstructured search in O(sqrt N) queries", "how many
//         iterations?"; checking a Grover exercise on a classical machine (n <= 20 qubits: 2^20 amplitudes).
// Assumes: n qubits, N = 2^n basis states indexed 0..N-1, M marked states given as a 0/1 table; the oracle flips
//          the sign of marked states, the diffusion is D = 2|s><s| - I with |s> the uniform superposition, so one
//          iteration maps every amplitude a[x] to 2 * mean - a[x] after the flip. All amplitudes stay real.
// Exposes: grover_state(marked, k)          amplitudes after k iterations, starting from |s> = H^n |0>;
//          success_probability(amp, marked) the probability that a measurement gives a marked state;
//          grover_theta(N, M)               theta with sin(theta) = sqrt(M / N);
//          grover_closed_form(N, M, k)      sin^2((2k + 1) theta), the exact success probability;
//          grover_optimal_iterations(N, M)  floor(pi / (4 theta)); success >= 1 - M/N there (0 if M = 0;
//                                           M = N/2 is the one case where the double floor would be off by one).
// Complexity: O(k N) time and O(N) memory for the simulation; the closed form is O(1). The quantum algorithm
//             itself makes k oracle queries, k ~ (pi / 4) sqrt(N / M).
// Main trap: more iterations are NOT better: the state rotates by 2 theta per iteration and overshoots; at
//            N = 8, M = 1 the success probability is 0.945 after 2 iterations and 0.330 after 3.
// Demo output: N = 8, marked {5}: the success probability after k = 0..4 iterations, and k_opt = 2.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/quantum-algorithms/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/quantum-algorithms/groversearch/

#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

const double PI = acos(-1.0);

vector<double> grover_state(const vector<char>& marked, long long k) {
    const size_t N = marked.size();
    vector<double> amp(N, 1.0 / sqrt((double)N));  // H^n |0...0>
    for (long long it = 0; it < k; ++it) {
        double s0 = 0, s1 = 0, s2 = 0, s3 = 0;  // four partial sums: the loop is not one long dependency chain
        size_t x = 0;
        for (; x + 4 <= N; x += 4) {
            if (marked[x]) amp[x] = -amp[x];  // oracle: flip the sign of marked states
            if (marked[x + 1]) amp[x + 1] = -amp[x + 1];
            if (marked[x + 2]) amp[x + 2] = -amp[x + 2];
            if (marked[x + 3]) amp[x + 3] = -amp[x + 3];
            s0 += amp[x], s1 += amp[x + 1], s2 += amp[x + 2], s3 += amp[x + 3];
        }
        for (; x < N; ++x) {
            if (marked[x]) amp[x] = -amp[x];
            s0 += amp[x];
        }
        const double twice_mean = 2.0 * (s0 + s1 + s2 + s3) / (double)N;
        for (size_t y = 0; y < N; ++y) amp[y] = twice_mean - amp[y];  // diffusion: inversion about the mean
    }
    return amp;
}

double success_probability(const vector<double>& amp, const vector<char>& marked) {
    double p = 0;
    for (size_t x = 0; x < amp.size(); ++x)
        if (marked[x]) p += amp[x] * amp[x];
    return p;
}

double grover_theta(long long N, long long M) { return asin(sqrt((double)M / (double)N)); }

double grover_closed_form(long long N, long long M, long long k) {
    const double s = sin((double)(2 * k + 1) * grover_theta(N, M));
    return s * s;
}

long long grover_optimal_iterations(long long N, long long M) {
    if (M == 0) return 0;      // nothing to find; every k gives probability 0
    if (2 * M == N) return 1;  // theta = pi/4 exactly, but in doubles pi / (4 theta) = 0.99999999999999989
    return (long long)floor(PI / (4.0 * grover_theta(N, M)));
}

int main() {
    vector<char> marked(8, 0);
    marked[5] = 1;
    for (int k = 0; k <= 4; ++k)
        printf("k = %d: simulated %.4f, closed form %.4f\n", k, success_probability(grover_state(marked, k), marked),
               grover_closed_form(8, 1, k));  // 0.1250 0.7812 0.9453 0.3301 0.0122
    printf("k_opt = %lld\n", grover_optimal_iterations(8, 1));  // 2
    return 0;
}
