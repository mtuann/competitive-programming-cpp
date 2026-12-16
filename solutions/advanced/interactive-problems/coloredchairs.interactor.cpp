// Interactor (local judge) for CSES 3273 Colored Chairs.
//   judge -> solution:  n (odd, 3 <= n <= 2 * 10^5)
//   solution -> judge:  "? i" (reply R or B, the color of chair i; at most 20 queries)
//                       "! i" (chairs i and i + 1 have the same color, chair n + 1 = chair 1; the run ends)
// Any correct i is accepted. The judge is not adaptive: the colors are fixed by the test file.
// Usage: ./interactor <test-file> [-v] [--no-limit]
//   test file: n on the first line, the colors as an R/B string of length n on the second
//   -v prints the transcript to stderr; --no-limit lifts the 20-query budget (for the brute force).
// Exit code: 0 accepted, 1 wrong answer, 2 protocol error (bad query, over the budget, no answer), 3 bad test file.
// scripts/run_cpp_tests.py runs `./interactor <test-file>` against coloredchairs.cpp through two pipes.

#include <cstring>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main(int argc, char **argv) {
    bool verbose = false, no_limit = false;
    vector<string> args;
    for (int i = 1; i < argc; ++i) {
        if (strcmp(argv[i], "-v") == 0) verbose = true;
        else if (strcmp(argv[i], "--no-limit") == 0) no_limit = true;
        else args.push_back(argv[i]);
    }
    if (args.size() != 1) { cerr << "usage: ./interactor <test-file> [-v] [--no-limit]\n"; return 3; }
    ifstream in(args[0]);
    int n;
    string c;
    if (!(in >> n >> c) || (int)c.size() != n || n < 3 || n % 2 == 0 || c.find_first_not_of("RB") != string::npos) {
        cerr << "bad test file\n";
        return 3;
    }
    const int limit = no_limit ? n : 20;
    int queries = 0;
    cout << n << endl;
    string type;
    while (cin >> type) {
        int i;
        if (!(cin >> i)) break;
        if (type == "?") {
            if (++queries > limit || i < 1 || i > n) {
                cerr << "protocol error: query " << queries << " (? " << i << ") is invalid or over the budget of " << limit << '\n';
                return 2;
            }
            cout << c[i - 1] << endl;
            if (verbose) cerr << "? " << i << "  ->  " << c[i - 1] << '\n';
        } else if (type == "!") {
            bool ok = 1 <= i && i <= n && c[i - 1] == c[i % n];
            cerr << (ok ? "accepted" : "wrong answer") << ": answered " << i << ", " << queries << " queries\n";
            return ok ? 0 : 1;
        } else {
            cerr << "protocol error: unexpected token '" << type << "'\n";
            return 2;
        }
    }
    cerr << "protocol error: the solution stopped before answering\n";
    return 2;
}
