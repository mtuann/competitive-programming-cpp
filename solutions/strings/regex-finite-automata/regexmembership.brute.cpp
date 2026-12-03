// Brute force for Regex Membership: parse the regex by recursive descent (independent of the
// shunting-yard parser of the solution) and compute, for every syntax-tree node, the relation
// R[i][j] = "t[i..j) matches this node": letters and '.' give single steps, concatenation composes,
// '|' unites, '*' takes the reflexive-transitive closure, '+' is X X*, '?' is (empty | X).
// The text matches iff R[0][n] holds for the root. O(|r| * n^3): fine for n up to about 60.
#include <cassert>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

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
Rel star(const Rel &a) {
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
        ++pos;  // ')'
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

static void strip(string &s) {
    while (!s.empty() && (s.back() == '\r' || s.back() == '\n')) s.pop_back();
}

int main() {
    string line;
    getline(cin, line);
    int q = stoi(line);
    while (q--) {
        getline(cin, re);
        getline(cin, text);
        strip(re);
        strip(text);
        pos = 0;
        n = (int)text.size();
        Rel r = parse_alt();
        assert(pos == re.size());
        cout << (r[0][n] ? 1 : 0) << '\n';
    }
    return 0;
}
