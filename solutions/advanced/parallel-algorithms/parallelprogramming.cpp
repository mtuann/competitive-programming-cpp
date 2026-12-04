// Problem: Parallel Programming
// Judge: Codeforces 291D
// Source URL: https://codeforces.com/problemset/problem/291/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/parallel-algorithms/parallelprogramming/
//
// Cells 0..n-1 (the judge's cell i is our i - 1, printed + 1). a[v] must become n - 1 - v, the distance from v to
// the last cell: list ranking on the path 0 -> 1 -> ... -> n-1 by pointer jumping. Before step t, nxt[v] =
// min(v + 2^t, n - 1) and a[v] = nxt[v] - v; processor v reads c = nxt[v], so a[v] + a[nxt[v]] = nxt[nxt[v]] - v.
// Once every pointer is the last cell (whose value is 0), further steps read it and add 0.
#include <algorithm>
#include <cstdio>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    vector<int> nxt(n);
    for (int v = 0; v < n; ++v) nxt[v] = min(v + 1, n - 1);
    string out;
    for (int step = 0; step < k; ++step) {
        for (int v = 0; v < n; ++v) {
            out += to_string(nxt[v] + 1);  // convert to the judge's 1-based cell number once, here
            out += v + 1 < n ? ' ' : '\n';
        }
        vector<int> jumped(n);
        for (int v = 0; v < n; ++v) jumped[v] = nxt[nxt[v]];  // all processors read the old pointers
        nxt = jumped;
    }
    fputs(out.c_str(), stdout);
    return 0;
}
