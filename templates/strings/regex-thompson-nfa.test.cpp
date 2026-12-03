// Stress test: the Thompson NFA, the subset construction and the DFA minimization against brute force.
//   - matches() vs a relation brute force on a separately parsed syntax tree (recursive descent):
//     R(node)[i][j] = "text[i..j) matches node", composed for concatenation, OR-ed for '|',
//     reflexive-transitive closure for '*';
//   - the size bound: at most m + 1 NFA states for a regex of length m;
//   - to_dfa() and minimize() accept exactly the same strings as the NFA (all strings up to length 5);
//   - the minimized DFA is minimal: every two of its states are distinguishable (table filling);
//   - known sizes: (a|b)*abb -> 4 states, (a|b)*a(a|b)(a|b) -> 8 = 2^3 states, ab|cb -> 5 then 4;
//   - pathological inputs that kill a backtracking matcher run in O(m n): (a|aa)*b and (a*)*b on a^n,
//     2000 nested parentheses, 3000 stars in a row.
#define main template_demo_main
#include "regex-thompson-nfa.cpp"
#undef main

#include <cassert>
#include <random>

namespace brute {
using Rel = vector<vector<char>>;
string re, text;
size_t pos;
int n;

Rel empty_rel() { return Rel(n + 1, vector<char>(n + 1, 0)); }
Rel identity() {
    Rel r = empty_rel();
    for (int i = 0; i <= n; ++i) r[i][i] = 1;
    return r;
}
Rel compose(const Rel &a, const Rel &b) {
    Rel r = empty_rel();
    for (int i = 0; i <= n; ++i)
        for (int j = 0; j <= n; ++j)
            if (a[i][j])
                for (int k = 0; k <= n; ++k)
                    if (b[j][k]) r[i][k] = 1;
    return r;
}
Rel unite(Rel a, const Rel &b) {
    for (int i = 0; i <= n; ++i)
        for (int j = 0; j <= n; ++j) a[i][j] |= b[i][j];
    return a;
}
Rel star(const Rel &a) {  // reflexive-transitive closure (Floyd-Warshall on booleans)
    Rel r = unite(identity(), a);
    for (int k = 0; k <= n; ++k)
        for (int i = 0; i <= n; ++i)
            if (r[i][k])
                for (int j = 0; j <= n; ++j)
                    if (r[k][j]) r[i][j] = 1;
    return r;
}
Rel parse_alt();
Rel parse_atom() {
    char c = re[pos];
    if (c == '(') {
        ++pos;
        Rel r = parse_alt();
        assert(re[pos] == ')');
        ++pos;
        return r;
    }
    ++pos;
    Rel r = empty_rel();
    for (int i = 0; i < n; ++i)
        if (c == '.' || text[i] == c) r[i][i + 1] = 1;
    return r;
}
Rel parse_repeat() {
    Rel r = parse_atom();
    while (pos < re.size() && (re[pos] == '*' || re[pos] == '+' || re[pos] == '?')) {
        char op = re[pos++];
        if (op == '*') r = star(r);
        else if (op == '+') r = compose(r, star(r));
        else r = unite(identity(), r);
    }
    return r;
}
Rel parse_concat() {
    Rel r = parse_repeat();
    while (pos < re.size() && re[pos] != '|' && re[pos] != ')') r = compose(r, parse_repeat());
    return r;
}
Rel parse_alt() {
    Rel r = parse_concat();
    while (pos < re.size() && re[pos] == '|') {
        ++pos;
        r = unite(r, parse_concat());
    }
    return r;
}
bool full_match(const string &regex, const string &t) {
    re = regex, text = t, pos = 0, n = (int)t.size();
    if (re.empty()) return t.empty();
    Rel r = parse_alt();
    assert(pos == re.size());
    return r[0][n];
}
}  // namespace brute

mt19937_64 rng(20261203);
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

// A random well-formed regex with about `budget` operators.
string random_regex(int budget, const string &letters) {
    if (budget <= 0 || rnd(0, 3) == 0) return string(1, letters[rng() % letters.size()]);
    int kind = rnd(0, 5);
    if (kind <= 1) return random_regex(budget / 2, letters) + random_regex(budget - 1 - budget / 2, letters);
    if (kind == 2) return "(" + random_regex(budget / 2, letters) + "|" + random_regex(budget - 1 - budget / 2, letters) + ")";
    string inner = random_regex(budget - 1, letters);
    if (inner.size() > 1) inner = "(" + inner + ")";
    const char *ops = "*+?";
    return inner + ops[rnd(0, 2)];
}

string random_text(int len, const string &letters) {
    string t;
    for (int i = 0; i < len; ++i) t += letters[rng() % letters.size()];
    return t;
}

void all_strings(const string &alphabet, int maxlen, vector<string> &out) {
    out = {""};
    for (size_t i = 0; i < out.size(); ++i)
        if ((int)out[i].size() < maxlen)
            for (char c : alphabet) out.push_back(out[i] + c);
}

bool minimal(const DFA &d) {
    int n = d.size(), sigma = (int)d.alphabet.size();
    vector<vector<char>> diff(n, vector<char>(n, 0));
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) diff[i][j] = d.accepting[i] != d.accepting[j];
    for (bool changed = true; changed;) {
        changed = false;
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (!diff[i][j])
                    for (int k = 0; k < sigma; ++k)
                        if (diff[d.next[i][k]][d.next[j][k]]) {
                            diff[i][j] = 1;
                            changed = true;
                            break;
                        }
    }
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (!diff[i][j]) return false;
    return true;
}

int main() {
    // Known sizes printed on the page.
    {
        RegexNFA a("(a|b)*abb");
        assert(a.to_dfa("ab").size() == 4 && a.to_dfa("ab").minimize().size() == 4);
        RegexNFA b("(a|b)*a(a|b)(a|b)");
        assert(b.to_dfa("ab").minimize().size() == 8);
        RegexNFA c("ab|cb");
        assert(c.to_dfa("abc").size() == 5 && c.to_dfa("abc").minimize().size() == 4);
        assert(RegexNFA("(a|b)*abb").states.size() == 8);
        assert(RegexNFA("").matches("") && !RegexNFA("").matches("a"));
        assert(RegexNFA("a.c").matches("abc") && !RegexNFA("a.c").matches("ac"));
        assert(!RegexNFA("ab").matches("xaby"));  // full-string membership, not search
        assert(RegexNFA(".*ab.*").matches("xaby"));
    }
    // Random regexes against the relation brute force.
    vector<string> words;
    all_strings("abc", 5, words);
    for (int it = 0; it < 3000; ++it) {
        string letters = it % 3 == 0 ? "ab." : "abc";
        string re = random_regex(rnd(0, 9), letters);
        RegexNFA nfa(re);
        assert((int)nfa.states.size() <= (int)re.size() + 1);
        for (int k = 0; k < 12; ++k) {
            string t = random_text(rnd(0, 8), "abc");
            assert(nfa.matches(t) == brute::full_match(re, t));
        }
        if (it % 10 == 0) {
            DFA d = nfa.to_dfa("abc");
            DFA m = d.minimize();
            assert(m.size() <= d.size());
            assert(minimal(m));
            assert(m.minimize().size() == m.size());
            for (const string &w : words) {
                bool want = nfa.matches(w);
                assert(d.accepts(w) == want && m.accepts(w) == want);
            }
        }
    }
    // Pathological inputs for backtracking: linear here.
    {
        string as(20000, 'a');
        assert(!RegexNFA("(a|aa)*b").matches(as));
        assert(RegexNFA("(a|aa)*").matches(as));
        assert(!RegexNFA("(a*)*b").matches(as));
        string deep = string(2000, '(') + "a" + string(2000, ')') + string(3000, '*');
        RegexNFA d(deep);
        assert(d.matches(string(500, 'a')) && d.matches("") && !d.matches("b"));
    }
    cout << "regex-thompson-nfa: all tests passed\n";
    return 0;
}
