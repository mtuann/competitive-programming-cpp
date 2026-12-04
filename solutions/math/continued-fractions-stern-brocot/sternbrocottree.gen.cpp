// Test generator for Library Checker Stern-Brocot Tree: T, then T queries ENCODE_PATH a b, DECODE_PATH k c n ...,
// LCA a b c d, ANCESTOR k a b, RANGE a b (reduced fractions, 1 <= a, b <= 10^9, 1 <= k <= 10^9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 10 random queries on reduced fractions with a, b <= 60 (the one-step brute force)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 10^5 queries with a, b up to 10^9; by seed % 3: random fractions; Fibonacci ratios (the
//          longest paths in runs); a/1, 1/b and (n+1)/n (one run of about 10^9 moves; no brute force)
// Edge cases (all values <= 2000, so the brute force is fast):
//   1. the statement sample with ANCESTOR 300 10^9 1 replaced by ANCESTOR 300 1000 1 (10 queries)
//   2. the root: ENCODE_PATH 1 1, DECODE_PATH 0, RANGE 1 1, LCA 1 1 x y, ANCESTOR 1 1 1
//   3. single runs: 1000/1, 1/1000, 2/1, 1/2; ANCESTOR at depth exactly the node's depth and one more
//   4. LCA where one fraction is an ancestor of the other, equal fractions, and paths that split inside a run
//   5. DECODE_PATH with several runs, including a long last run
//   6. Fibonacci ratios (every run has length 1)
//   7. 60 random queries on fractions with a, b <= 2000
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
vector<string> qs;
void add(const string& s) { qs.push_back(s); }
string S(ll v) { return to_string(v); }
pair<ll, ll> frac(ll lim) {
    while (true) {
        ll a = rnd(1, lim), b = rnd(1, lim);
        if (gcd(a, b) == 1) return {a, b};
    }
}
// path of a/b as runs (needed to write DECODE_PATH queries whose answer is small)
vector<pair<char, ll>> runs_of(ll p, ll q) {
    vector<ll> a;
    while (q) a.push_back(p / q), p %= q, swap(p, q);
    a.back()--;
    vector<pair<char, ll>> r;
    for (size_t i = 0; i < a.size(); ++i)
        if (a[i]) r.push_back({i % 2 ? 'L' : 'R', a[i]});
    return r;
}
string decode_query(ll a, ll b) {
    auto r = runs_of(a, b);
    string s = "DECODE_PATH " + S((ll)r.size());
    for (auto [c, n] : r) s += string(" ") + c + " " + S(n);
    return s;
}
void random_query(ll lim, ll klim) {
    auto [a, b] = frac(lim);
    auto [c, d] = frac(lim);
    switch (rng() % 5) {
        case 0: add("ENCODE_PATH " + S(a) + " " + S(b)); break;
        case 1: add(decode_query(a, b)); break;
        case 2: add("LCA " + S(a) + " " + S(b) + " " + S(c) + " " + S(d)); break;
        case 3: add("ANCESTOR " + S(rnd(1, klim)) + " " + S(a) + " " + S(b)); break;
        default: add("RANGE " + S(a) + " " + S(b)); break;
    }
}
bool edge(int c) {
    switch (c) {
        case 1:
            for (string s : {"DECODE_PATH 0", "DECODE_PATH 3 R 2 L 1 R 2", "ENCODE_PATH 1 1", "ENCODE_PATH 5 11", "LCA 2 3 3 5",
                             "LCA 5439 19294 8291 29410", "ANCESTOR 10 1 1", "ANCESTOR 300 1000 1", "RANGE 1 1", "RANGE 11 8"})
                add(s);
            break;
        case 2:
            for (string s : {"ENCODE_PATH 1 1", "DECODE_PATH 0", "RANGE 1 1", "LCA 1 1 7 3", "LCA 7 3 1 1", "LCA 1 1 1 1", "ANCESTOR 1 1 1"}) add(s);
            break;
        case 3:
            for (string s : {"ENCODE_PATH 1000 1", "ENCODE_PATH 1 1000", "ENCODE_PATH 2 1", "ENCODE_PATH 1 2", "RANGE 1000 1", "RANGE 1 1000",
                             "ANCESTOR 999 1000 1", "ANCESTOR 1000 1000 1", "ANCESTOR 1 2 1", "ANCESTOR 2 2 1", "ANCESTOR 999 1 1000"})
                add(s);
            break;
        case 4:
            for (string s : {"LCA 3 5 2 3", "LCA 2 3 3 5", "LCA 13 8 13 8", "LCA 5 1 7 1", "LCA 1 5 1 7", "LCA 1000 1 999 1",
                             "LCA 7 2 11 3", "LCA 3 4 4 5", "LCA 1999 2000 2000 1999"})
                add(s);
            break;
        case 5:
            for (string s : {"DECODE_PATH 1 R 1999", "DECODE_PATH 1 L 1999", "DECODE_PATH 2 R 3 L 400", "DECODE_PATH 4 L 1 R 1 L 1 R 1",
                             "DECODE_PATH 3 L 2 R 6 L 7"})
                add(s);
            break;
        case 6: {
            ll f[20] = {1, 1};
            for (int i = 2; i < 20; ++i) f[i] = f[i - 1] + f[i - 2];
            for (int i = 2; i < 17; ++i) {
                add("ENCODE_PATH " + S(f[i]) + " " + S(f[i - 1]));
                add("RANGE " + S(f[i - 1]) + " " + S(f[i]));
                add("ANCESTOR " + S(i - 1) + " " + S(f[i]) + " " + S(f[i - 1]));
                add("LCA " + S(f[i]) + " " + S(f[i - 1]) + " " + S(f[i + 1]) + " " + S(f[i]));
                add(decode_query(f[i - 1], f[i]));
            }
            break;
        }
        case 7:
            for (int i = 0; i < 60; ++i) random_query(2000, 50);
            break;
        default: return false;
    }
    return true;
}
int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        if (!edge((int)seed)) return 3;
    } else if (mode == "max") {
        const ll M = 1000000000;
        ll f[50] = {1, 1};
        for (int i = 2; i < 50; ++i) f[i] = f[i - 1] + f[i - 2];
        for (int i = 0; i < 100000; ++i) {
            if (seed % 3 == 0) {
                random_query(M, M);
            } else if (seed % 3 == 1) {
                int j = (int)rnd(30, 43);  // f[43] = 701408733 <= 10^9
                ll a = f[j], b = f[j - 1];
                if (rng() & 1) swap(a, b);
                switch (rng() % 4) {
                    case 0: add("ENCODE_PATH " + S(a) + " " + S(b)); break;
                    case 1: add(decode_query(a, b)); break;
                    case 2: add("LCA " + S(a) + " " + S(b) + " " + S(f[j - 1]) + " " + S(f[j - 2])); break;
                    default: add("ANCESTOR " + S(rnd(1, 45)) + " " + S(a) + " " + S(b)); break;
                }
            } else {
                ll n = rnd(M - 1000, M - 1);
                switch (rng() % 5) {
                    case 0: add("ENCODE_PATH " + S(n) + " 1"); break;
                    case 1: add("DECODE_PATH 2 L 1 R " + S(n - 1)); break;  // (n + ...)/... stays <= 10^9
                    case 2: add("LCA " + S(n + 1) + " " + S(n) + " " + S(n) + " " + S(n - 1)); break;
                    case 3: add("ANCESTOR " + S(rnd(1, M)) + " " + S(n) + " 1"); break;
                    default: add("RANGE 1 " + S(n)); break;
                }
            }
        }
    } else {
        int t = (int)rnd(1, 10);
        for (int i = 0; i < t; ++i) random_query(60, 70);
    }
    printf("%zu\n", qs.size());
    for (auto& s : qs) printf("%s\n", s.c_str());
    return 0;
}
