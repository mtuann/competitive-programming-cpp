// Test generator for Kattis Bracket Sequence: n tokens (1 <= n <= 3e5), each "(", ")" or an integer
// 0 <= x < 1e9+7, forming a bracket sequence in which every pair of parentheses contains at least one token.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then the tokens on one line.
//   small  n <= 14, small values (0..9) or large ones (near 1e9+7)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n close to 3e5; shape by seed % 4: 0 random nesting, 1 one chain nested 149999 deep around a
//          single number (recursion depth of a recursive parser), 2 flat: 3e5 numbers added,
//          3 a comb: ( x ( x ( x ... ) ) ) with large values (products at every second level)
// Edge cases:
//   1-6. the six official samples
//   7. a single number 0
//   8. a single number 1000000006
//   9. ( 1000000006 1000000006 ) = (-1)(-1) = 1
//  10. ( ( ( 5 ) ) ): one number through three levels
//  11. ( 0 ) ( 0 ) ( 0 ): products that are 0, then a sum
//  12. 1000 nested levels around 2 3 (depth parity decides + or *)
//  13. ( ( 1 1 ) ( 1 1 ) ): 2 * 2 = 4 inside a sum
//  14. many big products: ( 999999999 999999999 ... ) (30 factors)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long MOD = 1'000'000'007;

void print(const vector<string> &t) {
    printf("%d\n", (int)t.size());
    for (size_t i = 0; i < t.size(); ++i) printf("%s%c", t[i].c_str(), i + 1 == t.size() ? '\n' : ' ');
}

bool big = false;
string value() { return to_string(big ? rnd(MOD - 20, MOD - 1) : rnd(0, 9)); }

// a random sequence of exactly `len` tokens (len >= 1) that is a valid group body
void body(int len, vector<string> &t) {
    while (len > 0) {
        if (len >= 3 && rnd(0, 2) == 0) {
            int inner = (int)rnd(1, len - 2);
            t.push_back("(");
            body(inner, t);
            t.push_back(")");
            len -= inner + 2;
        } else {
            t.push_back(value());
            --len;
        }
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed * 998244353ULL + 5);
    if (mode == "edge") {
        vector<vector<string>> edges = {
            {"2", "3"},
            {"(", "2", "(", "2", "1", ")", ")", "3"},
            {"(", "12", "3", ")"},
            {"(", "2", ")", "(", "3", ")"},
            {"(", "(", "2", "3", ")", ")"},
            {"1", "(", "0", "(", "583920", "(", "2839", "82", ")", ")", ")"},
            {"0"},
            {"1000000006"},
            {"(", "1000000006", "1000000006", ")"},
            {"(", "(", "(", "5", ")", ")", ")"},
            {"(", "0", ")", "(", "0", ")", "(", "0", ")"},
            {},
            {"(", "(", "1", "1", ")", "(", "1", "1", ")", ")"},
            {},
        };
        if (seed < 1 || seed > (long long)edges.size()) return 3;
        vector<string> t = edges[seed - 1];
        if (seed == 12) {
            for (int i = 0; i < 1000; ++i) t.push_back("(");
            t.push_back("2"), t.push_back("3");
            for (int i = 0; i < 1000; ++i) t.push_back(")");
        }
        if (seed == 14) {
            t.push_back("(");
            for (int i = 0; i < 30; ++i) t.push_back("999999999");
            t.push_back(")");
        }
        print(t);
        return 0;
    }
    vector<string> t;
    if (mode == "max") {
        const int N = 300000;
        int shape = (int)(seed % 4);
        big = true;
        if (shape == 0) {
            body(N, t);
        } else if (shape == 1) {
            int k = (N - 1) / 2;  // 149999
            for (int i = 0; i < k; ++i) t.push_back("(");
            t.push_back(value());
            for (int i = 0; i < k; ++i) t.push_back(")");
        } else if (shape == 2) {
            for (int i = 0; i < N; ++i) t.push_back(value());
        } else {
            int k = (N - 1) / 3;  // ( x ( x ... x ) ... ): 3k + 1 tokens
            for (int i = 0; i < k; ++i) t.push_back("("), t.push_back(value());
            t.push_back(value());
            for (int i = 0; i < k; ++i) t.push_back(")");
        }
        print(t);
        return 0;
    }
    big = rnd(0, 3) == 0;
    body((int)rnd(1, 14), t);
    print(t);
    return 0;
}
