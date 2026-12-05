// Template: pairwise incomparable codes (Sperner's theorem): k-of-K codewords, colex rank / unrank
// Signal: one side must send a single number h so that the other side can test "is my item the marked one?";
//         or "no codeword may contain another"; or the largest family of subsets with no set inside another.
// Assumes: items numbered 1..N (as in CEOI 2014 Question); codewords are bitmasks over positions 1..K stored in
//          bits 0..K-1; K <= 62; colex rank (= the order of the masks as numbers) is 0-based.
// Exposes: int code_length(N);                    // least K with C(K, floor(K/2)) >= N
//          long long unrank_colex(r, k);           // r-th k-subset in colex order, as a mask
//          long long rank_colex(mask);             // its inverse
//          SpernerCode sc(N); sc.code(i); sc.shout(x, y); sc.answer(q, h);
// Complexity: O(K) per rank / unrank with the binomial table; SpernerCode precomputes nothing else.
// Main trap: codes of DIFFERENT sizes can contain each other (code 1 = {1} sits inside every code with position 1);
//            all codewords must have the same size, and that size must be floor(K/2) for the shortest K.
// Demo input: none. Demo output: K for N = 920 (12), the codes of items 1..3, and a shout/answer round.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/communication-tasks/

#include <iostream>
#include <vector>

using namespace std;

const int MAXK = 62;
long long C[MAXK + 1][MAXK + 1];  // C[n][r], exact for n <= 62

void build_binomials() {
    for (int n = 0; n <= MAXK; ++n) {
        C[n][0] = 1;
        for (int r = 1; r <= n; ++r) C[n][r] = C[n - 1][r - 1] + (r < n ? C[n - 1][r] : 0);
    }
}

int code_length(long long N) {  // least K with C(K, K/2) >= N; Sperner: no shorter K works
    int K = 0;
    while (C[K][K / 2] < N) ++K;
    return K;
}

// Combinatorial number system: mask {c_k > ... > c_1} (0-based bits) has rank C(c_k, k) + ... + C(c_1, 1).
long long unrank_colex(long long r, int k) {  // 0 <= r < C(K, k) for the K in use
    long long mask = 0;
    for (int i = k; i >= 1; --i) {
        int c = i - 1;                            // C(i - 1, i) = 0 <= r always holds
        while (c + 1 <= MAXK && C[c + 1][i] <= r) ++c;
        mask |= 1LL << c;
        r -= C[c][i];
    }
    return mask;
}

long long rank_colex(long long mask) {
    long long r = 0;
    int i = 0;
    for (int c = 0; c < MAXK; ++c)
        if (mask >> c & 1) r += C[c][++i];
    return r;
}

struct SpernerCode {
    int K, k;
    explicit SpernerCode(long long N) : K(code_length(N)), k(code_length(N) / 2) {}
    long long code(long long i) const { return unrank_colex(i - 1, k); }  // item i in 1..N
    int shout(long long x, long long y) const {        // x: answer yes, y: answer no; returns h in 1..K
        long long d = code(x) & ~code(y);              // never empty: equal-size distinct sets
        return __builtin_ctzll(d) + 1;
    }
    bool answer(long long q, int h) const { return code(q) >> (h - 1) & 1; }  // true = "yes"
};

int main() {
    build_binomials();
    SpernerCode sc(920);
    cout << "K = " << sc.K << ", codeword size " << sc.k << '\n';  // 12, 6: C(12, 6) = 924 >= 920 > C(11, 5) = 462
    for (int i = 1; i <= 3; ++i) {
        long long m = sc.code(i);
        cout << "item " << i << ":";
        for (int b = 0; b < sc.K; ++b)
            if (m >> b & 1) cout << ' ' << b + 1;
        cout << '\n';
    }
    int h = sc.shout(5, 2);
    cout << "x = 5, y = 2: shout " << h << "; q = 5 -> " << (sc.answer(5, h) ? "yes" : "no") << ", q = 2 -> "
         << (sc.answer(2, h) ? "yes" : "no") << '\n';
    return 0;
}
