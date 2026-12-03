// Checker for Codeforces 165E Compatible Numbers: any valid partner is accepted.
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// For every i the answer must be -1 exactly when no array value z has a_i & z = 0, and otherwise a
// value that occurs in the array with a_i & ans = 0. Existence is decided independently of both
// outputs: cnt[m] = number of array values that are submasks of m (an SOS sum over 22 bits), so
// a_i has a partner iff cnt[full ^ a_i] > 0. The brute output is not needed (max tests pass none).
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int fail(const string &why) {
    cerr << "WRONG: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), so(argv[2]);
    const int BITS = 22, FULL = (1 << BITS) - 1;
    int n;
    in >> n;
    vector<int> a(n);
    vector<int> cnt(1 << BITS, 0);
    vector<char> present(1 << BITS, 0);
    for (int &x : a) in >> x, cnt[x]++, present[x] = 1;
    for (int b = 0; b < BITS; ++b)
        for (int m = 0; m <= FULL; ++m)
            if (m >> b & 1) cnt[m] += cnt[m ^ (1 << b)];
    for (int i = 0; i < n; ++i) {
        long long ans;
        if (!(so >> ans)) return fail("only " + to_string(i) + " answers");
        bool exists = cnt[FULL ^ a[i]] > 0;
        if (ans == -1) {
            if (exists) return fail("answer " + to_string(i + 1) + " is -1 but a partner exists");
            continue;
        }
        if (ans < 1 || ans > FULL || !present[ans]) return fail("answer " + to_string(i + 1) + " is not in the array");
        if ((a[i] & ans) != 0) return fail("answer " + to_string(i + 1) + " is not compatible");
    }
    string extra;
    if (so >> extra) return fail("extra output");
    return 0;
}
