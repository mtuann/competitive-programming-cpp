// Stress test: recursive descent vs shunting-yard vs the expression tree they should both read.
// Random trees are printed with the fewest parentheses the precedence rules allow (plus random extra ones,
// spaces and unary signs), then tokenized and evaluated modulo 1e9+7 by eval_rd, eval_sy and the postfix
// string; all three must equal the tree's value. Random token soups check that both parsers accept and
// reject exactly the same inputs. Fixed cases pin precedence, associativity and the error cases.
#define main template_demo_main
#include "expression-parser.cpp"
#undef main

#include <cassert>
#include <memory>
#include <random>
#include <sstream>

static const long long MOD = 1'000'000'007;

struct Mint {
    long long v;
    Mint(long long x = 0) : v(((x % MOD) + MOD) % MOD) {}
};
static Mint mpow(Mint a, long long e) {
    Mint r(1);
    for (; e > 0; e >>= 1, a = Mint(a.v * a.v)) if (e & 1) r = Mint(r.v * a.v);
    return r;
}
// '/' multiplies by the inverse (and maps x / 0 to 0, so every random tree has a value); '^' uses e.v.
static Mint apply_mod(char op, Mint a, Mint b) {
    if (op == '+') return Mint(a.v + b.v);
    if (op == '-') return Mint(a.v - b.v);
    if (op == '*') return Mint(a.v * b.v);
    if (op == '/') return b.v == 0 ? Mint(0) : Mint(a.v * mpow(b, MOD - 2).v);
    return mpow(a, b.v);
}

static mt19937_64 rng(20261204);
static int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Node {
    char kind;  // 'n', '~' (unary minus), or a binary operator
    long long num = 0;
    unique_ptr<Node> l, r;
};

static unique_ptr<Node> build(int depth) {
    auto x = make_unique<Node>();
    int pick = depth == 0 ? 0 : rnd(0, 9);
    if (pick <= 2) {
        x->kind = 'n';
        x->num = rnd(0, 3) == 0 ? (long long)(rng() % 1'000'000'000'000LL) : rnd(0, 12);
    } else if (pick == 3) {
        x->kind = '~';
        x->l = build(depth - 1);
    } else {
        const char ops[] = "+-*/^";
        x->kind = ops[rnd(0, 4)];
        x->l = build(depth - 1);
        x->r = build(depth - 1);
    }
    return x;
}

static Mint value(const Node *x) {
    if (x->kind == 'n') return Mint(x->num);
    if (x->kind == '~') return apply_mod('-', Mint(0), value(x->l.get()));
    return apply_mod(x->kind, value(x->l.get()), value(x->r.get()));
}

static string sp() { return rnd(0, 3) == 0 ? " " : ""; }

static string show(const Node *x);
static string wrap(const Node *x, bool need) {
    string s = show(x);
    return (need || rnd(0, 7) == 0) ? "(" + sp() + s + sp() + ")" : s;
}
static string show(const Node *x) {
    if (x->kind == 'n') return (rnd(0, 9) == 0 ? "+" : "") + to_string(x->num);  // sometimes a unary plus
    if (x->kind == '~') {
        const Node *c = x->l.get();
        bool need = c->kind != 'n' && c->kind != '~' && c->kind != '^';  // -2^2 = -(2^2) needs none
        return "-" + sp() + wrap(c, need);
    }
    int q = prec(x->kind);
    const Node *a = x->l.get(), *b = x->r.get();
    bool needL, needR;
    if (x->kind == '^') {
        needL = a->kind != 'n';                                     // (-2)^2, (2^3)^2
        needR = !(b->kind == 'n' || b->kind == '~' || b->kind == '^');  // 2^-1 and 2^3^2 need none
    } else {
        auto pr = [](const Node *c) { return c->kind == 'n' ? 9 : prec(c->kind); };
        needL = pr(a) < q;
        needR = pr(b) < q || (pr(b) == q);  // same level on the right: left-associative, so parenthesize
    }
    return wrap(a, needL) + sp() + string(1, x->kind) + sp() + wrap(b, needR);
}

static Mint eval_postfix(const string &post) {
    istringstream in(post);
    vector<Mint> st;
    string w;
    while (in >> w) {
        if (isdigit((unsigned char)w[0])) st.push_back(Mint(stoll(w)));
        else if (w == "~") st.back() = apply_mod('-', Mint(0), st.back());
        else {
            Mint b = st.back();
            st.pop_back();
            st.back() = apply_mod(w[0], st.back(), b);
        }
    }
    assert(st.size() == 1);
    return st[0];
}

static long long ll_eval(const string &s, bool &ok, bool sy) {
    auto apply = [](char op, long long a, long long b) -> long long {
        if (op == '+') return a + b;
        if (op == '-') return a - b;
        if (op == '*') return a * b;
        if (op == '/') return a / b;
        long long r = 1;
        for (long long i = 0; i < b; ++i) r *= a;
        return r;
    };
    bool okt;
    vector<Tok> t = tokenize(s, okt);
    long long v = sy ? eval_sy<long long>(t, apply, ok) : eval_rd<long long>(t, apply, ok);
    ok = ok && okt;
    return v;
}

int main() {
    // fixed cases: precedence, associativity, unary signs, the worked example, errors
    struct Case { const char *s; long long v; bool ok; };
    const Case cases[] = {
        {"7 - 2 * (1 + 2) ^ 2 - 3", -14, true}, {"5 - 3 - 2", 0, true}, {"100 / 10 / 5", 2, true},
        {"2 ^ 3 ^ 2", 512, true}, {"(2 ^ 3) ^ 2", 64, true}, {"-2 ^ 2", -4, true}, {"(-2) ^ 2", 4, true},
        {"2 ^ -0", 1, true}, {"--3", 3, true}, {"-4--2", -2, true}, {"+5", 5, true}, {"2*-3", -6, true},
        {"1+2*3", 7, true}, {"(1+2)*3", 9, true}, {"  42  ", 42, true}, {"((((1))))", 1, true},
        {"", 0, false}, {"(", 0, false}, {")", 0, false}, {"1 +", 0, false}, {"* 2", 0, false},
        {"(1 + 2", 0, false}, {"1 + 2)", 0, false}, {"1 2", 0, false}, {"()", 0, false}, {"3 (1)", 0, false},
        {"2 x 3", 0, false}, {"1 ** 2", 0, false}, {"1234567890123456789", 0, false},
    };
    for (const Case &c : cases) {
        for (int sy = 0; sy < 2; ++sy) {
            bool ok;
            long long v = ll_eval(c.s, ok, sy);
            if (ok != c.ok || (ok && v != c.v)) {
                fprintf(stderr, "case \"%s\" (%s): got ok=%d v=%lld\n", c.s, sy ? "sy" : "rd", ok, v);
                return 1;
            }
        }
    }
    {
        bool ok, okt;
        string post = to_postfix(tokenize("7 - 2 * (1 + 2) ^ 2 - 3", okt), ok);
        assert(ok && okt && post == "7 2 1 2 + 2 ^ * - 3 -");
    }

    // random trees: three evaluators against the tree
    for (int it = 0; it < 30000; ++it) {
        auto root = build(rnd(0, 6));
        string s = sp() + show(root.get()) + sp();
        bool okt, ok1, ok2, ok3;
        vector<Tok> t = tokenize(s, okt);
        Mint want = value(root.get());
        Mint a = eval_rd<Mint>(t, apply_mod, ok1);
        Mint b = eval_sy<Mint>(t, apply_mod, ok2);
        string post = to_postfix(t, ok3);
        if (!okt || !ok1 || !ok2 || !ok3 || a.v != want.v || b.v != want.v || eval_postfix(post).v != want.v) {
            fprintf(stderr, "tree mismatch on \"%s\": want %lld, rd %lld, sy %lld\n", s.c_str(), want.v, a.v, b.v);
            return 1;
        }
    }

    // random token soups: both parsers agree on validity and, when valid, on the value
    const string alphabet = "0123456789+-*/^()  ";
    int valid = 0;
    for (int it = 0; it < 200000; ++it) {
        int len = rnd(1, 9);
        string s;
        for (int i = 0; i < len; ++i) s += alphabet[rnd(0, (int)alphabet.size() - 1)];
        bool okt, ok1, ok2;
        vector<Tok> t = tokenize(s, okt);
        Mint a = eval_rd<Mint>(t, apply_mod, ok1);
        Mint b = eval_sy<Mint>(t, apply_mod, ok2);
        if (ok1 != ok2 || (ok1 && a.v != b.v)) {
            fprintf(stderr, "soup \"%s\": rd ok=%d %lld, sy ok=%d %lld\n", s.c_str(), ok1, a.v, ok2, b.v);
            return 1;
        }
        valid += ok1;
    }
    assert(valid > 10000);

    // deep nesting: the shunting-yard needs no recursion
    {
        string s(200000, '(');
        s += "1";
        s += string(200000, ')');
        bool okt, ok;
        Mint v = eval_sy<Mint>(tokenize(s, okt), apply_mod, ok);
        assert(okt && ok && v.v == 1);
    }
    printf("expression-parser: all tests passed\n");
    return 0;
}
