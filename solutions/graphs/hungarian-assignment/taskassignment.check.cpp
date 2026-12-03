// Checker for CSES Task Assignment: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// Accepted when the output is a cost C and n lines "a b" in which every employee and every task appears exactly once,
// the chosen costs add up to C, and C is the minimum: the brute force's first number, or (max tests, empty
// <brute-out>) the checker's own minimum, found by successive shortest paths with Dijkstra on potentials (not the
// Hungarian algorithm's row-by-row potential shifts).
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

// Min-cost perfect assignment by successive shortest paths: rows 0..n-1, columns n..2n-1, dense Dijkstra O(n^2).
static long long ssp(int n, const vector<vector<long long>> &c) {
    const long long INF = 1LL << 60;
    vector<int> row_of(n, -1), col_of(n, -1);
    vector<long long> pr(n, 0), pc(n, 0);  // potentials of rows / columns; reduced cost >= 0 on residual arcs
    long long total = 0;
    for (int it = 0; it < n; ++it) {
        vector<long long> dr(n, INF), dc(n, INF);
        vector<int> from(n, -1);  // from[j] = row that reached column j
        vector<char> doner(n, 0), donec(n, 0);
        for (int i = 0; i < n; ++i)
            if (col_of[i] == -1) dr[i] = 0;
        int target = -1;
        while (true) {  // pick the closest unfinished node (row or column)
            long long bd = INF;
            int bi = -1;
            bool isrow = true;
            for (int i = 0; i < n; ++i)
                if (!doner[i] && dr[i] < bd) bd = dr[i], bi = i, isrow = true;
            for (int j = 0; j < n; ++j)
                if (!donec[j] && dc[j] < bd) bd = dc[j], bi = j, isrow = false;
            if (bi == -1) break;
            if (isrow) {
                doner[bi] = 1;
                for (int j = 0; j < n; ++j)
                    if (col_of[bi] != j) {
                        long long nd = bd + c[bi][j] + pr[bi] - pc[j];
                        if (nd < dc[j]) dc[j] = nd, from[j] = bi;
                    }
            } else {
                donec[bi] = 1;
                if (row_of[bi] == -1) { target = bi; break; }
                int r = row_of[bi];
                long long nd = bd - c[r][bi] + pc[bi] - pr[r];
                if (nd < dr[r]) dr[r] = nd;
            }
        }
        long long D = dc[target];
        for (int i = 0; i < n; ++i) pr[i] += min(dr[i], D);
        for (int j = 0; j < n; ++j) pc[j] += min(dc[j], D);
        for (int j = target; j != -1;) {  // flip: from[j] takes j, its old column continues the path
            int i = from[j], old = col_of[i];
            col_of[i] = j, row_of[j] = i;
            j = old;
        }
    }
    for (int i = 0; i < n; ++i) total += c[i][col_of[i]];
    return total;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    int n;
    in >> n;
    vector<vector<long long>> c(n, vector<long long>(n));
    for (auto &row : c)
        for (long long &x : row) in >> x;
    long long C;
    if (!(sol >> C)) { cout << "rejected: no cost\n"; return 1; }
    vector<char> emp(n + 1, 0), task(n + 1, 0);
    long long sum = 0;
    for (int k = 0; k < n; ++k) {
        long long a, b;
        if (!(sol >> a >> b)) { cout << "rejected: fewer than n lines\n"; return 1; }
        if (a < 1 || a > n || b < 1 || b > n) { cout << "rejected: " << a << ' ' << b << " out of range\n"; return 1; }
        if (emp[a] || task[b]) { cout << "rejected: employee " << a << " or task " << b << " used twice\n"; return 1; }
        emp[a] = task[b] = 1;
        sum += c[a - 1][b - 1];
    }
    string extra;
    if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
    if (sum != C) { cout << "rejected: the pairs cost " << sum << ", printed " << C << "\n"; return 1; }
    long long best;
    if (!(bru >> best)) best = ssp(n, c);
    if (C != best) { cout << "rejected: cost " << C << ", minimum is " << best << "\n"; return 1; }
    return 0;
}
