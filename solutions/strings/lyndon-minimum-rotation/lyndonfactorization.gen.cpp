// Test generator for Library Checker Lyndon Factorization: one line S, 1 <= |S| <= 5 * 10^5, lowercase.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  |S| <= 30 over 1 to 3 letters; one seed in three is a short block repeated with one letter changed
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |S| = 5 * 10^5; by seed % 5: random over a-z; all equal; a Fibonacci word; (a^k b) blocks with
//          growing k (many restarts of the outer loop); random over {a, b}
// Edge cases (|S| <= 300 so the O(n^3) brute force is fast):
//   1. the first sample babaabaab (b | ab | aab | aab)
//   2. the second sample ababacaca (ababacac | a)
//   3. one letter: z
//   4. all equal, n = 300: 300 factors "a" (the second loop must emit every copy)
//   5. strictly decreasing zyx...a: 26 one-letter factors
//   6. strictly increasing abc...z: one factor
//   7. a^299 b: one factor (the whole string is Lyndon)
//   8. b a^299: b, then 299 factors "a"
//   9. (aab)^40 aa: 40 copies of aab, then a | a (the tail w' = aa is scanned again)
//  10. a Fibonacci word of length 233 (abaababaab...): many equal factors of growing length
//  11. (ab)^50 (aab)^50: the factor ab repeated, then aab repeated
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }
string fib(int n) {
    string a = "a", b = "ab";
    while ((int)b.size() < n) { string c = b + a; a = b; b = c; }
    return b.substr(0, n);
}
bool edge(int c, string &s) {
    switch (c) {
        case 1: s = "babaabaab"; break;
        case 2: s = "ababacaca"; break;
        case 3: s = "z"; break;
        case 4: s = string(300, 'a'); break;
        case 5: for (char ch = 'z'; ch >= 'a'; --ch) s += ch; break;
        case 6: for (char ch = 'a'; ch <= 'z'; ++ch) s += ch; break;
        case 7: s = string(299, 'a') + "b"; break;
        case 8: s = "b" + string(299, 'a'); break;
        case 9: for (int q = 0; q < 40; ++q) s += "aab"; s += "aa"; break;
        case 10: s = fib(233); break;
        case 11: for (int q = 0; q < 50; ++q) s += "ab"; for (int q = 0; q < 50; ++q) s += "aab"; break;
        default: return false;
    }
    return true;
}
int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    string s;
    if (mode == "edge") {
        if (!edge((int)seed, s)) return 3;
    } else if (mode == "max") {
        const int N = 500000;
        int shape = seed % 5;
        if (shape == 0) for (int q = 0; q < N; ++q) s += char('a' + rnd(0, 25));
        else if (shape == 1) s = string(N, 'a');
        else if (shape == 2) s = fib(N);
        else if (shape == 3) { for (int k = 1; (int)s.size() < N; ++k) s += string(k % 50 + 1, 'a') + "b"; s.resize(N); }
        else for (int q = 0; q < N; ++q) s += char('a' + rnd(0, 1));
    } else {
        int n = rnd(1, 30), sigma = rnd(1, 3);
        if (seed % 3 == 0) {
            string block;
            int p = rnd(1, 4);
            for (int q = 0; q < p; ++q) block += char('a' + rnd(0, sigma - 1));
            while ((int)s.size() < n) s += block;
            s.resize(n);
            s[rnd(0, n - 1)] = char('a' + rnd(0, sigma - 1));
        } else
            for (int q = 0; q < n; ++q) s += char('a' + rnd(0, sigma - 1));
    }
    printf("%s\n", s.c_str());
    return 0;
}
