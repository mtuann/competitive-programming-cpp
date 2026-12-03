// Checker for VODIVIDE: any optimal division is accepted (the statement allows any plan).
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepted iff the printed total equals the optimum (the brute force's, or for max tests the heap-repair
// optimum recomputed here: the page proves it), the n / 2 printed pairs use every coin 1..n once (the two
// coins of a pair may be printed in either order: a line is just the two coins Son puts on the table),
// and the coins Son keeps (the smaller a of each pair) have b values adding up to the printed total.
// Two coins with equal a are accepted only when their b are equal too, so who takes which does not matter.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <numeric>
#include <queue>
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
    in >> n;
    vector<long long> a(n + 1), b(n + 1);
    for (int i = 1; i <= n; i++) in >> a[i];
    for (int i = 1; i <= n; i++) in >> b[i];
    long long best;
    if (!(brute >> best)) {
        vector<int> ord(n);
        iota(ord.begin(), ord.end(), 1);
        sort(ord.begin(), ord.end(), [&](int x, int y) { return a[x] < a[y]; });
        priority_queue<long long> pq;  // Vinh's b values
        long long vinh = 0, total = 0;
        for (int p = 1; p <= n; p++) {
            long long v = b[ord[p - 1]];
            total += v;
            pq.push(v);
            vinh += v;
            if ((int)pq.size() > p / 2) vinh -= pq.top(), pq.pop();
        }
        best = total - vinh;
    }
    long long printed;
    if (!(sol >> printed)) return reject("no total printed");
    if (printed != best) return reject("total " + to_string(printed) + ", optimum " + to_string(best));
    vector<int> seen(n + 1, 0);
    long long son = 0;
    for (int k = 0; k < n / 2; k++) {
        int s, v;
        if (!(sol >> s >> v)) return reject("fewer than n / 2 pairs");
        if (s < 1 || s > n || v < 1 || v > n) return reject("coin number out of range");
        if (seen[s]++ || seen[v]++) return reject("a coin is used twice");
        if (a[s] > a[v]) swap(s, v);  // s = the coin Son keeps
        if (a[s] == a[v] && b[s] != b[v])
            return reject("coins " + to_string(s) + " and " + to_string(v) + " have equal a but different b");
        son += b[s];
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    if (son != printed) return reject("Son's b values add up to " + to_string(son));
    return 0;
}
