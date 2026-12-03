// Stress test: Trie (insert / erase / contains / count_prefix) vs a multiset of strings.
#define main template_demo_main
#include "trie-basic.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>

int brute_prefix(const map<string, int> &ms, const string &p) {
    int c = 0;
    for (auto &[w, k] : ms)
        if (w.compare(0, p.size(), p) == 0 && w.size() >= p.size()) c += k;
    return c;
}

int main() {
    // The worked example of the page: {ab, abab, c, cb} -> 7 nodes.
    {
        Trie t;
        for (string w : {"ab", "abab", "c", "cb"}) t.insert(w);
        assert(t.nodes.size() == 7);
        assert(t.contains("ab") && t.contains("abab") && !t.contains("aba") && !t.contains("ca"));
        assert(t.count_prefix("ab") == 2 && t.count_prefix("aba") == 1 && t.count_prefix("ca") == 0);
        assert(t.count_prefix("") == 4 && t.nodes[0].pass_count == 4);
    }
    // The node size used in "How Far It Scales": 26 ints + 2 counters.
    static_assert(sizeof(Trie::Node) == 112, "node size");
    // Edge cases: empty word, duplicates, erase down to nothing.
    {
        Trie t;
        t.insert("");
        assert(t.contains("") && t.nodes.size() == 1 && t.count_prefix("") == 1);
        t.insert("a"); t.insert("a");
        assert(t.nodes[1].end_count == 2 && t.count_prefix("a") == 2);
        t.erase("a");
        assert(t.contains("a"));
        t.erase("a");
        assert(!t.contains("a") && t.count_prefix("a") == 0 && t.nodes.size() == 2);
        t.erase("");
        assert(t.count_prefix("") == 0);
    }
    mt19937_64 rng(12345);
    for (int round = 0; round < 3000; ++round) {
        Trie t;
        map<string, int> ms;
        long long total = 0;
        int sigma = 1 + (int)(rng() % 3), ops = 1 + (int)(rng() % 40);
        auto word = [&]() {
            string w(rng() % 6, 'a');
            for (auto &c : w) c = char('a' + rng() % sigma);
            return w;
        };
        for (int op = 0; op < ops; ++op) {
            int kind = (int)(rng() % 4);
            string w = word();
            if (kind == 0 || kind == 1) {
                t.insert(w); ms[w]++; total += (long long)w.size();
            } else if (kind == 2) {
                if (ms.count(w) && ms[w] > 0) {
                    t.erase(w);
                    if (--ms[w] == 0) ms.erase(w);
                }
            }
            string q = word();
            assert(t.contains(q) == (ms.count(q) > 0));
            assert(t.count_prefix(q) == brute_prefix(ms, q));
            assert((long long)t.nodes.size() <= total + 1);  // the node bound
        }
    }
    cout << "trie-basic: all tests passed\n";
    return 0;
}
