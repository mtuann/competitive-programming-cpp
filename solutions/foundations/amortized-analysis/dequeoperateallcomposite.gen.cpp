// Test generator for Library Checker deque_operate_all_composite (Q <= 5e5, 1 <= a < 998244353, 0 <= b, x < 998244353,
// pops only on a non-empty sequence).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints Q, then Q lines "0 a b", "1 a b", "2", "3" or "4 x".
//   small  Q <= 16; values in 1..3 (readable, many equal maps) or the full range
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    Q = 5e5; shape by seed % 4: 0 random, 1 alternating pops (push 250 000 at the back, then pop front, pop back,
//          ... : the input that makes "move everything" quadratic), 2 one side only (push front, pop back: every split
//          has k = 1 or moves half of a long stack), 3 sawtooth (blocks of pushes at both ends, then pops down to one)
// Edge cases:
//   1. official example 00 (answers 17 25 7)
//   2. official example 01: a question on the empty sequence (answer x = 1333)
//   3. order matters: (2, 0) at the front of (1, 1) gives 2x + 1, at the back 2x + 2
//   4. pop front with only back pushes: the split moves ceil(k/2) = 2 of k = 3; then the questions
//   5. pop back with only front pushes (the mirror split)
//   6. pops down to empty from both ends, a question (x), then pushes again
//   7. alternating pops from both ends on 7 maps, a question after each pop
//   8. values 998244352 everywhere (products near 1e18 must be reduced before the next multiply)
//   9. one map: push front, pop back; push back, pop front (split with k = 1 in both directions)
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
void pf(long long a, long long b) { qs.push_back("0 " + to_string(a) + " " + to_string(b)); ++sz; }
void pb(long long a, long long b) { qs.push_back("1 " + to_string(a) + " " + to_string(b)); ++sz; }
void popf() { qs.push_back("2"); --sz; }
void popb() { qs.push_back("3"); --sz; }
void ask(long long x) { qs.push_back("4 " + to_string(x)); }
void print() {
    cout << qs.size() << '\n';
    for (auto &s : qs) cout << s << '\n';
}

bool edge(int c) {
    const long long M = MOD - 1;
    switch (c) {
        case 1: pb(4, 5); ask(3); pf(2, 1); ask(2); popb(); ask(3); break;
        case 2: ask(1333); break;
        case 3: pb(1, 1); pf(2, 0); ask(5); popf(); pb(2, 0); ask(5); break;
        case 4: pb(2, 1); pb(3, 2); pb(5, 3); popf(); ask(1); ask(0); popf(); ask(1); break;
        case 5: pf(2, 1); pf(3, 2); pf(5, 3); popb(); ask(1); ask(0); popb(); ask(1); break;
        case 6: pb(3, 4); pf(5, 6); popb(); popf(); ask(7); pf(2, 2); ask(7); popb(); pb(3, 3); ask(7); break;
        case 7:
            for (int i = 0; i < 7; ++i) pb(i + 2, i);
            for (int i = 0; i < 7; ++i) { if (i % 2) popb(); else popf(); ask(10); }
            break;
        case 8: for (int i = 0; i < 5; ++i) { pb(M, M); pf(M, M); } ask(M); popf(); ask(M); popb(); popb(); ask(M); break;
        case 9: pf(3, 1); popb(); ask(4); pb(5, 2); popf(); ask(4); pb(2, 2); ask(4); break;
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
    auto push_any = [&](long long hi) {
        if (rnd(0, 1)) pf(rnd(1, hi), rnd(0, hi));
        else pb(rnd(1, hi), rnd(0, hi));
    };
    if (mode == "max") {
        const int Q = 500000;
        const long long H = MOD - 1;
        int shape = seed % 4;
        if (shape == 1) {
            for (int i = 0; i < Q / 2; ++i) pb(rnd(1, H), rnd(0, H));
            for (int i = 0; (int)qs.size() < Q; ++i) {
                if (sz > 0 && i % 3 != 2) { if (i % 2) popb(); else popf(); }
                else ask(rnd(0, H));
            }
        } else if (shape == 2) {
            while ((int)qs.size() < Q) {
                int block = (int)rnd(1, 3000);
                for (int i = 0; i < block && (int)qs.size() < Q; ++i) pf(rnd(1, H), rnd(0, H));
                while (sz > 0 && (int)qs.size() < Q) { popb(); if (rnd(0, 9) == 0 && (int)qs.size() < Q) ask(rnd(0, H)); }
            }
        } else if (shape == 3) {
            while ((int)qs.size() < Q) {
                int block = (int)rnd(1, 2000);
                for (int i = 0; i < block && (int)qs.size() < Q; ++i) push_any(H);
                while (sz > 1 && (int)qs.size() < Q) { if (rnd(0, 1)) popf(); else popb(); }
                for (int i = 0; i < 3 && (int)qs.size() < Q; ++i) ask(rnd(0, H));
            }
        } else {
            while ((int)qs.size() < Q) {
                int k = (int)rnd(0, 4);
                if (k <= 1) push_any(H);
                else if (k == 2 && sz > 0) popf();
                else if (k == 3 && sz > 0) popb();
                else ask(rnd(0, H));
            }
        }
    } else {
        int q = (int)rnd(1, 16);
        long long hi = rnd(0, 1) ? 3 : MOD - 1;
        for (int i = 0; i < q; ++i) {
            int k = (int)rnd(0, 4);
            if (k <= 1) push_any(hi);
            else if (k == 2 && sz > 0) popf();
            else if (k == 3 && sz > 0) popb();
            else ask(rnd(0, hi));
        }
    }
    print();
    return 0;
}
