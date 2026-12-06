// Checker for Luogu P4331 Sequence (the judge has a Special Judge: any optimal z is accepted).
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// The solution prints a cost, then z_1..z_n. Accept when z is strictly increasing, the printed cost equals
// sum |t_i - z_i|, and (when <brute-output> is not empty: small and edge tests) the cost equals the brute
// force's minimum. On max tests only the first two are checked.
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int reject(const string& why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char** argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    int n;
    in >> n;
    vector<long long> t(n + 1);
    for (int i = 1; i <= n; ++i) in >> t[i];
    long long cost;
    if (!(sol >> cost)) return reject("no cost printed");
    long long sum = 0, prev = 0;
    for (int i = 1; i <= n; ++i) {
        long long z;
        if (!(sol >> z)) return reject("fewer than n values z_i");
        if (i > 1 && z <= prev) return reject("z_" + to_string(i) + " = " + to_string(z) + " is not above z_" + to_string(i - 1) + " = " + to_string(prev));
        sum += llabs(t[i] - z);
        prev = z;
    }
    string extra;
    if (sol >> extra) return reject("extra output after z_n");
    if (sum != cost) return reject("printed cost " + to_string(cost) + " but sum |t_i - z_i| = " + to_string(sum));
    long long best;
    if (brute >> best && best != cost) return reject("cost " + to_string(cost) + " is not the minimum " + to_string(best));
    return 0;
}
