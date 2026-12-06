// Test generator for Codeforces 528D Fuzzy Search: |S| |T| k, then S, then T, letters A C G T,
// 1 <= |T| <= |S| <= 200000, 0 <= k <= 200000.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  |S| <= 12, |T| <= |S|, k <= 4; by seed % 3: all four letters, only A and C (many hits),
//          or T cut out of S (at least one exact occurrence)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    |S| = |T| or |S| = 200000 with: random letters and k = 0..3; k = 200000 (every letter
//          present is near every position); |T| = 1; |T| = |S| = 200000 (one candidate position);
//          S = T = all 'A' with |T| = 100000 (answer 100001)
// Edge cases:
//   1. the statement sample (answer 3)
//   2. |S| = |T| = 1, equal letters (answer 1)
//   3. |S| = |T| = 1, different letters, k = 5 (answer 0)
//   4. k = 0: ordinary matching, overlapping occurrences (AAAA in AAAAAA: 3)
//   5. k larger than |S| (k = 200000): T occurs everywhere iff every letter of T appears in S
//   6. a letter of T missing from S (answer 0)
//   7. |T| = |S| with k = 1 (only position 1 can match)
//   8. the window clipped at both ends of S (the letter is only at S[1] and S[|S|])
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const string& s, const string& t, int k) { printf("%zu %zu %d\n%s\n%s\n", s.size(), t.size(), k, s.c_str(), t.c_str()); }
string randstr(int len, const string& sigma) {
    string r(len, 'A');
    for (auto& c : r) c = sigma[rnd(0, (long long)sigma.size() - 1)];
    return r;
}

bool edge(int c) {
    switch (c) {
        case 1: print("AGCAATTCAT", "ACAT", 1); break;
        case 2: print("G", "G", 0); break;
        case 3: print("G", "C", 5); break;
        case 4: print("AAAAAA", "AAAA", 0); break;
        case 5: print("ACGTTTGCA", "TTTTCC", 200000); break;
        case 6: print("ACACACAC", "AG", 3); break;
        case 7: print("CATG", "ATGC", 1); break;
        case 8: print("GAAAAAAG", "GGGGGG", 1); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200000, shape = (int)(seed % 5);
        if (shape == 0) { string s = randstr(n, "ACGT"); print(s, randstr(100000, "ACGT"), (int)rnd(0, 3)); }
        else if (shape == 1) { print(randstr(n, "ACGT"), randstr(150000, "ACGT"), 200000); }
        else if (shape == 2) { print(randstr(n, "ACGT"), "T", 0); }
        else if (shape == 3) { string s = randstr(n, "AC"); string t = s; t[n / 2] = t[n / 2] == 'A' ? 'C' : 'A'; print(s, t, 2); }
        else print(string(n, 'A'), string(100000, 'A'), 0);
        return 0;
    }
    int n = (int)rnd(1, 12), m = (int)rnd(1, n), k = (int)rnd(0, 4);
    int shape = (int)(seed % 3);
    string s = randstr(n, shape == 1 ? "AC" : "ACGT");
    string t = shape == 2 ? s.substr(rnd(0, n - m), m) : randstr(m, shape == 1 ? "AC" : "ACGT");
    print(s, t, k);
}
