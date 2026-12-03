// Template: SOS DP (sum over subsets): zeta and Mobius transforms over subsets and supersets
// Signal: every mask of a dense bit universe needs an aggregate over all its submasks (or all its
//         supersets), or one witness among them; "x & y == 0" becomes "y is a submask of full ^ x".
// Assumes: f is a 0-based vector of length exactly 1 << bits (bits <= 30); index = mask, bit 0 is the
//          least significant; the transforms work in place. T is any type with += and -= (long long,
//          or a modular type: Mobius subtracts, so reduce or add MOD after it).
// Exposes: subset_zeta_transform(f, bits):    f[m] <- sum of f[s] over s submask of m
//          subset_mobius_transform(f, bits):  the inverse (inclusion-exclusion over submasks)
//          superset_zeta_transform(f, bits):  f[m] <- sum of f[s] over s superset of m
//          superset_mobius_transform(f, bits): its inverse
//          propagate_any_subset(witness, bits): witness[m] <- some witness[s] != -1 with s submask
//          of m, or -1 (same sweep, "copy if missing" instead of +)
// Complexity: O(bits * 2^bits) time per transform, no extra memory.
// Main trap: subset and superset directions mixed, or the loops swapped (mask outside, bit inside):
//            the bit loop must be the outer one.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/sos-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/sos-dp/compatiblenumbers/

#include <cassert>
#include <iostream>
#include <vector>

using namespace std;

template <class T>
void subset_zeta_transform(vector<T>& f, int bits) {
    assert(static_cast<int>(f.size()) == (1 << bits));
    for (int bit = 0; bit < bits; ++bit) {
        for (int mask = 0; mask < (1 << bits); ++mask) {
            if (mask & (1 << bit)) {
                f[mask] += f[mask ^ (1 << bit)];
            }
        }
    }
}

template <class T>
void subset_mobius_transform(vector<T>& f, int bits) {
    assert(static_cast<int>(f.size()) == (1 << bits));
    for (int bit = 0; bit < bits; ++bit) {
        for (int mask = 0; mask < (1 << bits); ++mask) {
            if (mask & (1 << bit)) {
                f[mask] -= f[mask ^ (1 << bit)];
            }
        }
    }
}

template <class T>
void superset_zeta_transform(vector<T>& f, int bits) {
    assert(static_cast<int>(f.size()) == (1 << bits));
    for (int bit = 0; bit < bits; ++bit) {
        for (int mask = 0; mask < (1 << bits); ++mask) {
            if ((mask & (1 << bit)) == 0) {
                f[mask] += f[mask | (1 << bit)];
            }
        }
    }
}

template <class T>
void superset_mobius_transform(vector<T>& f, int bits) {
    assert(static_cast<int>(f.size()) == (1 << bits));
    for (int bit = 0; bit < bits; ++bit) {
        for (int mask = 0; mask < (1 << bits); ++mask) {
            if ((mask & (1 << bit)) == 0) {
                f[mask] -= f[mask | (1 << bit)];
            }
        }
    }
}

void propagate_any_subset(vector<int>& witness, int bits) {
    assert(static_cast<int>(witness.size()) == (1 << bits));
    for (int bit = 0; bit < bits; ++bit) {
        for (int mask = 0; mask < (1 << bits); ++mask) {
            if ((mask & (1 << bit)) && witness[mask] == -1) {
                witness[mask] = witness[mask ^ (1 << bit)];
            }
        }
    }
}

int main() {
    const int bits = 3;
    vector<long long> base = {3, 1, 4, 1, 5, 9, 2, 6};  // the worked example on the topic page

    auto sub = base;
    subset_zeta_transform(sub, bits);
    for (long long x : sub) cout << x << ' ';  // 3 4 7 9 8 18 14 31
    cout << '\n';

    auto sup = base;
    superset_zeta_transform(sup, bits);
    for (long long x : sup) cout << x << ' ';  // 31 17 13 7 22 15 8 6
    cout << '\n';

    subset_mobius_transform(sub, bits);  // back to base
    cout << (sub == base ? "inverse ok" : "inverse FAILED") << '\n';

    vector<int> witness(1 << bits, -1);
    witness[1] = 1;
    witness[2] = 2;
    propagate_any_subset(witness, bits);
    cout << witness[6] << ' ' << witness[5] << ' ' << witness[4] << '\n';  // 2 1 -1
    return 0;
}
