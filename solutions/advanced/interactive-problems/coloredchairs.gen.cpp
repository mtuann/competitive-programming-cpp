// Test generator for CSES 3273 Colored Chairs, an interactive problem: 3 <= n <= 2 * 10^5, n odd.
// It prints a test for coloredchairs.interactor.cpp, not the solution's input: n, then the colors as an R/B string.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n odd in 3..21; by seed parity: random colors, or exactly one equal pair at a random place
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 199999 (the largest odd n); by seed % 3: random colors, exactly one equal pair, all one color
// Edge cases:
//   1. the statement's example: n = 5, RBBRB (the only pair is chairs 2, 3)
//   2. n = 3, RRR       3. n = 3, RBR (the only pair is chairs 3, 1)
//   4. n = 199999, the only pair is chairs n, 1     5. n = 199999, the only pair is chairs 1, 2
//   6. n = 199999, the only pair is in the middle   7. n = 131073 = 2^17 + 1, the only pair is chairs n, 1
//   8. n = 5, BRBRR (the only pair is chairs 4, 5)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const string &c) { printf("%d\n%s\n", (int)c.size(), c.c_str()); }

// Colors alternate except that chairs p and p + 1 (chair 1 when p = n) are equal; n odd makes this the only pair.
string one_pair(int n, int p) {
    string c(n, 'R');
    for (int i = 1; i <= n; ++i) c[i - 1] = ((i <= p ? i - 1 : i - 2) % 2) ? 'B' : 'R';
    return c;
}

string random_colors(int n) {
    string c(n, 'R');
    for (char &x : c) x = rnd(0, 1) ? 'B' : 'R';
    return c;
}

bool edge(int k) {
    const int N = 199999;
    switch (k) {
        case 1: print("RBBRB"); break;
        case 2: print("RRR"); break;
        case 3: print("RBR"); break;
        case 4: print(one_pair(N, N)); break;
        case 5: print(one_pair(N, 1)); break;
        case 6: print(one_pair(N, N / 2)); break;
        case 7: print(one_pair(131073, 131073)); break;
        case 8: print("BRBRR"); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 199999;
        int kind = (int)(seed % 3);
        print(kind == 0 ? random_colors(N) : kind == 1 ? one_pair(N, (int)rnd(1, N)) : string(N, 'B'));
        return 0;
    }
    int n = 2 * (int)rnd(1, 10) + 1;
    print(seed % 2 ? random_colors(n) : one_pair(n, (int)rnd(1, n)));
    return 0;
}
