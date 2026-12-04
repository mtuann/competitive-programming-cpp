// Test generator for Library Checker queue_operate_all_composite (Q <= 5e5, 1 <= a < 998244353, 0 <= b, x < 998244353,
// query 1 only on a non-empty sequence).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints Q, then Q lines "0 a b", "1" or "2 x".
//   small  Q <= 14; values in 1..3 (readable, many equal maps) or the full range
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    Q = 5e5; shape by seed % 3: 0 random, 1 "triangle" (push 250 000, then alternate pop and question, so the
//          first pop moves 250 000 maps and later questions read long front suffixes), 2 sawtooth (blocks of pushes,
//          then pops down to one map, each block followed by questions)
// Edge cases:
//   1. official example 00 (answers 17 27 7)
//   2. official example 01: a question on the empty sequence (answer x = 1333)
//   3. order matters: (2, 0) then (1, 1) and (1, 1) then (2, 0) give 2x + 1 and 2x + 2
//   4. pops down to empty, then a question (x), then pushes again
//   5. a pop moves three maps, then a push; the question needs front suffix + back fold in that order
//   6. identity maps (1, 0) only: every answer is x
//   7. values 998244352 everywhere (products near 1e18 must be reduced before the next multiply)
//   8. one map pushed and popped 5 times, questions in between (front stack refilled with one map each time)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long MOD = 998244353;

vector<string> qs;
int sz = 0;
void push(long long a, long long b) { qs.push_back("0 " + to_string(a) + " " + to_string(b)); ++sz; }
void pop() { qs.push_back("1"); --sz; }
void ask(long long x) { qs.push_back("2 " + to_string(x)); }
void print() {
    cout << qs.size() << '\n';
    for (auto &s : qs) cout << s << '\n';
}

bool edge(int c) {
    const long long M = MOD - 1;
    switch (c) {
        case 1: push(4, 5); ask(3); push(2, 1); ask(2); pop(); ask(3); break;
        case 2: ask(1333); break;
        case 3: push(2, 0); push(1, 1); ask(5); pop(); pop(); push(1, 1); push(2, 0); ask(5); break;
        case 4: push(3, 4); push(5, 6); pop(); pop(); ask(7); push(2, 2); ask(7); break;
        case 5: push(2, 1); push(3, 2); push(5, 3); pop(); push(7, 4); ask(1); ask(0); break;
        case 6: for (int i = 0; i < 4; ++i) push(1, 0); ask(9); pop(); ask(0); break;
        case 7: for (int i = 0; i < 5; ++i) push(M, M); ask(M); pop(); ask(M); pop(); pop(); ask(M); break;
        case 8: for (int i = 0; i < 5; ++i) { push(i + 2, i); ask(10); pop(); ask(10); } break;
        default: return false;
    }
    print();
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int Q = 500000;
        auto a = [&]() { return rnd(1, MOD - 1); };
        auto v = [&]() { return rnd(0, MOD - 1); };
        int shape = seed % 3;
        if (shape == 1) {
            for (int i = 0; i < Q / 2; ++i) push(a(), v());
            while ((int)qs.size() < Q) {
                if (sz > 0 && qs.size() % 2) pop();
                else ask(v());
            }
        } else if (shape == 2) {
            while ((int)qs.size() < Q) {
                int block = (int)rnd(1, 2000);
                for (int i = 0; i < block && (int)qs.size() < Q; ++i) push(a(), v());
                while (sz > 1 && (int)qs.size() < Q) pop();
                for (int i = 0; i < 3 && (int)qs.size() < Q; ++i) ask(v());
            }
        } else {
            while ((int)qs.size() < Q) {
                int k = (int)rnd(0, 2);
                if (k == 0) push(a(), v());
                else if (k == 1 && sz > 0) pop();
                else ask(v());
            }
        }
    } else {
        int q = (int)rnd(1, 14);
        long long hi = rnd(0, 1) ? 3 : MOD - 1;
        for (int i = 0; i < q; ++i) {
            int k = (int)rnd(0, 2);
            if (k == 0) push(rnd(1, hi), rnd(0, hi));
            else if (k == 1 && sz > 0) pop();
            else ask(rnd(0, hi));
        }
    }
    print();
    return 0;
}
