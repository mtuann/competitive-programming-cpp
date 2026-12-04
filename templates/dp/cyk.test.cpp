// Stress test: cyk_table vs the language of each nonterminal built bottom-up as explicit string sets.
#define main template_demo_main
#include "cyk.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

// lang[A] = every string of length <= L that A derives, by a fixed point over the CNF rules.
vector<set<string>> languages(const Cnf &g, int L) {
    vector<set<string>> lang(g.k);
    for (auto [A, c] : g.letters) lang[A].insert(string(1, c));
    for (bool changed = true; changed;) {
        changed = false;
        for (auto [A, B, C] : g.pairs)
            for (const string &x : vector<string>(lang[B].begin(), lang[B].end()))
                for (const string &y : vector<string>(lang[C].begin(), lang[C].end()))
                    if (static_cast<int>(x.size() + y.size()) <= L && lang[A].insert(x + y).second) changed = true;
    }
    return lang;
}

int main() {
    // The page's worked example: a^m b^m.
    Cnf g;
    g.k = 4;
    g.pairs = {{0, 1, 3}, {0, 1, 2}, {3, 0, 2}};
    g.letters = {{1, 'a'}, {2, 'b'}};
    {
        auto can = cyk_table(g, "aabb");
        assert(can[1][1] == 2 && can[2][2] == 2 && can[3][3] == 4 && can[4][4] == 4);  // A A B B
        assert(can[1][2] == 0 && can[2][3] == 1 && can[3][4] == 0);                    // -, S, -
        assert(can[1][3] == 0 && can[2][4] == 8);                                      // -, T
        assert(can[1][4] == 1);                                                        // S
        int nonempty = 0;
        for (int l = 1; l <= 4; ++l)
            for (int r = l; r <= 4; ++r) nonempty += can[l][r] != 0;
        assert(nonempty == 7);
    }
    for (int m = 1; m <= 30; ++m) {
        assert(cyk_accepts(g, string(m, 'a') + string(m, 'b')));
        assert(!cyk_accepts(g, string(m, 'a') + string(m + 1, 'b')));
        assert(!cyk_accepts(g, string(m + 1, 'a') + string(m, 'b')));
    }
    assert(!cyk_accepts(g, "") && !cyk_accepts(g, "abab") && !cyk_accepts(g, "ba"));
    g.accepts_empty = true;
    assert(cyk_accepts(g, ""));

    // Random grammars: every cell of the table against the explicit languages.
    mt19937_64 rng(20261204);
    const int L = 7;
    for (int round = 0; round < 400; ++round) {
        Cnf h;
        h.k = 1 + static_cast<int>(rng() % 5);
        int sigma = 1 + static_cast<int>(rng() % 3);
        int np = static_cast<int>(rng() % 9), nl = 1 + static_cast<int>(rng() % 4);
        for (int i = 0; i < np; ++i)
            h.pairs.push_back({int(rng() % h.k), int(rng() % h.k), int(rng() % h.k)});
        for (int i = 0; i < nl; ++i) h.letters.push_back({int(rng() % h.k), char('a' + rng() % sigma)});
        auto lang = languages(h, L);
        for (int t = 0; t < 20; ++t) {
            int n = 1 + static_cast<int>(rng() % L);
            string s;
            for (int i = 0; i < n; ++i) s += char('a' + rng() % sigma);
            auto can = cyk_table(h, s);
            for (int l = 1; l <= n; ++l)
                for (int r = l; r <= n; ++r) {
                    string sub = s.substr(l - 1, r - l + 1);
                    for (int A = 0; A < h.k; ++A) assert((((can[l][r] >> A) & 1) != 0) == (lang[A].count(sub) > 0));
                }
            assert(cyk_accepts(h, s) == (lang[0].count(s) > 0));
        }
    }
    // 64 nonterminals: bit 63 must work (1ULL shifts): A_63 -> x, A_0 -> A_63 A_63.
    {
        Cnf w;
        w.k = 64;
        w.letters = {{63, 'x'}};
        w.pairs = {{0, 63, 63}};
        assert(cyk_accepts(w, "xx") && !cyk_accepts(w, "x") && !cyk_accepts(w, "xxx"));
        assert(cyk_table(w, "x")[1][1] == (1ULL << 63));
    }
    // A long input runs quickly: n = 300 with the a^m b^m grammar.
    assert(cyk_accepts(g, string(150, 'a') + string(150, 'b')));
    cout << "cyk: ok\n";
    return 0;
}
