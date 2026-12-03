// Test generator for CSES 1684 Giant Pizza (1 <= n, m <= 10^5; n family members, m toppings; wishes "+ x" / "- x").
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, then n lines "s1 x1 s2 x2".
//   small  n <= 8 members, m <= 6 toppings, random wishes (both verdicts occur); small enough for the brute force
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 10^5; shape by seed % 4: 0 random wishes, 1 wishes planted on a hidden pizza (satisfiable),
//          2 one implication chain through all toppings (deep DFS, satisfiable), 3 the planted pizza plus a long
//          chain that forces a topping both ways (IMPOSSIBLE)
// Edge cases:
//   1. n = m = 1, "+ 1 - 1": one member, both wishes about the same topping (always satisfied)
//   2. the CSES sample
//   3. "+ 1 + 1" and "- 1 - 1": topping 1 forced both ways (IMPOSSIBLE)
//   4. "- 1 - 1" forces topping 1 out, then "+ 1 + 2" forces topping 2 in
//   5. all four clauses on toppings 1 and 2 (IMPOSSIBLE, the smallest two-variable contradiction)
//   6. m = 5 but only topping 3 is mentioned: the others may be anything
//   7. a contradiction spread over 4 toppings: 1 -> 2 -> 3 -> not 1 and not 1 -> 4 -> 1 (IMPOSSIBLE)
//   8. 1 -> 2 -> 3 -> not 1 alone: topping 1 must be out (a literal that reaches its negation, satisfiable)
//   9. the same member twice and duplicate wishes ("+ 2 + 2" twice, "- 1 + 2" twice)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct W { bool g1; int x1; bool g2; int x2; };  // g = true for "+"

void print(int m, const vector<W> &w) {
    cout << w.size() << ' ' << m << '\n';
    for (auto &c : w) cout << (c.g1 ? '+' : '-') << ' ' << c.x1 << ' ' << (c.g2 ? '+' : '-') << ' ' << c.x2 << '\n';
}
// "a -> b" for literals given as (topping, included): the clause (not a) or b
W imply(int a, bool ga, int b, bool gb) { return {!ga, a, gb, b}; }

bool edge(int c) {
    switch (c) {
        case 1: print(1, {{true, 1, false, 1}}); return true;
        case 2: print(5, {{true, 1, true, 2}, {false, 1, true, 3}, {true, 4, false, 2}}); return true;
        case 3: print(1, {{true, 1, true, 1}, {false, 1, false, 1}}); return true;
        case 4: print(2, {{false, 1, false, 1}, {true, 1, true, 2}}); return true;
        case 5: print(2, {{true, 1, true, 2}, {false, 1, true, 2}, {true, 1, false, 2}, {false, 1, false, 2}}); return true;
        case 6: print(5, {{true, 3, true, 3}}); return true;
        case 7: print(4, {imply(1, true, 2, true), imply(2, true, 3, true), imply(3, true, 1, false), imply(1, false, 4, true), imply(4, true, 1, true)}); return true;
        case 8: print(3, {imply(1, true, 2, true), imply(2, true, 3, true), imply(3, true, 1, false)}); return true;
        case 9: print(2, {{true, 2, true, 2}, {true, 2, true, 2}, {false, 1, true, 2}, {false, 1, true, 2}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 100000, m = 100000, shape = seed % 4;
        vector<W> w;
        vector<bool> hidden(m + 1);
        for (int t = 1; t <= m; ++t) hidden[t] = rnd(0, 1);
        vector<int> perm(m);
        iota(perm.begin(), perm.end(), 1);
        shuffle(perm.begin(), perm.end(), rng);
        if (shape == 2 || shape == 3) {
            // chain over a shuffled order: perm[0] -> perm[1] -> ... (literals chosen true on the hidden pizza)
            for (int i = 0; i + 1 < m && (int)w.size() < n - 2; ++i)
                w.push_back(imply(perm[i], hidden[perm[i]], perm[i + 1], hidden[perm[i + 1]]));
            if (shape == 3) {
                // close it into a contradiction: the last literal implies the negation of the first, and back
                int a = perm[0], z = perm[m - 2];
                w.push_back(imply(z, hidden[z], a, !hidden[a]));
                w.push_back(imply(a, !hidden[a], a, hidden[a]));
            }
        }
        while ((int)w.size() < n) {
            W c{(bool)rnd(0, 1), (int)rnd(1, m), (bool)rnd(0, 1), (int)rnd(1, m)};
            if (shape != 0 && hidden[c.x1] != c.g1 && hidden[c.x2] != c.g2) c.g1 = !c.g1;  // plant: wish 1 holds
            w.push_back(c);
        }
        if (shape != 2) shuffle(w.begin(), w.end(), rng);
        print(m, w);
        return 0;
    }
    int m = rnd(1, 6), n = rnd(1, 8);
    vector<W> w;
    for (int i = 0; i < n; ++i) w.push_back({(bool)rnd(0, 1), (int)rnd(1, m), (bool)rnd(0, 1), (int)rnd(1, m)});
    print(m, w);
    return 0;
}
