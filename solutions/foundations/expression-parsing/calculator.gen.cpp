// Test generator for Kattis Calculator: lines of +, -, *, / expressions with parentheses, unary minus and
// spaces; integers 0..500; real division; no division by zero (a divisor whose value is 0 is replaced).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one expression per line.
//   small  1..6 lines, expression trees of depth <= 4, random spaces
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    the statement gives no size limit; these inputs are large anyway. Shape by seed % 4:
//          0  300 random lines of depth up to 11 (a few thousand characters each)
//          1  one line nested 20000 deep: 1-(1-(1-(...)))  (recursion depth of the parser)
//          2  one flat line of 200000 terms joined by + and - (and some * and /): the loops
//          3  20000 short lines with unary minus after every operator (-5/-5 style)
// Edge cases:
//   1. the official sample (10 lines)
//   2. a single number: 7
//   3. a negative number: -500
//   4. spaces and redundant parentheses:    (  ( 500 ) )
//   5. subtraction chain 1-2-3-4-5 (left-associative: -13)
//   6. division chain 100/10/5/2 (left-associative: 1)
//   7. negative zero 0*-1 (must print 0.00, not -0.00)
//   8. unary minus after every operator: 2*-3--4/-2
//   9. nested unary minus: -(-(-(1)))
//  10. rounding of 1/3*3
//  11. 200 nested parentheses around 1+1
//  12. right-nested subtraction 1-(2-(3-(4-5)))
//  13. a large product 500*500*500*500*500*500
//  14. a difference that is exactly zero: 2/3-2/3
//  15. a tiny negative value -1/300 (prints -0.00 with printf; both programs agree)
//  16. no spaces at all: (1+2)*(3-4)/(5+6)-7
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int spaces_mode = 1;  // 0: never spaces, 1: sometimes
string sp() {
    if (spaces_mode == 0) return "";
    int k = (int)rnd(0, 5);
    return k <= 3 ? "" : string(k - 3, ' ');
}

// Builds a random expression; returns its text and value. prec: 1 for + -, 2 for * /, 3 for a factor.
struct Expr {
    string s;
    double v;
    int prec;
};

Expr number() {
    long long x = rnd(0, 3) == 0 ? rnd(0, 9) : rnd(0, 500);
    return {to_string(x), (double)x, 3};
}

Expr paren(const Expr &e) { return {"(" + sp() + e.s + sp() + ")", e.v, 3}; }

Expr build(int depth) {
    if (depth == 0 || rnd(0, 5) == 0) {
        Expr e = number();
        if (rnd(0, 5) == 0) e = {"-" + sp() + e.s, -e.v, 3};  // unary minus on a number
        return e;
    }
    int kind = (int)rnd(0, 9);
    if (kind == 0) {  // unary minus on a parenthesized group
        Expr c = paren(build(depth - 1));
        return {"-" + sp() + c.s, -c.v, 3};
    }
    const char ops[] = "+-*/";
    char op = ops[rnd(0, 3)];
    int q = (op == '+' || op == '-') ? 1 : 2;
    Expr a = build(depth - 1), b = build(depth - 1);
    if (op == '/' && fabs(b.v) < 1e-12) b = {to_string(rnd(1, 500)), 0, 3}, b.v = stod(b.s);
    if (a.prec < q || rnd(0, 9) == 0) a = paren(a);
    if (b.prec <= q || rnd(0, 9) == 0) b = paren(b);  // same level on the right needs parentheses
    double v = op == '+' ? a.v + b.v : op == '-' ? a.v - b.v : op == '*' ? a.v * b.v : a.v / b.v;
    return {a.s + sp() + op + sp() + b.s, v, q};
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed * 1000003ULL + 17);
    if (mode == "edge") {
        const vector<string> edges = {
            "5 - 3-2\n5- (3-2)\n5 / 3 / 2\n5 / (3 / 2)\n1/3+1\n1/(3+1)\n-4--2\n(1-3)/(5+4)\n2*3*5*7*11*13*17*19\n-5/-5",
            "7",
            "-500",
            "   (  ( 500 ) )   ",
            "1-2-3-4-5",
            "100/10/5/2",
            "0*-1",
            "2*-3--4/-2",
            "-(-(-(1)))",
            "1/3*3",
            string(200, '(') + "1+1" + string(200, ')'),
            "1-(2-(3-(4-5)))",
            "500*500*500*500*500*500",
            "2/3-2/3",
            "-1/300",
            "(1+2)*(3-4)/(5+6)-7",
        };
        if (seed < 1 || seed > (long long)edges.size()) return 3;
        printf("%s\n", edges[seed - 1].c_str());
        return 0;
    }
    if (mode == "max") {
        int shape = (int)(seed % 4);
        if (shape == 0) {
            for (int i = 0; i < 300; ++i) printf("%s\n", build((int)rnd(6, 11)).s.c_str());
        } else if (shape == 1) {
            string s;
            for (int i = 0; i < 20000; ++i) s += "1-(";
            s += "1";
            s += string(20000, ')');
            printf("%s\n", s.c_str());
        } else if (shape == 2) {
            spaces_mode = 0;
            string s = to_string(rnd(0, 500));
            for (int i = 1; i < 200000; ++i) {
                int k = (int)rnd(0, 9);
                s += k < 4 ? '+' : k < 8 ? '-' : k == 8 ? '*' : '/';
                s += to_string(k == 9 ? rnd(1, 500) : rnd(0, 500));  // divisors 1..500, products stay small
            }
            printf("%s\n", s.c_str());
        } else {
            for (int i = 0; i < 20000; ++i)
                printf("-%lld/-%lld*-%lld--%lld\n", rnd(0, 500), rnd(1, 500), rnd(0, 500), rnd(0, 500));
        }
        return 0;
    }
    int lines = (int)rnd(1, 6);
    spaces_mode = (int)rnd(0, 1);
    for (int i = 0; i < lines; ++i) printf("%s\n", build((int)rnd(0, 4)).s.c_str());
    return 0;
}
