// Checker for CSES 3154 System of Linear Equations (any valid solution is accepted).
// Usage: ./check <in> <sol-out> <brute-out>; exit 0 = accepted. <brute-out> is empty on max tests.
// - The solution prints -1: accepted only if the system has no solution. The checker decides that
//   itself (rank of A vs rank of [A | b] by its own elimination) and, when <brute-out> is given,
//   also requires the brute force to print -1.
// - Otherwise: exactly m numbers in [0, 10^9 + 7) that satisfy every equation.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;
const long long P = 1000000007;
long long pw(long long a, long long e) {
    long long r = 1;
    for (a %= P; e; e >>= 1, a = a * a % P)
        if (e & 1) r = r * a % P;
    return r;
}
int rank_of(vector<vector<long long>> a, int cols) {
    int n = a.size(), r = 0;
    for (int c = 0; c < cols && r < n; ++c) {
        int s = r;
        while (s < n && a[s][c] == 0) ++s;
        if (s == n) continue;
        swap(a[s], a[r]);
        long long iv = pw(a[r][c], P - 2);
        for (int i = r + 1; i < n; ++i) {
            long long f = a[i][c] * iv % P;
            if (f)
                for (int j = c; j < cols; ++j) a[i][j] = ((a[i][j] - f * a[r][j]) % P + P) % P;
        }
        ++r;
    }
    return r;
}
int fail(const string& why) { cerr << "WA: " << why << '\n'; return 1; }
int main(int argc, char** argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n, m;
    in >> n >> m;
    vector<vector<long long>> a(n, vector<long long>(m + 1));
    for (auto& r : a)
        for (auto& v : r) in >> v;
    bool solvable = rank_of(a, m) == rank_of(a, m + 1);
    string first;
    if (!(sol >> first)) return fail("empty output");
    string bfirst;
    bool have_brute = static_cast<bool>(bru >> bfirst);
    if (have_brute && (bfirst == "-1") == solvable) return fail("checker and brute force disagree on solvability");
    if (first == "-1") {
        if (solvable) return fail("printed -1 but a solution exists");
        string extra;
        if (sol >> extra) return fail("extra output after -1");
        return 0;
    }
    if (!solvable) return fail("printed an assignment but the system has no solution");
    vector<long long> x(m);
    try { x[0] = stoll(first); } catch (...) { return fail("not a number"); }
    for (int j = 1; j < m; ++j)
        if (!(sol >> x[j])) return fail("fewer than m numbers");
    string extra;
    if (sol >> extra) return fail("more than m numbers");
    for (int j = 0; j < m; ++j)
        if (x[j] < 0 || x[j] >= P) return fail("x out of [0, 10^9 + 7)");
    for (int i = 0; i < n; ++i) {
        long long s = 0;
        for (int j = 0; j < m; ++j) s = (s + a[i][j] * x[j]) % P;
        if (s != a[i][m]) return fail("equation " + to_string(i + 1) + " is not satisfied");
    }
    return 0;
}
