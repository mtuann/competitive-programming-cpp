// Checker for CSES 1640 Sum of Two Values: any valid pair is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the solution says IMPOSSIBLE exactly when the brute force does, and otherwise prints
// two different 1-based positions whose values add up to x.
// If <brute-output> is empty (max tests have no brute force), an IMPOSSIBLE answer is not checked.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n;
    long long x;
    in >> n >> x;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) in >> a[i];

    string expected, got;
    bool have_brute = bool(brute >> expected);
    if (!(sol >> got)) return reject("empty output");
    if (got == "IMPOSSIBLE") {
        if (have_brute && expected != "IMPOSSIBLE") return reject("IMPOSSIBLE, but a pair exists");
    } else {
        if (have_brute && expected == "IMPOSSIBLE") return reject("a pair printed, but none exists");
        string second;
        if (!(sol >> second)) return reject("expected two positions");
        long long i, j;
        try {
            i = stoll(got);
            j = stoll(second);
        } catch (...) {
            return reject("positions are not numbers");
        }
        if (i < 1 || i > n || j < 1 || j > n || i == j) return reject("bad positions");
        if (a[i] + a[j] != x) return reject("the two values do not add up to x");
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    return 0;
}
