// Template: classical state-vector simulation of the Deutsch-Jozsa and Bernstein-Vazirani circuits.
// Signal: "oracle f : {0,1}^n -> {0,1}", "promised constant or balanced", "one query", "f(x) = s . x mod 2,
//         find s"; a textbook or Q# exercise you want to check on a classical machine. No speedup here: the
//         simulation reads the whole truth table, 2^n values.
// Assumes: n qubits, basis states indexed by masks 0..2^n - 1 (bit q of the mask = qubit q); the oracle is given
//          as its truth table f[0..2^n - 1] with values 0 / 1 and used as the phase oracle |x> -> (-1)^f(x) |x>
//          (phase kickback from an ancilla in |->, which is left out). Every gate used here is real, so
//          amplitudes are doubles.
// Exposes: hadamard_all(amp)           applies H to every qubit (the Walsh-Hadamard butterfly), O(n 2^n);
//          phase_oracle(amp, f)        amp[x] *= (-1)^f(x);
//          deutsch_jozsa_prob_zero(f)  probability of measuring |0...0>: 1 if f is constant, 0 if balanced;
//          bernstein_vazirani(f)       the state after the circuit is exactly |s>; returns s;
//          classify_deutsch_jozsa(f)   "CONSTANT" or "BALANCED" (the promise must hold).
// Complexity: O(n 2^n) time and O(2^n) memory per simulated circuit (2^20 doubles = 8 MB at n = 20).
// Main trap: Deutsch-Jozsa answers a PROMISE problem: on an f that is neither constant nor balanced the
//            probability is strictly between 0 and 1 and the answer means nothing.
// Demo output: CONSTANT, BALANCED, and s = 5 for f(x) = popcount(x & 5) mod 2 on 3 qubits.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/quantum-algorithms/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/quantum-algorithms/deutschjozsa/

#include <cmath>
#include <cstdio>
#include <string>
#include <vector>

using namespace std;

// H on every qubit: for qubit q, the pair (x, x | 1 << q) with bit q clear maps to ((a + b), (a - b)) / sqrt 2.
void hadamard_all(vector<double>& amp) {
    const size_t N = amp.size();  // a power of two
    const double r = 1.0 / sqrt(2.0);
    for (size_t len = 1; len < N; len <<= 1)
        for (size_t i = 0; i < N; i += 2 * len)
            for (size_t j = i; j < i + len; ++j) {
                double a = amp[j], b = amp[j + len];
                amp[j] = (a + b) * r;
                amp[j + len] = (a - b) * r;
            }
}

void phase_oracle(vector<double>& amp, const vector<int>& f) {
    for (size_t x = 0; x < amp.size(); ++x)
        if (f[x]) amp[x] = -amp[x];
}

// H^n, phase oracle, H^n on |0...0>; the amplitude of |0...0> is (1 / 2^n) * sum_x (-1)^f(x).
vector<double> deutsch_jozsa_state(const vector<int>& f) {
    vector<double> amp(f.size(), 0.0);
    amp[0] = 1.0;
    hadamard_all(amp);
    phase_oracle(amp, f);
    hadamard_all(amp);
    return amp;
}

double deutsch_jozsa_prob_zero(const vector<int>& f) {
    const double a0 = deutsch_jozsa_state(f)[0];
    return a0 * a0;
}

string classify_deutsch_jozsa(const vector<int>& f) {
    return deutsch_jozsa_prob_zero(f) > 0.5 ? "CONSTANT" : "BALANCED";
}

// Same circuit; for f(x) = s . x mod 2 the final state is exactly |s>, so the most likely state is s.
size_t bernstein_vazirani(const vector<int>& f) {
    vector<double> amp = deutsch_jozsa_state(f);
    size_t best = 0;
    for (size_t x = 1; x < amp.size(); ++x)
        if (fabs(amp[x]) > fabs(amp[best])) best = x;
    return best;
}

int main() {
    vector<int> constant_oracle(8, 1), balanced_oracle = {0, 0, 0, 0, 1, 1, 1, 1}, dot5(8);
    for (int x = 0; x < 8; ++x) dot5[x] = __builtin_popcount(x & 5) % 2;
    printf("%s\n", classify_deutsch_jozsa(constant_oracle).c_str());  // CONSTANT
    printf("%s\n", classify_deutsch_jozsa(balanced_oracle).c_str());  // BALANCED
    printf("s = %zu\n", bernstein_vazirani(dot5));                     // s = 5
    return 0;
}
