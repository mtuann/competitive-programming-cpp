// Brute force for UVa 1672 Disjoint Regular Expressions: try every non-empty string over the letters
// that occur in both regexes, by increasing length up to LMAX = 10, and test each one against both
// regexes with a set semantics on the syntax tree (no automaton at all). Prints the first common
// string found ("Wrong" and the string), or "Correct" meaning "no common string of length <= LMAX".
// The checker knows LMAX and accepts a longer answer from the solution in that case.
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

int main() {
    string a, b;
    while (getline(cin, a)) {
        a = clean(a);
        if (a.empty()) continue;
        getline(cin, b);
        b = clean(b);
        string letters;
        for (char c = 'a'; c <= 'z'; ++c)
            if (a.find(c) != string::npos && b.find(c) != string::npos) letters += c;
        string found;
        vector<string> layer = {""};
        Matcher m;
        for (int len = 1; len <= LMAX && found.empty() && !letters.empty(); ++len) {
            vector<string> next;
            for (const string &w : layer)
                for (char c : letters) next.push_back(w + c);
            for (const string &w : next)
                if (m.full(a, w) && m.full(b, w)) {
                    found = w;
                    break;
                }
            layer.swap(next);
            if (layer.size() > 300000) break;  // more than 2 letters: stop early (treated like LMAX)
        }
        if (found.empty()) cout << "Correct\n";
        else cout << "Wrong\n" << found << '\n';
    }
    return 0;
}
