// Interactor (local judge) for CSES 3228 Permuted Binary Strings.
//   judge -> solution:  n (1 <= n <= 1000)
//   solution -> judge:  "? b" with b a 0/1 string of length n (reply b_{a_1} b_{a_2} ... b_{a_n}; at most 10 queries)
//                       "! a_1 ... a_n" (the hidden permutation; the run ends)
// The judge is not adaptive: the permutation is fixed by the test file.
// Usage: ./interactor <test-file> [-v] [--no-limit]
//   test file: n on the first line, the permutation a_1 .. a_n on the second
//   -v prints the transcript to stderr; --no-limit lifts the 10-query budget (for the brute force).
// Exit code: 0 accepted, 1 wrong answer, 2 protocol error (bad query, over the budget, no answer), 3 bad test file.
// scripts/run_cpp_tests.py runs `./interactor <test-file>` against permutedbinarystrings.cpp through two pipes.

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
    if (!(in >> n) || n < 1 || n > 1000) { cerr << "bad test file\n"; return 3; }
    vector<int> a(n + 1);
    vector<bool> seen(n + 1, false);
    for (int i = 1; i <= n; ++i) {
        if (!(in >> a[i]) || a[i] < 1 || a[i] > n || seen[a[i]]) { cerr << "bad test file\n"; return 3; }
        seen[a[i]] = true;
    }
    const int limit = no_limit ? n : 10;
    int queries = 0;
    cout << n << endl;
    string type;
    while (cin >> type) {
        if (type == "?") {
            string b;
            if (!(cin >> b)) break;
            if (++queries > limit || (int)b.size() != n || b.find_first_not_of("01") != string::npos) {
                cerr << "protocol error: query " << queries << " is invalid or over the budget of " << limit << '\n';
                return 2;
            }
            string c(n, '0');
            for (int i = 1; i <= n; ++i) c[i - 1] = b[a[i] - 1];
            cout << c << endl;
            if (verbose) cerr << "? " << b << "  ->  " << c << '\n';
        } else if (type == "!") {
            bool ok = true;
            for (int i = 1; i <= n; ++i) {
                int x;
                if (!(cin >> x)) { cerr << "protocol error: the answer has fewer than n numbers\n"; return 2; }
                ok = ok && x == a[i];
            }
            cerr << (ok ? "accepted" : "wrong answer") << ", " << queries << " queries\n";
            return ok ? 0 : 1;
        } else {
            cerr << "protocol error: unexpected token '" << type << "'\n";
            return 2;
        }
    }
    cerr << "protocol error: the solution stopped before answering\n";
    return 2;
}
