// Template: CYK parsing, interval DP over a context-free grammar in Chomsky normal form (CNF).
// Signal: "can the string be produced (or reduced to one symbol) by rules A -> B C and A -> c"; for every
//   substring, which symbols can it become? n up to a few hundred, a few dozen rules.
// State: can[l][r] = bitmask of the nonterminals that derive s[l..r]; bit A set <=> A =>* s_l ... s_r.
// Recurrence: A in can[l][r] <=> some rule A -> B C and split l <= k < r with B in can[l][k], C in can[k + 1][r];
//   length 1: A in can[i][i] <=> rule A -> s_i.
// Assumes: nonterminals 0 .. k - 1 with k <= 64, start symbol 0; the letters are s_1 .. s_n (s_i = s[i - 1] of the
//   std::string); intervals [l, r] are closed, 1 <= l <= r <= n; the empty string is accepted iff g.accepts_empty.
// Exposes: Cnf (the grammar), cyk_table(g, s) -> can, cyk_accepts(g, s).
// Complexity: O(n^3 * |pair rules| / 6) time ((n^3 - n) / 6 splits), O(n^2) memory (one 64-bit mask per cell).
// Main trap: filling can[l][r] before the shorter intervals it reads (loop by length); a grammar not in CNF
//   (rules A -> B, A -> B C D, A -> epsilon) must be converted first, or those rules are silently ignored.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/interval-dp/

#include <array>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

using u64 = unsigned long long;

struct Cnf {
    int k = 1;                            // nonterminals 0 .. k - 1, start symbol 0
    vector<array<int, 3>> pairs;          // {A, B, C}: A -> B C
    vector<pair<int, char>> letters;      // {A, c}:    A -> c
    bool accepts_empty = false;           // S -> epsilon (S must then not appear on a right-hand side)
};

// can[l][r] for 1 <= l <= r <= n; cells with l > r stay 0.
vector<vector<u64>> cyk_table(const Cnf &g, const string &s) {
    int n = static_cast<int>(s.size());
    vector<vector<u64>> can(n + 2, vector<u64>(n + 2, 0));
    for (int i = 1; i <= n; ++i)
        for (auto [A, c] : g.letters)
            if (s[i - 1] == c) can[i][i] |= 1ULL << A;
    for (int len = 2; len <= n; ++len)
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            u64 cell = 0;
            for (int k = l; k < r; ++k) {
                u64 left = can[l][k], right = can[k + 1][r];
                if (!left || !right) continue;
                for (auto [A, B, C] : g.pairs)
                    if (((left >> B) & 1) && ((right >> C) & 1)) cell |= 1ULL << A;
            }
            can[l][r] = cell;
        }
    return can;
}

bool cyk_accepts(const Cnf &g, const string &s) {
    if (s.empty()) return g.accepts_empty;
    int n = static_cast<int>(s.size());
    return cyk_table(g, s)[1][n] & 1ULL;
}

int main() {
    // a^m b^m (m >= 1): S -> A T | A B, T -> S B, A -> a, B -> b. Symbols S = 0, A = 1, B = 2, T = 3.
    Cnf g;
    g.k = 4;
    g.pairs = {{0, 1, 3}, {0, 1, 2}, {3, 0, 2}};
    g.letters = {{1, 'a'}, {2, 'b'}};
    for (string s : {"aabb", "abab", "ab", "aab"}) cout << s << ' ' << (cyk_accepts(g, s) ? "yes" : "no") << '\n';
    // aabb yes, abab no, ab yes, aab no
    return 0;
}
