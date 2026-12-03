// Checker for Codeforces 1608B Build the Permutation: any valid permutation is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// For each test: the solution prints -1 exactly when the brute force does; otherwise it prints a
// permutation of 1..n with exactly a local maxima and b local minima (positions 2..n-1).
// If <brute-output> is empty (max tests have no brute force), -1 is checked against the proved condition
// "a + b <= n - 2 and |a - b| <= 1" (the topic page proves it; the brute force confirms it for n <= 8).
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int reject(int tc, const string &why) {
    cout << "rejected (test " << tc << "): " << why << '\n';
    return 1;
}

// Reads the next answer: -1 (returns false) or exactly n numbers into p.
bool read_answer(istream &in, int n, vector<long long> &p, bool &ok) {
    ok = true;
    string first;
    if (!(in >> first)) { ok = false; return false; }
    if (first == "-1") return false;
    p.assign(n, 0);
    p[0] = atoll(first.c_str());
    for (int i = 1; i < n; ++i)
        if (!(in >> p[i])) { ok = false; return true; }
    return true;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject(0, "usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    bool have_brute = brute.peek() != ifstream::traits_type::eof();
    int t;
    in >> t;
    for (int tc = 1; tc <= t; ++tc) {
        int n, a, b;
        in >> n >> a >> b;
        bool exists;
        if (have_brute) {
            vector<long long> q;
            bool ok;
            exists = read_answer(brute, n, q, ok);
            if (!ok) return reject(tc, "brute force output is short");
        } else {
            exists = a + b <= n - 2 && a - b <= 1 && b - a <= 1;
        }
        vector<long long> p;
        bool ok;
        bool printed = read_answer(sol, n, p, ok);
        if (!ok) return reject(tc, "output ended early");
        if (!printed) {
            if (exists) return reject(tc, "-1, but a permutation exists");
            continue;
        }
        if (!exists) return reject(tc, "a permutation printed, but none exists");
        vector<int> seen(n + 1, 0);
        for (long long v : p) {
            if (v < 1 || v > n || seen[v]) return reject(tc, "not a permutation of 1..n");
            seen[v] = 1;
        }
        int peaks = 0, valleys = 0;
        for (int i = 1; i + 1 < n; ++i) {
            peaks += p[i - 1] < p[i] && p[i] > p[i + 1];
            valleys += p[i - 1] > p[i] && p[i] < p[i + 1];
        }
        if (peaks != a || valleys != b)
            return reject(tc, "has " + to_string(peaks) + " maxima and " + to_string(valleys) + " minima");
    }
    string extra;
    if (sol >> extra) return reject(t, "extra output");
    return 0;
}
