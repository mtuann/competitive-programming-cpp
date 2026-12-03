// Checker for UVa 1175 Ladies' Choice: ./check <in> <sol-out> <brute-out>; exit 0 = accept.
// For every dataset the output must give n boys, a permutation of 1..n (boy of girl i on line i), with no blocking
// pair, and it must be the girl-optimal stable matching: equal to the brute force's answer, or (max tests, empty
// <brute-out>) to the checker's own girl-proposing run with a queue order (a different order than the solution's,
// which gives the same matching by Gale-Shapley's theorem). Blank lines are not checked (tokens only).
#include <fstream>
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    ifstream in(argv[1]), sol(argv[2]), bru(argv[3]);
    bool have_brute = bool(bru >> ws) && bru.peek() != EOF;
    int t;
    in >> t;
    for (int tc = 1; tc <= t; ++tc) {
        int n;
        in >> n;
        vector<vector<int>> gpref(n + 1, vector<int>(n)), rg(n + 1, vector<int>(n + 1)), rb(n + 1, vector<int>(n + 1));
        for (int g = 1; g <= n; ++g)
            for (int k = 0; k < n; ++k) in >> gpref[g][k], rg[g][gpref[g][k]] = k;
        for (int b = 1; b <= n; ++b)
            for (int k = 0; k < n; ++k) {
                int g;
                in >> g;
                rb[b][g] = k;
            }
        vector<int> boy(n + 1), girl(n + 1, 0);
        for (int g = 1; g <= n; ++g) {
            if (!(sol >> boy[g])) { cout << "rejected: dataset " << tc << " has fewer than n lines\n"; return 1; }
            if (boy[g] < 1 || boy[g] > n || girl[boy[g]]) { cout << "rejected: dataset " << tc << ", girl " << g << ": boy " << boy[g] << " invalid or used twice\n"; return 1; }
            girl[boy[g]] = g;
        }
        for (int g = 1; g <= n; ++g)
            for (int b = 1; b <= n; ++b)
                if (rg[g][b] < rg[g][boy[g]] && rb[b][g] < rb[b][girl[b]]) {
                    cout << "rejected: dataset " << tc << ": girl " << g << " and boy " << b << " block\n";
                    return 1;
                }
        vector<int> expect(n + 1);
        if (have_brute) {
            for (int g = 1; g <= n; ++g) bru >> expect[g];
        } else {
            vector<int> nxt(n + 1, 0), held(n + 1, 0);
            queue<int> q;
            for (int g = n; g >= 1; --g) q.push(g);
            while (!q.empty()) {
                int g = q.front();
                q.pop();
                int b = gpref[g][nxt[g]++];
                if (!held[b]) held[b] = g;
                else if (rb[b][g] < rb[b][held[b]]) q.push(held[b]), held[b] = g;
                else q.push(g);
            }
            for (int b = 1; b <= n; ++b) expect[held[b]] = b;
        }
        for (int g = 1; g <= n; ++g)
            if (boy[g] != expect[g]) {
                cout << "rejected: dataset " << tc << ": stable, but girl " << g << " gets boy " << boy[g] << ", girl-optimal is " << expect[g] << "\n";
                return 1;
            }
    }
    int extra;
    if (sol >> extra) { cout << "rejected: extra output\n"; return 1; }
    return 0;
}
