// Test generator for UVa 1672 Disjoint Regular Expressions: several test cases, each two lines P and D
// (1 to 100 characters over a-z, '|', '*', parentheses).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1-3 test cases, random regexes with up to 6 operators over {a, b} (sometimes c)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    30 test cases of up to 100 characters; by seed % 3: random regexes over {a, b};
//          (a|b)*a(a|b)(a|b)... against its mirror (big products); (a^p)* against a^r(a^q)*, whose shortest
//          common string is hundreds of letters long
// Edge cases:
//   1. the statement sample (Correct; Wrong aaba)
//   2. a* and a*: the empty string matches both but does not count, the answer is Wrong a
//   3. (ab)* and (ba)*: only the empty string is common, so Correct
//   4. a and b: no common letter at all (Correct)
//   5. the same regex twice: (a|b)*abb (Wrong abb)
//   6. stars on stars: a** against (aa)* (Wrong aa)
//   7. 40 nested parentheses around a, against a* (Wrong a)
//   8. (aaaaaaa)* against (aaaaa)*aa: the shortest common string has length 7
//   9. precedence: ab|c against a(b|c) (Wrong ab); abc*|de against (ab)(c*) (Wrong ab)
//  10. a shortest common string longer than the brute force limit: (aaaa)* against a(aaaaaaaaa)*
//      (length 28; the brute force reports nothing up to 10 and the checker verifies the answer)
//  11. fewest letters is not fewest moves: aaa|b********** against aaa|b (Wrong b, although the path of
//      "b" takes about twenty epsilon moves and the path of "aaa" only a few: plain BFS answers aaa)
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
    int kind = rnd(0, 4);
    if (kind <= 1) return random_regex(budget / 2, letters) + random_regex(budget - 1 - budget / 2, letters);
    if (kind == 2) return "(" + random_regex(budget / 2, letters) + "|" + random_regex(budget - 1 - budget / 2, letters) + ")";
    string inner = random_regex(budget - 1, letters);
    if (inner.size() > 1) inner = "(" + inner + ")";
    return inner + "*";
}

string power(const string &s, int k) {
    string r;
    for (int i = 0; i < k; ++i) r += s;
    return r;
}

void pair_out(const string &p, const string &d) { printf("%s\n%s\n", p.c_str(), d.c_str()); }

bool edge(int c) {
    switch (c) {
        case 1: pair_out("a(ab)*b", "a(a|b)*ab"); pair_out("a(ab)*a", "a(a|b)*ba"); break;
        case 2: pair_out("a*", "a*"); break;
        case 3: pair_out("(ab)*", "(ba)*"); break;
        case 4: pair_out("a", "b"); break;
        case 5: pair_out("(a|b)*abb", "(a|b)*abb"); break;
        case 6: pair_out("a**", "(aa)*"); break;
        case 7: pair_out(string(40, '(') + "a" + string(40, ')'), "a*"); break;
        case 8: pair_out("(aaaaaaa)*", "(aaaaa)*aa"); break;
        case 9: pair_out("ab|c", "a(b|c)"); pair_out("abc*|de", "(ab)(c*)"); break;
        case 10: pair_out("(aaaa)*", "a(aaaaaaaaa)*"); break;
        case 11: pair_out("aaa|b" + string(10, '*'), "aaa|b"); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    if (mode == "max") {
        int shape = (int)(seed % 3);
        for (int k = 0; k < 30; ++k) {
            string p, d;
            if (shape == 0) {
                do p = random_regex(rnd(20, 40), "ab"); while (p.size() > 100);
                do d = random_regex(rnd(20, 40), "ab"); while (d.size() > 100);
            } else if (shape == 1) {
                p = "(a|b)*a" + power("(a|b)", 15);
                d = power("(a|b)", 15) + "b(a|b)*";
            } else {
                int pp = rnd(20, 45), q = rnd(20, 45), r = rnd(1, 9);
                p = "(" + string(pp, 'a') + ")*";
                d = string(r, 'a') + "(" + string(q, 'a') + ")*";
            }
            pair_out(p, d);
        }
        return 0;
    }
    int tc = rnd(1, 3);
    for (int k = 0; k < tc; ++k) {
        string letters = rnd(0, 3) == 0 ? "abc" : "ab";
        pair_out(random_regex(rnd(0, 6), letters), random_regex(rnd(0, 6), letters));
    }
    return 0;
}
