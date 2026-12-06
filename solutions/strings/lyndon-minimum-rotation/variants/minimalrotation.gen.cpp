// Test generator for CSES 1110 Minimal Rotation: one line s, 1 <= n <= 10^6, letters a-z.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 20 over 1 to 3 letters; one seed in three is a short block repeated (equal rotations)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^6; by seed % 5: random over a-z; all equal; a^(n-1) b; (ab)^(n/2) with one letter
//          changed near the end; random over {a, b}
// Edge cases (n <= 2000 so the O(n^2) brute force is fast):
//   1. the sample acab -> abac
//   2. one letter: q
//   3. all equal, n = 2000 (every rotation is the answer; the two-pointer method needs its k < n stop)
//   4. periodic (abc)^600 (three distinct rotations, each repeated)
//   5. b a^1999: the answer starts at index 1
//   6. a^1999 b: the string itself
//   7. zyx...a: the answer starts at the last letter
//   8. (aab)^300 aa: the answer starts in the tail (aaaab...)
//   9. a Fibonacci word of length 1597
//  10. (ab)^400 a (ab)^400: two candidate a-runs that agree for a long time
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
        case 1: s = "acab"; break;
        case 2: s = "q"; break;
        case 3: s = string(2000, 'a'); break;
        case 4: for (int q = 0; q < 600; ++q) s += "abc"; break;
        case 5: s = "b" + string(1999, 'a'); break;
        case 6: s = string(1999, 'a') + "b"; break;
        case 7: for (char ch = 'z'; ch >= 'a'; --ch) s += ch; break;
        case 8: for (int q = 0; q < 300; ++q) s += "aab"; s += "aa"; break;
        case 9: s = fib(1597); break;
        case 10: for (int q = 0; q < 400; ++q) s += "ab"; s += "a"; for (int q = 0; q < 400; ++q) s += "ab"; break;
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
        const int N = 1000000;
        int shape = seed % 5;
        if (shape == 0) for (int q = 0; q < N; ++q) s += char('a' + rnd(0, 25));
        else if (shape == 1) s = string(N, 'a');
        else if (shape == 2) s = string(N - 1, 'a') + "b";
        else if (shape == 3) { for (int q = 0; q < N / 2; ++q) s += "ab"; s[N - 3] = 'a'; }
        else for (int q = 0; q < N; ++q) s += char('a' + rnd(0, 1));
    } else {
        int n = rnd(1, 20), sigma = rnd(1, 3);
        if (seed % 3 == 0) {
            string block;
            int p = rnd(1, 4);
            for (int q = 0; q < p; ++q) block += char('a' + rnd(0, sigma - 1));
            while ((int)s.size() < n) s += block;
            s.resize(n);
        } else
            for (int q = 0; q < n; ++q) s += char('a' + rnd(0, sigma - 1));
    }
    printf("%s\n", s.c_str());
    return 0;
}
