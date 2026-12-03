// Test generator for CSES 2106 Repeating Substring (1 <= n <= 1e5, letters a-z).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints one string.
//   small  length 1..16 over "ab", "abc" or 5 letters; half of the time a random block is copied to a
//          second place (possibly overlapping), so long answers and -1 both occur
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 5: 0 a^n (answer a^(n-1): Kasai's h stays high, the cyclic-shift
//          classes need every round), 1 random "ab", 2 random a-z (short answer), 3 the Fibonacci word
//          (many long repeats), 4 random a-z with one block of 30000 copied (one long answer)
// Edge cases:
//   1. n = 1 (-1)                              2. all letters different (-1)
//   3. all letters equal (overlapping answer)  4. the official sample (cabababc -> abab)
//   5. banana (worked example: ana, overlapping)
//   6. two different answers of the same length (several valid)
//   7. the answer is a suffix of s              8. the answer is a prefix and occurs once more inside
//   9. 26 different letters (-1 at the largest n with no repeat)
//   10. bbabbab: stopping the doubling one round early (while 2 * len < n) leaves the suffixes bbabbab
//       and bbab (same first 4 letters) unordered, and the answer becomes babb, which occurs once
//   11. aaaa: sorting the cyclic shifts of s without the sentinel (all four are equal) prints aa
//   12. aabaaba: a counting sort that is not stable (placing from the front) prints abaa
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string word(int len, int sigma) {
    string w(len, 'a');
    for (auto &c : w) c = char('a' + rnd(0, sigma - 1));
    return w;
}

bool edge(int k) {
    const char *cases[] = {"a", "abcdef", "aaaaaa", "cabababc", "banana", "abxcdyabzcd", "zyxabcwvabc", "abcdxyzabcd", "abcdefghijklmnopqrstuvwxyz", "bbabbab", "aaaa", "aabaaba"};
    if (k < 1 || k > 12) return false;
    cout << cases[k - 1] << '\n';
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000;
        int shape = (int)(seed % 5);
        string s;
        if (shape == 0) s = string(N, 'a');
        else if (shape == 1) s = word(N, 2);
        else if (shape == 2) s = word(N, 26);
        else if (shape == 3) {
            string a = "a", b = "ab";
            while ((int)b.size() < N) {
                string c = b + a;
                a = b, b = c;
            }
            s = b.substr(0, N);
        } else {
            s = word(N, 26);
            int len = 30000, from = (int)rnd(0, N - len), to = (int)rnd(0, N - len);
            string block = s.substr(from, len);
            s.replace(to, len, block);
        }
        cout << s << '\n';
        return 0;
    }
    int sig[] = {2, 3, 5};
    int sigma = sig[rnd(0, 2)], n = (int)rnd(1, 16);
    string s = word(n, sigma);
    if (rnd(0, 1) && n >= 3) {  // copy a block
        int len = (int)rnd(1, n - 1), from = (int)rnd(0, n - len), to = (int)rnd(0, n - len);
        string block = s.substr(from, len);
        s.replace(to, len, block);
    }
    cout << s << '\n';
    return 0;
}
