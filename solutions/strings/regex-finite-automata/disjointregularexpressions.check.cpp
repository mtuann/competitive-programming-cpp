// Checker for UVa 1672 Disjoint Regular Expressions (several shortest answers may exist).
// Usage: ./check <in> <solution-out> <brute-out>; exit 0 = accept. <brute-out> is empty on max tests.
// For every test case:
//   - a "Wrong" answer must give a non-empty lowercase string that matches both regexes (checked with a
//     set semantics on the syntax tree, independent of any automaton);
//   - against the brute force: "Wrong w" from the brute means the answer must be "Wrong" with a string of
//     length |w|; "Correct" from the brute means there is no common string of length <= LMAX = 10, so the
//     answer is "Correct" or "Wrong" with a string longer than LMAX.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

const int LMAX = 10;

// Set semantics on the syntax tree, independent of any automaton: apply(node, S) is the set of end
// positions j such that t[i..j) matches node for some start i in S. A letter shifts by one,
// concatenation applies the parts in turn, '|' unites, X* is the least fixpoint of A = S | apply(X, A)
// (and X** = X*). t matches the regex iff |t| is in apply(root, {0}).
struct Matcher {
    using Set = vector<char>;
    string re, t;
    size_t pos = 0;
    Set alt(const Set &S) {
        Set out = concat(S);
        while (pos < re.size() && re[pos] == '|') {
            ++pos;
            Set more = concat(S);
            for (size_t j = 0; j < out.size(); ++j) out[j] |= more[j];
        }
        return out;
    }
    Set concat(const Set &S) {
        Set cur = repeat(S);
        while (pos < re.size() && re[pos] != '|' && re[pos] != ')') cur = repeat(cur);
        return cur;
    }
    Set repeat(const Set &S) {
        size_t begin = pos;
        Set cur = atom(S);
        if (pos >= re.size() || re[pos] != '*') return cur;
        size_t end = pos;
        while (end < re.size() && re[end] == '*') ++end;
        Set acc = S;
        while (true) {
            pos = begin;
            Set step = atom(acc);
            bool changed = false;
            for (size_t j = 0; j < acc.size(); ++j)
                if (step[j] && !acc[j]) acc[j] = 1, changed = true;
            if (!changed) break;
        }
        pos = end;
        return acc;
    }
    Set atom(const Set &S) {
        if (re[pos] == '(') {
            ++pos;
            Set r = alt(S);
            ++pos;  // ')'
            return r;
        }
        char c = re[pos++];
        Set r(S.size(), 0);
        for (size_t i = 0; i + 1 < S.size(); ++i)
            if (S[i] && t[i] == c) r[i + 1] = 1;
        return r;
    }
    bool full(const string &regex, const string &text) {
        re = regex, t = text, pos = 0;
        Set S(t.size() + 1, 0);
        S[0] = 1;
        return alt(S)[t.size()];
    }
};

static string clean(const string &line) {
    string s;
    for (char c : line)
        if (c != ' ' && c != '\t' && c != '\r') s += c;
    return s;
}

struct Verdict {
    bool wrong;
    string s;
};

static bool read_verdict(istream &in, Verdict &v) {
    string word;
    if (!(in >> word)) return false;
    if (word == "Correct") {
        v = {false, ""};
        return true;
    }
    if (word != "Wrong") return false;
    v.wrong = true;
    return (bool)(in >> v.s);
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream fin(argv[1]), fsol(argv[2]), fbr(argv[3]);
    bool have_brute = fbr.peek() != EOF;
    string a, b;
    int tc = 0;
    Matcher m;
    while (getline(fin, a)) {
        a = clean(a);
        if (a.empty()) continue;
        getline(fin, b);
        b = clean(b);
        ++tc;
        Verdict sol;
        if (!read_verdict(fsol, sol)) {
            cerr << "test " << tc << ": cannot read the answer\n";
            return 1;
        }
        if (sol.wrong) {
            for (char c : sol.s)
                if (c < 'a' || c > 'z') {
                    cerr << "test " << tc << ": not a lowercase string\n";
                    return 1;
                }
            if (sol.s.empty() || !m.full(a, sol.s) || !m.full(b, sol.s)) {
                cerr << "test " << tc << ": \"" << sol.s << "\" does not match both regexes\n";
                return 1;
            }
        }
        if (!have_brute) continue;
        Verdict br;
        if (!read_verdict(fbr, br)) return 2;
        if (br.wrong && (!sol.wrong || sol.s.size() != br.s.size())) {
            cerr << "test " << tc << ": a common string of length " << br.s.size() << " exists (" << br.s << ")\n";
            return 1;
        }
        if (!br.wrong && sol.wrong && (int)sol.s.size() <= LMAX) {
            cerr << "test " << tc << ": the brute force found no common string of length <= " << LMAX << "\n";
            return 1;
        }
    }
    string extra;
    if (fsol >> extra) {
        cerr << "extra output: " << extra << "\n";
        return 1;
    }
    return 0;
}
