// Local interactor (judge) for CSES 3139 Hidden Permutation.
//   judge -> solution:  n
//   solution -> judge:  "? i j" (1 <= i, j <= n; reply YES when a_i < a_j, NO otherwise), at most 10^4
//                       "! a_1 ... a_n" (the run ends)
// Usage: ./interactor <test-file> [--no-limit] [-v]   test file: n, then the hidden permutation
//   --no-limit lifts the 10^4-question budget (for the brute force); -v prints the transcript to stderr.
// scripts/run_cpp_tests.py joins it with the solution through two pipes. By hand:
//   mkfifo pipe && ./sol < pipe | ./interactor test.txt -v > pipe
// Verdict on stderr; exit code 0 = accepted, 1 = wrong answer, 2 = protocol error, 3 = bad test file.

#include <cstring>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main(int argc, char **argv) {
    bool verbose = false, limited = true;
    const char *file = nullptr;
    for (int i = 1; i < argc; ++i) {
        if (!strcmp(argv[i], "-v")) verbose = true;
        else if (!strcmp(argv[i], "--no-limit")) limited = false;
        else file = argv[i];
    }
    ifstream in(file ? file : "");
    int n;
    if (!file || !(in >> n) || n < 1 || n > 1000) { cerr << "bad test file\n"; return 3; }
    vector<int> a(n + 1), seen(n + 1, 0);
    for (int i = 1; i <= n; ++i)
        if (!(in >> a[i]) || a[i] < 1 || a[i] > n || seen[a[i]]++) { cerr << "bad test file\n"; return 3; }
    const int LIMIT = 10000;
    int queries = 0;
    cout << n << endl;
    string type;
    while (cin >> type) {
        if (type == "?") {
            int i, j;
            if (!(cin >> i >> j)) break;
            ++queries;
            if (i < 1 || i > n || j < 1 || j > n) { cerr << "protocol error: indices " << i << ' ' << j << " out of range\n"; return 2; }
            if (limited && queries > LIMIT) { cerr << "protocol error: question " << queries << " is over the budget of 10^4\n"; return 2; }
            const char *reply = a[i] < a[j] ? "YES" : "NO";
            cout << reply << endl;
            if (verbose) cerr << "? " << i << ' ' << j << "  ->  " << reply << '\n';
        } else if (type == "!") {
            bool ok = true;
            for (int i = 1; i <= n; ++i) {
                int v;
                if (!(cin >> v)) { cerr << "protocol error: the answer has fewer than n numbers\n"; return 2; }
                ok = ok && v == a[i];
            }
            cerr << (ok ? "accepted" : "wrong answer") << ": n = " << n << ", " << queries << " questions\n";
            return ok ? 0 : 1;
        } else {
            cerr << "protocol error: unexpected token '" << type << "'\n";
            return 2;
        }
    }
    cerr << "protocol error: the solution stopped before answering\n";
    return 2;
}
