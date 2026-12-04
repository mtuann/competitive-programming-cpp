// Checker for Kattis bottles: ./check <in> <sol-out> <brute-out>. Both outputs are read line by line; words must
// match exactly and numbers may differ by at most 0.01 (the outputs are rounded to two decimals, and the solution's
// Simpson integral and the brute force's exact integral can round a value ending in ...5 to neighboring cents).
// On max tests (<brute-out> empty) it checks the structure only: "Case k: <volume>" lines, then a line of at most
// 8 increasing numbers or "insufficient volume".
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <sstream>
#include <string>
#include <vector>
using namespace std;
int fail(const string& why) { fprintf(stderr, "WA: %s\n", why.c_str()); return 1; }
vector<vector<string>> read_lines(const char* path) {
    vector<vector<string>> out;
    FILE* f = fopen(path, "r");
    if (!f) return out;
    char buf[1 << 16];
    while (fgets(buf, sizeof buf, f)) {
        istringstream is(buf);
        vector<string> tok;
        string t;
        while (is >> t) tok.push_back(t);
        if (!tok.empty()) out.push_back(tok);
    }
    fclose(f);
    return out;
}
bool number(const string& s, double& v) { char* end; v = strtod(s.c_str(), &end); return *end == 0 && !s.empty(); }
int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    auto sol = read_lines(argv[2]), bru = read_lines(argv[3]);
    if (sol.size() % 2) return fail("odd number of lines");
    for (size_t i = 0; i < sol.size(); i += 2) {               // structure
        auto& c = sol[i];
        if (c.size() != 3 || c[0] != "Case" || c[1] != to_string(i / 2 + 1) + ":") return fail("bad case line " + to_string(i + 1));
        auto& m = sol[i + 1];
        if (m.size() == 2 && m[0] == "insufficient" && m[1] == "volume") continue;
        if (m.empty() || m.size() > 8) return fail("bad number of marks on line " + to_string(i + 2));
        double prev = -1e18, v;
        for (auto& t : m) {
            if (!number(t, v) || v <= prev) return fail("marks not increasing numbers on line " + to_string(i + 2));
            prev = v;
        }
    }
    if (bru.empty()) return 0;                                  // max test
    if (bru.size() != sol.size()) return fail("line count differs from the brute force");
    for (size_t i = 0; i < sol.size(); ++i) {
        if (sol[i].size() != bru[i].size()) return fail("token count differs on line " + to_string(i + 1));
        for (size_t j = 0; j < sol[i].size(); ++j) {
            double x, y;
            bool nx = number(sol[i][j], x), ny = number(bru[i][j], y);
            if (nx != ny) return fail("token type differs on line " + to_string(i + 1));
            if (nx ? fabs(x - y) > 0.0100001 : sol[i][j] != bru[i][j])
                return fail("line " + to_string(i + 1) + ": " + sol[i][j] + " vs " + bru[i][j]);
        }
    }
    return 0;
}
