// Checker for Codeforces Gym 102156D Pick Your Own Nim: any winning pick is accepted.
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// The solution prints -1 or m heap sizes. A pick is accepted iff the i-th size occurs in box i and
// Alice's n sizes plus the m picked sizes are linearly independent over GF(2) (every nonempty
// subset has a nonzero xor, so Bob, moving first, wins). With a brute output, -1 must agree with
// the brute force's -1. For max tests (<brute-out> empty) a -1 cannot be verified and is accepted;
// a pick is still fully validated.
#include <algorithm>
#include <array>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;
using u64 = uint64_t;

int fail(const string &why) {
    cerr << "WRONG: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), so(argv[2]), bo(argv[3]);
    int n, m;
    in >> n;
    vector<u64> all(n);
    for (u64 &v : all) in >> v;
    in >> m;
    vector<vector<u64>> boxes(m);
    for (auto &box : boxes) {
        int k;
        in >> k;
        box.resize(k);
        for (u64 &v : box) in >> v;
    }
    string first, brute_first;
    if (!(so >> first)) return fail("empty output");
    bool have_brute = static_cast<bool>(bo >> brute_first);
    if (first == "-1") {
        string extra;
        if (so >> extra) return fail("output after -1");
        if (have_brute && brute_first != "-1") return fail("printed -1, but a winning pick exists");
        return 0;
    }
    if (have_brute && brute_first == "-1") return fail("printed a pick, the brute force says -1");
    vector<string> tok{first};
    for (string t; so >> t;) tok.push_back(t);
    if ((int)tok.size() != m) return fail("expected " + to_string(m) + " sizes, got " + to_string(tok.size()));
    for (int i = 0; i < m; ++i) {
        u64 v;
        try {
            size_t used;
            v = stoull(tok[i], &used);
            if (used != tok[i].size()) throw 0;
        } catch (...) {
            return fail("not a number: " + tok[i]);
        }
        if (find(boxes[i].begin(), boxes[i].end(), v) == boxes[i].end())
            return fail("box " + to_string(i + 1) + " has no heap of size " + tok[i]);
        all.push_back(v);
    }
    array<u64, 64> basis{};
    for (u64 v : all) {
        for (int bit = 63; bit >= 0 && v; --bit) {
            if (!(v >> bit & 1)) continue;
            if (!basis[bit]) { basis[bit] = v; break; }
            v ^= basis[bit];
        }
        if (!v) return fail("some nonempty subset of the heaps has xor 0 (Alice wins)");
    }
    return 0;
}
