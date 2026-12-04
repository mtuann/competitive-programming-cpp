// Brute force for Luogu P4294: try every set of road cells (at most 16 of them); keep the cheapest set in which all
// attractions are connected (BFS over attractions plus chosen cells). Prints the total and that plan.
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int N, M;
    if (scanf("%d %d", &N, &M) != 2) return 0;
    const int C = N * M;
    vector<int> a(C), road;
    for (int v = 0; v < C; ++v) {
        scanf("%d", &a[v]);
        if (a[v] != 0) road.push_back(v);
    }
    const int R = (int)road.size();
    long long best = LLONG_MAX;
    int bestMask = 0;
    vector<char> in(C);
    vector<int> st;
    for (int mask = 0; mask < 1 << R; ++mask) {
        long long cost = 0;
        for (int v = 0; v < C; ++v) in[v] = a[v] == 0;
        for (int i = 0; i < R; ++i)
            if (mask >> i & 1) in[road[i]] = 1, cost += a[road[i]];
        if (cost >= best) continue;
        int first = -1, attractions = 0;
        for (int v = 0; v < C; ++v)
            if (a[v] == 0) ++attractions, first = first < 0 ? v : first;
        int reached = 0;
        if (first >= 0) {
            vector<char> seen(C, 0);
            st.assign(1, first), seen[first] = 1;
            while (!st.empty()) {
                int v = st.back();
                st.pop_back();
                reached += a[v] == 0;
                int r = v / M, c = v % M;
                int nb[4] = {r > 0 ? v - M : -1, r + 1 < N ? v + M : -1, c > 0 ? v - 1 : -1, c + 1 < M ? v + 1 : -1};
                for (int w : nb)
                    if (w >= 0 && in[w] && !seen[w]) seen[w] = 1, st.push_back(w);
            }
        }
        if (reached == attractions) best = cost, bestMask = mask;
    }
    printf("%lld\n", best);
    for (int v = 0; v < C; ++v) {
        bool chosen = false;
        for (int i = 0; i < R; ++i) chosen |= road[i] == v && (bestMask >> i & 1);
        putchar(a[v] == 0 ? 'x' : chosen ? 'o' : '_');
        if (v % M == M - 1) putchar('\n');
    }
    return 0;
}
