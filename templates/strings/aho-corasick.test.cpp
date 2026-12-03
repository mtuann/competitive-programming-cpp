// Stress test: AhoCorasick vs the definitions on random small dictionaries over 1-3 letters.
// Checks every node's failure link (longest proper suffix that is a trie prefix), out (patterns
// ending at a suffix of the node, the node included), the complete transitions (next[v][c] = the
// node of the longest suffix of prefix(v) + c that is a trie prefix), the BFS order (link targets
// come first), and count_matches against counting every occurrence directly.
#define main template_demo_main
#include "aho-corasick.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>

// prefix spelled by each node, from the trie edges
vector<string> spell(const AhoCorasick &ac, const vector<array<int, 26>> &raw) {
    vector<string> word(ac.trie.size());
    vector<int> st = {0};
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        for (int c = 0; c < 26; ++c)
            if (raw[v][c] != -1) {
                word[raw[v][c]] = word[v] + char('a' + c);
                st.push_back(raw[v][c]);
            }
    }
    return word;
}

int main() {
    {
        // The worked example of the topic page: he, she, his, hers in "ushers".
        AhoCorasick ac;
        int he = ac.add_word("he"), she = ac.add_word("she");
        ac.add_word("his");
        int hers = ac.add_word("hers");
        ac.build();
        assert(ac.trie.size() == 10);
        assert(ac.trie[she].link == he);  // link(she) = he
        assert(ac.trie[she].out == 2);    // she and he end there
        assert(ac.trie[hers].out == 1);
        assert(ac.count_matches("ushers") == 3);
        assert(ac.count_matches("") == 0);
    }
    {
        // nested patterns a, aa, aaa: out = depth; duplicates count twice
        AhoCorasick ac;
        ac.add_word("a"), ac.add_word("aa"), ac.add_word("aaa"), ac.add_word("a");
        ac.build();
        assert(ac.count_matches("aaaa") == 2 * 4 + 3 + 2);
    }

    mt19937 rng(20261203);
    for (int round = 0; round < 3000; ++round) {
        int sigma = 1 + rng() % 3;
        auto word = [&](int len) {
            string w;
            for (int i = 0; i < len; ++i) w += char('a' + rng() % sigma);
            return w;
        };
        int k = 1 + rng() % 6;
        vector<string> pats;
        for (int i = 0; i < k; ++i) pats.push_back(word(1 + rng() % 5));
        AhoCorasick ac;
        for (auto &p : pats) ac.add_word(p);
        vector<array<int, 26>> raw;
        for (auto &nd : ac.trie) raw.push_back(nd.next);
        vector<string> pre = spell(ac, raw);
        map<string, int> id;
        for (int v = 0; v < (int)pre.size(); ++v) id[pre[v]] = v;
        ac.build();
        int nodes = (int)ac.trie.size();
        assert((int)ac.order.size() == nodes - 1);
        vector<int> pos(nodes, -1);
        pos[0] = -1;
        for (int i = 0; i < (int)ac.order.size(); ++i) pos[ac.order[i]] = i;
        // longest suffix of w that is a trie prefix (proper or not)
        auto best = [&](const string &w, bool proper) {
            for (int s = proper ? 1 : 0; s <= (int)w.size(); ++s)
                if (id.count(w.substr(s))) return id[w.substr(s)];
            return 0;
        };
        for (int v = 0; v < nodes; ++v) {
            const string &w = pre[v];
            if (v != 0) {
                assert(ac.trie[v].link == best(w, true));
                assert(pos[ac.trie[v].link] < pos[v]);  // link target popped earlier
            }
            int out = 0;
            for (auto &p : pats)
                if (p.size() <= w.size() && w.compare(w.size() - p.size(), p.size(), p) == 0) ++out;
            assert(ac.trie[v].out == out);
            for (int c = 0; c < sigma; ++c) assert(ac.trie[v].next[c] == best(w + char('a' + c), false));
        }
        string t = word(rng() % 20);
        long long direct = 0;
        for (auto &p : pats)
            for (size_t i = 0; i + p.size() <= t.size(); ++i)
                if (t.compare(i, p.size(), p) == 0) ++direct;
        assert(ac.count_matches(t) == direct);
    }
    cout << "aho-corasick: ok\n";
    return 0;
}
