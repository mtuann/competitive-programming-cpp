// Template: infix expression parsing: one tokenizer, a recursive-descent evaluator and the shunting-yard
//           algorithm (two stacks, no recursion), which can also print the postfix (reverse Polish) form.
// Use when: "evaluate the expression", "the usual precedence", "convert to postfix", a formula with + - * / ^,
//           unary minus and parentheses whose value is wanted exactly, modulo p, or as a real number.
// Assumes: 0-based std::string input; tokens are non-negative integer literals (at most 18 digits), the binary
//          operators + - * / ^, unary - and +, parentheses and spaces. Precedence, weakest first:
//            + -  (binary, left-associative)
//            * /  (left-associative)
//            - +  (unary prefix)
//            ^    (right-associative)
//          so 5 - 3 - 2 = 0, 2 ^ 3 ^ 2 = 512, -2 ^ 2 = -4, 2 ^ -1 parses. The value type T and the meaning of
//          each operator come from apply(op, a, b); unary minus is apply('-', T(0), a); T(long long) must exist.
// Exposes: tokenize(s, ok) -> vector<Tok>; eval_rd<T>(toks, apply, ok) (recursive descent);
//          shunting_yard(toks, out) (calls out(tok) in postfix order, returns false on a syntax error);
//          eval_sy<T>(toks, apply, ok) (shunting-yard with a value stack); to_postfix(toks, ok).
//          ok becomes false on a syntax error (bad character, missing operand or parenthesis, extra token).
// Complexity: O(length) time and memory. eval_rd recurses about 5 frames per open parenthesis and 1 per
//             unary sign; eval_sy and to_postfix use no recursion (deeply nested input is safe).
// Main trap: writing expr := term '-' expr (right recursion) makes 5 - 3 - 2 = 4; left-associative levels
//            are loops. A '-' is unary exactly when no operand is expected before it.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/expression-parsing/
//   Note:  https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/expression-parsing/calculator/

#include <cstdio>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

// kind: 'n' number, one of + - * / ^ ( ) for binary operators and parentheses, '~' unary minus.
struct Tok {
    char kind;
    long long num;
};

vector<Tok> tokenize(const string &s, bool &ok) {
    vector<Tok> t;
    ok = true;
    for (size_t i = 0; i < s.size();) {
        char c = s[i];
        if (c == ' ' || c == '\t' || c == '\r') {
            ++i;
        } else if (c >= '0' && c <= '9') {
            long long v = 0;
            size_t j = i;
            for (; j < s.size() && s[j] >= '0' && s[j] <= '9'; ++j)
                if (j - i < 18) v = v * 10 + (s[j] - '0');
            if (j - i > 18) ok = false;  // too long for long long
            t.push_back({'n', v});
            i = j;
        } else if (c == '+' || c == '-' || c == '*' || c == '/' || c == '^' || c == '(' || c == ')') {
            // an operand is expected at the start, after '(' and after any operator: then +/- is unary
            bool operand_expected = t.empty() || (t.back().kind != 'n' && t.back().kind != ')');
            if (operand_expected && c == '-') t.push_back({'~', 0});
            else if (!(operand_expected && c == '+')) t.push_back({c, 0});  // unary plus is dropped
            ++i;
        } else {
            ok = false;
            ++i;
        }
    }
    return t;
}

// ---- recursive descent: one function per precedence level ----
//   expr  := term  (('+' | '-') term)*        loop = left-associative
//   term  := unary (('*' | '/') unary)*
//   unary := '~' unary | power
//   power := primary ('^' unary)?             recursion on the right = right-associative
//   primary := number | '(' expr ')'
template <class T, class F>
struct RecursiveDescent {
    const vector<Tok> &t;
    F apply;
    size_t p = 0;
    bool ok = true;

    char peek() const { return p < t.size() ? t[p].kind : '$'; }

    T expr() {
        T v = term();
        while (peek() == '+' || peek() == '-') {
            char op = t[p++].kind;
            T r = term();
            v = apply(op, v, r);
        }
        return v;
    }
    T term() {
        T v = unary();
        while (peek() == '*' || peek() == '/') {
            char op = t[p++].kind;
            T r = unary();
            v = apply(op, v, r);
        }
        return v;
    }
    T unary() {
        if (peek() == '~') {
            ++p;
            T a = unary();
            return apply('-', T(0), a);
        }
        return power();
    }
    T power() {
        T b = primary();
        if (peek() != '^') return b;
        ++p;
        T e = unary();  // 2 ^ 3 ^ 2 = 2 ^ (3 ^ 2), and 2 ^ -1 is allowed
        return apply('^', b, e);
    }
    T primary() {
        if (peek() == 'n') return T(t[p++].num);
        if (peek() == '(') {
            ++p;
            T v = expr();
            if (peek() != ')') ok = false;
            else ++p;
            return v;
        }
        ok = false;  // missing operand
        return T(0);
    }
};

template <class T, class F>
T eval_rd(const vector<Tok> &t, F apply, bool &ok) {
    RecursiveDescent<T, F> rd{t, apply};
    T v = rd.expr();
    ok = rd.ok && rd.p == t.size();  // every token used
    return v;
}

// ---- shunting-yard: an operator waits on a stack until its right operand is complete ----
int prec(char op) {
    if (op == '+' || op == '-') return 1;
    if (op == '*' || op == '/') return 2;
    if (op == '~') return 3;
    if (op == '^') return 4;
    return 0;  // '('
}
bool right_assoc(char op) { return op == '^' || op == '~'; }

template <class Out>
bool shunting_yard(const vector<Tok> &t, Out out) {
    vector<char> ops;
    bool operand_expected = true;
    for (const Tok &k : t) {
        if (k.kind == 'n') {
            if (!operand_expected) return false;
            out(k);
            operand_expected = false;
        } else if (k.kind == '(' || k.kind == '~') {
            if (!operand_expected) return false;
            ops.push_back(k.kind);  // a prefix operator never pops anything
        } else if (k.kind == ')') {
            if (operand_expected) return false;
            while (!ops.empty() && ops.back() != '(') out(Tok{ops.back(), 0}), ops.pop_back();
            if (ops.empty()) return false;  // no matching '('
            ops.pop_back();
        } else {  // binary operator
            if (operand_expected) return false;
            int q = prec(k.kind);
            while (!ops.empty() && ops.back() != '(' &&
                   (prec(ops.back()) > q || (prec(ops.back()) == q && !right_assoc(k.kind))))
                out(Tok{ops.back(), 0}), ops.pop_back();
            ops.push_back(k.kind);
            operand_expected = true;
        }
    }
    if (operand_expected) return false;
    while (!ops.empty()) {
        if (ops.back() == '(') return false;  // no matching ')'
        out(Tok{ops.back(), 0}), ops.pop_back();
    }
    return true;
}

template <class T, class F>
T eval_sy(const vector<Tok> &t, F apply, bool &ok) {
    vector<T> vals;
    ok = shunting_yard(t, [&](const Tok &k) {
        if (k.kind == 'n') {
            vals.push_back(T(k.num));
        } else if (k.kind == '~') {
            vals.back() = apply('-', T(0), vals.back());
        } else {
            T b = vals.back();
            vals.pop_back();
            vals.back() = apply(k.kind, vals.back(), b);
        }
    });
    return ok ? vals.back() : T(0);
}

string to_postfix(const vector<Tok> &t, bool &ok) {
    string s;
    ok = shunting_yard(t, [&](const Tok &k) {
        if (!s.empty()) s += ' ';
        s += k.kind == 'n' ? to_string(k.num) : string(1, k.kind);
    });
    return ok ? s : "";
}

int main() {
    // integers: '/' truncates, '^' by repeated multiplication (small exponents only in this demo)
    auto apply = [](char op, long long a, long long b) -> long long {
        if (op == '+') return a + b;
        if (op == '-') return a - b;
        if (op == '*') return a * b;
        if (op == '/') return b == 0 ? 0 : a / b;
        long long r = 1;
        for (long long i = 0; i < b; ++i) r *= a;
        return r;
    };
    for (string s : {"7 - 2 * (1 + 2) ^ 2 - 3", "2 ^ 3 ^ 2", "-2 ^ 2", "5 - 3 - 2", "(1 + 2"}) {
        bool ok1, ok2, ok3;
        vector<Tok> t = tokenize(s, ok1);
        long long a = eval_rd<long long>(t, apply, ok2);
        long long b = eval_sy<long long>(t, apply, ok3);
        bool ok4;
        string post = to_postfix(t, ok4);
        if (ok1 && ok2 && ok3) printf("%s = %lld = %lld   postfix: %s\n", s.c_str(), a, b, post.c_str());
        else printf("%s : syntax error\n", s.c_str());
    }
    // 7 - 2 * (1 + 2) ^ 2 - 3 = -14 = -14   postfix: 7 2 1 2 + 2 ^ * - 3 -
    // 2 ^ 3 ^ 2 = 512 = 512   postfix: 2 3 2 ^ ^
    // -2 ^ 2 = -4 = -4   postfix: 2 2 ^ ~
    // 5 - 3 - 2 = 0 = 0   postfix: 5 3 - 2 -
    // (1 + 2 : syntax error
    return 0;
}
