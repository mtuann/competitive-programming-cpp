// Test generator for Skiplist Dictionary (q <= 2e5, 0 <= x <= 1e9; ops + - ? C F).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  q <= 25, keys from 0..12 (many duplicates and misses) or, for odd seeds, from 0..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    q = 2e5; shape by seed % 4: 0 random over 0..1e9; 1 1e5 increasing inserts, then queries;
//          2 keys 0..1000, heavy insert / erase churn; 3 decreasing inserts, then the smallest erased one by one
// Edge cases:
//   1. every query on an empty set (?, C, F, and - of a missing key)
//   2. insert of a present key, erase of a missing key, erase twice
//   3. the bounds 0 and 1e9: F 0, C 0, C 1e9, F 1e9, C 1e9 after erasing 1e9
//   4. fill, erase everything (the levels shrink), query, fill again
//   5. increasing inserts with C / F between consecutive keys
//   6. decreasing inserts, then the largest erased again and again (found with F 1e9)
//   7. C x and F x when x is present, and when x is just above / below a key
//   8. the statement sample
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Op { char t; long long x; };
void print(const vector<Op>& ops) {
    string s = to_string(ops.size()) + "\n";
    for (auto& o : ops) s += string(1, o.t) + " " + to_string(o.x) + "\n";
    fwrite(s.data(), 1, s.size(), stdout);
}
const long long MX = 1000000000;
char query() { return "?CF"[rng() % 3]; }

bool edge(int c) {
    vector<Op> o;
    switch (c) {
        case 1: o = {{'?', 5}, {'C', 0}, {'F', MX}, {'-', 5}, {'C', 5}, {'F', 0}}; break;
        case 2: o = {{'+', 7}, {'+', 7}, {'-', 3}, {'?', 7}, {'-', 7}, {'-', 7}, {'?', 7}, {'C', 0}, {'+', 7}, {'F', MX}}; break;
        case 3: o = {{'+', 0}, {'+', MX}, {'F', 0}, {'C', 0}, {'C', MX}, {'F', MX}, {'F', MX - 1}, {'C', 1}, {'-', MX}, {'C', MX}, {'F', MX}, {'-', 0}, {'F', MX}}; break;
        case 4:
            for (int i = 1; i <= 6; ++i) o.push_back({'+', i * 10});
            for (int i : {30, 10, 60, 20, 50, 40}) o.push_back({'-', i});
            o.insert(o.end(), {{'?', 30}, {'C', 0}, {'F', MX}, {'+', 25}, {'C', 0}, {'F', MX}, {'+', 5}, {'F', 24}});
            break;
        case 5:
            for (int i = 1; i <= 8; ++i) o.push_back({'+', i * 3}), o.push_back({'C', i * 3 - 1}), o.push_back({'F', i * 3 - 1});
            break;
        case 6:
            for (int i = 8; i >= 1; --i) o.push_back({'+', i * 5});
            for (int i = 8; i >= 1; --i) o.push_back({'F', MX}), o.push_back({'-', i * 5});
            o.push_back({'F', MX});
            break;
        case 7: o = {{'+', 10}, {'+', 20}, {'+', 30}, {'C', 20}, {'F', 20}, {'C', 21}, {'F', 21}, {'C', 19}, {'F', 19}, {'C', 31}, {'F', 9}, {'?', 21}}; break;
        case 8: o = {{'+', 10}, {'+', 30}, {'+', 20}, {'?', 20}, {'C', 21}, {'F', 21}, {'-', 20}, {'F', 25}, {'C', 31}}; break;
        default: return false;
    }
    print(o);
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Op> ops;
    if (mode == "max") {
        const int Q = 200000;
        int shape = seed % 4;
        if (shape == 0) {
            for (int k = 0; k < Q; ++k) {
                int t = rng() % 5;
                ops.push_back({t < 2 ? '+' : t == 2 ? '-' : query(), rnd(0, MX)});
            }
        } else if (shape == 1) {
            for (int k = 0; k < Q / 2; ++k) ops.push_back({'+', (long long)k * 9000 + rnd(0, 8999)});
            while ((int)ops.size() < Q) ops.push_back({query(), rnd(0, MX)});
        } else if (shape == 2) {
            for (int k = 0; k < Q; ++k) {
                int t = rng() % 4;
                ops.push_back({t == 0 ? '+' : t == 1 ? '-' : query(), rnd(0, 1000)});
            }
        } else {
            for (int k = Q / 2; k >= 1; --k) ops.push_back({'+', (long long)k * 9000});
            for (int k = 1; (int)ops.size() + 1 < Q; ++k) ops.push_back({'C', 0}), ops.push_back({'-', (long long)k * 9000});
        }
    } else {
        int q = rnd(1, 25);
        long long hi = seed % 2 ? MX : 12;
        for (int k = 0; k < q; ++k) {
            int t = rng() % 6;
            ops.push_back({t < 2 ? '+' : t == 2 ? '-' : query(), rnd(0, hi)});
        }
    }
    print(ops);
    return 0;
}
