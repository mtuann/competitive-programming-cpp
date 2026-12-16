// Brute force for Passport: BFS over the set of passports held (a bitmask), N <= 12.
// From a set P the traveler can stand in any country of the union of the ranges of P (it is an interval containing
// X, so every country of it was entered), take that country's passport, and grow P by one. The answer is the
// smallest |P| whose union is 1..N.
#include <cstdio>
#include <queue>
#include <vector>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<int> L(n), R(n);
    for (int i = 0; i < n; ++i) scanf("%d %d", &L[i], &R[i]), --L[i], --R[i];
    int q;
    scanf("%d", &q);
    while (q--) {
        int x;
        scanf("%d", &x);
        --x;
        vector<int> dist(1 << n, -1);
        queue<int> bfs;
        dist[1 << x] = 1, bfs.push(1 << x);
        int ans = -1;
        while (!bfs.empty()) {
            int mask = bfs.front();
            bfs.pop();
            vector<bool> can(n, false);
            for (int i = 0; i < n; ++i)
                if (mask >> i & 1)
                    for (int c = L[i]; c <= R[i]; ++c) can[c] = true;
            bool all = true;
            for (int c = 0; c < n; ++c) all = all && can[c];
            if (all) {
                ans = dist[mask];
                break;
            }
            for (int c = 0; c < n; ++c)
                if (can[c] && !(mask >> c & 1) && dist[mask | 1 << c] < 0) {
                    dist[mask | 1 << c] = dist[mask] + 1;
                    bfs.push(mask | 1 << c);
                }
        }
        printf("%d\n", ans);
    }
    return 0;
}
