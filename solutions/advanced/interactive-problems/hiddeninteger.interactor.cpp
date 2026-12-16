// Local interactor (judge) for CSES 3112 Hidden Integer.
//   solution -> judge:  "? y" (1 <= y <= 10^9; reply YES when y < x, NO otherwise), at most 30 of them
//                       "! x" (the run ends)
// Usage: ./interactor <test-file> [--no-limit] [-v]   test file: the hidden x
//   --no-limit lifts the 30-question budget (for the brute force); -v prints the transcript to stderr.
// scripts/run_cpp_tests.py joins it with the solution through two pipes. By hand:
//   mkfifo pipe && ./sol < pipe | ./interactor test.txt -v > pipe
// Verdict on stderr; exit code 0 = accepted, 1 = wrong answer, 2 = protocol error (bad query, over the
// budget, or the solution stopped talking), 3 = bad test file.

#include <cstring>
#include <fstream>
#include <iostream>
#include <string>

using namespace std;

int main(int argc, char **argv) {
    bool verbose = false, limited = true;
    const char *file = nullptr;
    for (int i = 1; i < argc; ++i) {
        if (!strcmp(argv[i], "-v")) verbose = true;
        else if (!strcmp(argv[i], "--no-limit")) limited = false;
        else file = argv[i];
    }
    long long x;
    ifstream in(file ? file : "");
    if (!file || !(in >> x) || x < 1 || x > 1000000000) { cerr << "bad test file\n"; return 3; }
    const int LIMIT = 30;
    int queries = 0;
    string type;
    while (cin >> type) {
        if (type == "?") {
            long long y;
            if (!(cin >> y)) break;
            ++queries;
            if (y < 1 || y > 1000000000) { cerr << "protocol error: y = " << y << " out of range\n"; return 2; }
            if (limited && queries > LIMIT) { cerr << "protocol error: question " << queries << " is over the budget of 30\n"; return 2; }
            cout << (y < x ? "YES" : "NO") << endl;
            if (verbose) cerr << "? " << y << "  ->  " << (y < x ? "YES" : "NO") << '\n';
        } else if (type == "!") {
            long long ans;
            if (!(cin >> ans)) break;
            bool ok = ans == x;
            cerr << (ok ? "accepted" : "wrong answer") << ": answered " << ans << ", expected " << x << ", " << queries << " questions\n";
            return ok ? 0 : 1;
        } else {
            cerr << "protocol error: unexpected token '" << type << "'\n";
            return 2;
        }
    }
    cerr << "protocol error: the solution stopped before answering\n";
    return 2;
}
