// Test generator for Lucky Tickets (Codeforces 1096G): n k, then k distinct digits;
// 2 <= n <= 200000 (n even), 1 <= k <= 10, 0 <= d_i <= 9.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 30 even, k random distinct digits
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 200000; by seed % 3: all 10 digits; digits {0, 9} only; 3 random digits
// Edge cases:
//   1-4. the four samples
//   5. n = 2, k = 10: 10 lucky tickets (two equal digits)
//   6. only the digit 0: the single ticket 00...0
//   7. digits {0, 9}, n = 2: 2 tickets
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string line(const vector<long long>& v) {
    string s;
    for (size_t i = 0; i < v.size(); ++i) s += to_string(v[i]) + (i + 1 < v.size() ? " " : "");
    return s + "\n";
}

void print(int n, const vector<long long>& d) { fputs((to_string(n) + " " + to_string(d.size()) + "\n" + line(d)).c_str(), stdout); }

vector<long long> random_digits(int k) {
    vector<long long> all = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9};
    for (int i = 9; i > 0; --i) swap(all[i], all[rnd(0, i)]);
    return vector<long long>(all.begin(), all.begin() + k);
}

bool edge(int e) {
    switch (e) {
        case 1: print(4, {1, 8}); break;
        case 2: print(20, {6}); break;
        case 3: print(10, {6, 1, 4, 0, 3}); break;
        case 4: print(1000, {5, 4, 0, 1, 8, 3, 2}); break;
        case 5: print(2, {0, 1, 2, 3, 4, 5, 6, 7, 8, 9}); break;
        case 6: print(8, {0}); break;
        case 7: print(2, {0, 9}); break;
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
        int shape = (int)(seed % 3);
        print(200000, shape == 0 ? random_digits(10) : shape == 1 ? vector<long long>{0, 9} : random_digits(3));
        return 0;
    }
    print(2 * (int)rnd(1, 15), random_digits((int)rnd(1, 10)));
}
