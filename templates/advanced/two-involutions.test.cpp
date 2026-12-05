// Stress test: for random permutations (and all permutations of n <= 7) both parts of two_involutions are
// involutions and compose to a (s first, then t), and the two rounds of their disjoint swaps move old[a[i]] to
// position i. Then the Garden Decorations
// scheme: 6 one-way passes with xor_pass_output (memory only inside a pass) apply any permutation to any bits.
#define main template_demo_main
#include "two-involutions.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static void check_decomposition(const vector<int> &a) {
    int n = (int)a.size();
    auto [s, t] = two_involutions(a);
    assert(is_involution(s) && is_involution(t));
    for (int i = 0; i < n; ++i) assert(s[t[i]] == a[i]);
    // the swaps of each round are disjoint, and doing round s then round t on an array moves old[a[i]] to i
    vector<int> arr(n);
    iota(arr.begin(), arr.end(), 100);
    vector<int> old = arr;
    for (auto &inv : {s, t}) {
        vector<int> used(n, 0);
        for (auto [i, j] : involution_swaps(inv)) {
            assert(i < j && !used[i] && !used[j]);
            used[i] = used[j] = 1;
            swap(arr[i], arr[j]);
        }
    }
    for (int i = 0; i < n; ++i) assert(arr[i] == old[a[i]]);
}

// Garden Decorations: passes alternate forward / backward; inside a pass, only bits already passed are known.
static void check_passes(const vector<int> &a, const vector<int> &bits) {
    int n = (int)a.size();
    auto [s, t] = two_involutions(a);
    vector<int> b = bits;
    int w = 0;
    for (auto &inv : {s, t}) {
        vector<int> mate(n, -1);
        for (auto [i, j] : involution_swaps(inv)) mate[i] = j, mate[j] = i;
        for (int rep = 0; rep < 3; ++rep, ++w) {
            bool forward = w % 2 == 0;
            vector<int> written(n, -7);  // garbage for positions not yet passed: must never be read
            for (int k = 0; k < n; ++k) {
                int pos = forward ? k : n - 1 - k;
                int j = mate[pos];
                if (j >= 0 && (forward ? j < pos : j > pos)) assert(written[j] == 0 || written[j] == 1);
                written[pos] = xor_pass_output(pos, b[pos], mate, written, forward);
            }
            b = written;
        }
    }
    assert(w == 6);
    for (int i = 0; i < n; ++i) assert(b[i] == bits[a[i]]);
}

int main() {
    mt19937 rng(1698);
    // all permutations of n <= 7
    for (int n = 1; n <= 7; ++n) {
        vector<int> a(n);
        iota(a.begin(), a.end(), 0);
        do check_decomposition(a);
        while (next_permutation(a.begin(), a.end()));
    }
    // random large permutations, including single long cycles of both parities
    for (int round = 0; round < 300; ++round) {
        int n = 1 + (int)(rng() % 2000);
        vector<int> a(n);
        iota(a.begin(), a.end(), 0);
        if (round % 3 == 0) {
            for (int i = 0; i < n; ++i) a[i] = (i + 1) % n;  // one n-cycle
        } else {
            shuffle(a.begin(), a.end(), rng);
        }
        check_decomposition(a);
        vector<int> bits(n);
        for (int &x : bits) x = (int)(rng() & 1);
        check_passes(a, bits);
    }
    // Garden Decorations limits: every permutation of n <= 6 with every bit pattern
    for (int n = 2; n <= 6; ++n) {
        vector<int> a(n);
        iota(a.begin(), a.end(), 0);
        do
            for (int mask = 0; mask < (1 << n); ++mask) {
                vector<int> bits(n);
                for (int i = 0; i < n; ++i) bits[i] = mask >> i & 1;
                check_passes(a, bits);
            }
        while (next_permutation(a.begin(), a.end()));
    }
    puts("two-involutions: all checks passed");
    return 0;
}
