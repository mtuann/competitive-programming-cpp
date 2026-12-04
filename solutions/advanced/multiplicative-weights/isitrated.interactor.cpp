// Interactor for Codeforces 1510I Is It Rated?: the repo's local judge (scripts/run_cpp_tests.py runs
// `./interactor <test-file>` against isitrated.cpp through two pipes).
// Test file: "n m", then m lines "<n characters 0/1> <outcome 0/1>" (the predictions of the other participants and
// whether the contest was rated). The judge's answers never depend on the solution's guesses, as in the statement.
// Protocol: judge -> "n m"; per wager: judge -> the string, solution -> 0 or 1, judge -> the outcome.
// Verdict: accepted (exit 0) iff every guess is "0" or "1" and the mistakes are at most 1.3 b + 100, where b is the
// smallest number of mistakes of the other participants (checked in integers: 10 * mistakes <= 13 b + 1000).
// Exit 1 = too many mistakes, 2 = protocol error, 3 = bad test file.
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;
int main(int argc, char** argv) {
    if (argc < 2) { cerr << "usage: ./interactor <test-file>\n"; return 3; }
    ifstream in(argv[1]);
    int n, m;
    if (!(in >> n >> m)) { cerr << "bad test file\n"; return 3; }
    vector<string> s(m);
    vector<int> o(m);
    for (int t = 0; t < m; ++t)
        if (!(in >> s[t] >> o[t]) || (int)s[t].size() != n) { cerr << "bad test file\n"; return 3; }
    cout << n << ' ' << m << endl;
    vector<long long> wrong(n, 0);
    long long mistakes = 0;
    for (int t = 0; t < m; ++t) {
        cout << s[t] << endl;
        string g;
        if (!(cin >> g) || (g != "0" && g != "1")) { cerr << "wager " << t + 1 << ": bad guess '" << g << "'\n"; return 2; }
        mistakes += (g[0] - '0') != o[t];
        for (int i = 0; i < n; ++i) wrong[i] += (s[t][i] - '0') != o[t];
        cout << o[t] << endl;
    }
    long long b = wrong[0];
    for (long long x : wrong) b = min(b, x);
    if (10 * mistakes > 13 * b + 1000) {
        cerr << "too many mistakes: " << mistakes << " > 1.3 * " << b << " + 100\n";
        return 1;
    }
    cerr << "ok: " << mistakes << " mistakes, b = " << b << ", limit " << (13 * b + 1000) / 10.0 << "\n";
    return 0;
}
