// Test generator for Regex Membership: q, then q pairs of lines (regex r, text t).
// Limits: 1 <= q <= 10, 1 <= |r| <= 1000 over a-z and ( ) | * + ? . (well formed, no empty operand),
//         0 <= |t| <= 10^4 over a-z.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1-5 queries, a random regex with up to about 10 operators over {a, b} (sometimes c and '.'),
//          a text of length at most 12; half of the texts are sampled from the regex, so both answers occur
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    10 queries, |t| = 10^4; by seed % 4: random regexes of up to 1000 characters with sampled texts,
//          (a|aa)*b and (a*)*b against a^10000 (exponential for backtracking), (a|b)*a(a|b)^k with k = 300
//          (hundreds of active states per character), 500 nested parentheses and a chain of 300 stars
// Edge cases (all small enough for the relation brute force):
//   1. empty text: a* (1) and a (0)
//   2. one character: '.' against z (1), '.' against the empty text (0)
//   3. stars on stars: a** and (a*)* against aaa, and (a*)*b against aaaa
//   4. the backtracking trap (a|aa)*b against a^40 (0) and (a|aa)* against a^40 (1)
//   5. deep nesting: 60 parentheses around (a|b), then a star, against abba
//   6. full match, not search: ab against xaby (0), .*ab.* against xaby (1)
//   7. + and ?: colou?r against color, colour, colouur; (ab)+ against the empty text and against abab
//   8. a 26-way alternation a|b|...|z against q, and against qq
//   9. precedence: ab|cd against abd, cd; a|b* against bbb; (a|b)c against bc; ab* against abab
//  10. letters that do not occur in the regex, and a text much longer than the regex
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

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

// Samples a string of the language by recursive descent with random choices.
struct Sampler {
    const string &re;
    size_t pos = 0;
    size_t cap;
    explicit Sampler(const string &r, size_t c) : re(r), cap(c) {}
    string alt() {
        vector<string> options = {concat()};
        while (pos < re.size() && re[pos] == '|') {
            ++pos;
            options.push_back(concat());
        }
        return options[rng() % options.size()];
    }
    string concat() {
        string s = repeat();
        while (pos < re.size() && re[pos] != '|' && re[pos] != ')') s += repeat();
        return s;
    }
    string repeat() {
        size_t begin = pos;
        atom();  // find where the atom ends
        string ops;
        while (pos < re.size() && (re[pos] == '*' || re[pos] == '+' || re[pos] == '?')) ops += re[pos++];
        size_t end = pos;
        string s = sample(begin, ops, (int)ops.size());
        pos = end;
        return s;
    }
    // one random string of "atom followed by the first `level` operators"
    string sample(size_t begin, const string &ops, int level) {
        if (level == 0) {
            pos = begin;
            return atom();
        }
        char op = ops[level - 1];
        int k = op == '+' ? rnd(1, 2) : op == '?' ? rnd(0, 1) : rnd(0, 2);
        string out;
        for (int i = 0; i < k && out.size() < cap; ++i) out += sample(begin, ops, level - 1);
        return out;
    }
    string atom() {
        char c = re[pos];
        if (c == '(') {
            ++pos;
            string s = alt();
            ++pos;
            return s;
        }
        ++pos;
        return c == '.' ? string(1, char('a' + rng() % 3)) : string(1, c);
    }
};

string random_text(int len, const string &letters) {
    string t;
    for (int i = 0; i < len; ++i) t += letters[rng() % letters.size()];
    return t;
}

void emit(const vector<pair<string, string>> &qs) {
    printf("%d\n", (int)qs.size());
    for (auto &[r, t] : qs) printf("%s\n%s\n", r.c_str(), t.c_str());
}

bool edge(int c) {
    vector<pair<string, string>> qs;
    switch (c) {
        case 1: qs = {{"a*", ""}, {"a", ""}}; break;
        case 2: qs = {{".", "z"}, {".", ""}}; break;
        case 3: qs = {{"a**", "aaa"}, {"(a*)*", "aaa"}, {"(a*)*b", "aaaa"}}; break;
        case 4: qs = {{"(a|aa)*b", string(40, 'a')}, {"(a|aa)*", string(40, 'a')}}; break;
        case 5: qs = {{string(60, '(') + "a|b" + string(60, ')') + "*", "abba"}}; break;
        case 6: qs = {{"ab", "xaby"}, {".*ab.*", "xaby"}}; break;
        case 7:
            qs = {{"colou?r", "color"}, {"colou?r", "colour"}, {"colou?r", "colouur"}, {"(ab)+", ""}, {"(ab)+", "abab"}};
            break;
        case 8: {
            string r;
            for (char x = 'a'; x <= 'z'; ++x) r += string(x == 'a' ? "" : "|") + x;
            qs = {{r, "q"}, {r, "qq"}};
            break;
        }
        case 9: qs = {{"ab|cd", "abd"}, {"ab|cd", "cd"}, {"a|b*", "bbb"}, {"(a|b)c", "bc"}, {"ab*", "abab"}}; break;
        case 10: qs = {{"a*", "aaaaz"}, {"(ab)*", string(50, 'b')}, {"zz", "z"}}; break;
        default: return false;
    }
    emit(qs);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    vector<pair<string, string>> qs;
    if (mode == "max") {
        const int N = 10000;
        int shape = (int)(seed % 4);
        for (int k = 0; k < 10; ++k) {
            string r, t;
            if (shape == 0) {
                do r = random_regex(rnd(150, 400), "abc."); while (r.size() > 1000);
                Sampler sm(r, N);
                t = sm.alt();
                if (t.size() > N) t.resize(N);
                if (rnd(0, 1)) t = random_text(N, "abc");
            } else if (shape == 1) {
                r = k % 2 ? "(a|aa)*b" : "(a*)*b";
                t = string(N, 'a');
            } else if (shape == 2) {
                r = "(a|b)*a";
                for (int i = 0; i < 300; ++i) r += "(a|b)";
                t = random_text(N, "ab");
            } else {
                r = string(500, '(') + "a|b" + string(500, ')') + string(300, '*');
                t = random_text(N, "ab");
            }
            qs.push_back({r, t});
        }
    } else {
        int q = rnd(1, 5);
        for (int k = 0; k < q; ++k) {
            string letters = rnd(0, 3) == 0 ? "abc." : "ab";
            string r = random_regex(rnd(0, 10), letters);
            string t;
            if (rnd(0, 1)) {
                Sampler sm(r, 12);
                t = sm.alt();
                if (t.size() > 12) t.resize(12);
            } else {
                t = random_text(rnd(0, 12), "abc");
            }
            qs.push_back({r, t});
        }
    }
    emit(qs);
    return 0;
}
