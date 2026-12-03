// Checker for acm.sgu.ru 194 Reactor Cooling: any feasible circulation is accepted.
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// The first token must be YES or NO and (with a brute output) agree with the brute force. After
// YES there must be exactly M integers with l_k <= f_k <= c_k and every node balanced (inflow =
// outflow). For max tests (<brute-out> empty) a NO cannot be verified; the max generator only
// builds instances that have a planted circulation, so NO is rejected there.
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
    ifstream in(argv[1]), so(argv[2]), bo(argv[3]);
    int n, m;
    in >> n >> m;
    vector<int> fr(m), to(m);
    vector<long long> lo(m), hi(m);
    for (int i = 0; i < m; ++i) in >> fr[i] >> to[i] >> lo[i] >> hi[i];
    string verdict, expect;
    if (!(so >> verdict) || (verdict != "YES" && verdict != "NO")) return fail("first token must be YES or NO");
    bool have_brute = static_cast<bool>(bo >> expect);
    if (have_brute && verdict != expect) return fail("printed " + verdict + ", expected " + expect);
    if (!have_brute && verdict == "NO") return fail("NO on a max test (every max test has a circulation)");
    string extra;
    if (verdict == "NO") return (so >> extra) ? fail("output after NO") : 0;
    vector<long long> bal(n + 1, 0);
    for (int i = 0; i < m; ++i) {
        long long f;
        if (!(so >> f)) return fail("only " + to_string(i) + " flows");
        if (f < lo[i] || f > hi[i]) return fail("pipe " + to_string(i + 1) + " flow out of [l, c]");
        bal[fr[i]] -= f, bal[to[i]] += f;
    }
    if (so >> extra) return fail("extra output");
    for (int v = 1; v <= n; ++v)
        if (bal[v]) return fail("node " + to_string(v) + " is not balanced");
    return 0;
}
